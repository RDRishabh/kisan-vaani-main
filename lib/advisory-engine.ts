// Provider-independent advisory turn engine.
//
// This is the single source of truth for one turn of KisanVaani conversation:
// intent routing (weather / mandi / escalation), the clarify → advise → follow-up
// state machine, digit mapping and query logging. It was lifted verbatim out of
// app/api/advisory/route.ts so that every channel drives the same brain:
//
//   /api/advisory     (browser demo, SMS simulator)  ─┐
//   /api/telephony/*  (Vobiz IVR, Twilio IVR)        ─┼─→ runAdvisoryStep() → runAdvisoryTurn() → Gemini
//   /api/agora/llm    (Agora Conversational AI)      ─┘
//
// Nothing here is provider-aware. Callers pass normalized text plus the prior
// session state and render the returned prompt in whatever form their transport
// needs (JSON, VobizXML, TwiML, SSE).

import {
  composeSmsAdvisoryReply,
  followupPrompt,
  isOtherOptionChoice,
  needsProblemDescription,
  resolveEffectiveLang,
  resolveOptionChoice,
  runAdvisoryTurn,
  withIvrRepeatHint,
  type AdvisoryMessage,
  type AdvisoryPhase,
} from "@/lib/advisory-flow";
import { getAdvisoryCopy, type AdvisoryLangCode } from "@/lib/advisory-i18n";
import { stripBeepCue } from "@/lib/advisory-voice-i18n";
import { createTicket, logQuery, type QueryLogEntry } from "@/lib/db";
import {
  extractPlaceFromWeatherQuery,
  isEscalationIntent,
  isMandiIntent,
  isWeatherIntent,
  weatherAsk,
} from "@/lib/helpline-intent";
import { handleMandiInput, mandiEntryMenu, type MandiMenuHandlerResult } from "@/lib/mandi-handler";
import {
  appBaseUrl,
  fetchMandiPriceText,
  startMandiContext,
  type MandiContext,
  type MandiStep,
} from "@/lib/mandi-flow";
import {
  fetchOpenWeatherSmart,
  formatWeatherAdvisoryEn,
  formatWeatherAdvisoryHi,
  openWeatherApiKey,
} from "@/lib/openweather";

export type AdvisoryChannelKind = "ivr" | "sms";

/** Phases a caller may be returned to. "listening" and "done" are transport hints. */
export type AdvisoryStepPhase = AdvisoryPhase | "done" | "listening";

export type AdvisoryStepInput = {
  /** Farmer utterance, DTMF digit, or option label. */
  query: string;
  /** Requested language code, or "auto" for Gemini detection. */
  lang?: string;
  channel?: AdvisoryChannelKind;
  history?: AdvisoryMessage[];
  phase?: AdvisoryPhase | null;
  options?: string[];
  /** Suppress the trailing follow-up menu (used by the Agora agent, which speaks it itself). */
  skipFollowup?: boolean;
  mandi?: MandiContext | null;
  /** Absolute origin used for sibling API self-calls (mandi). Defaults to VERCEL_URL. */
  baseUrl?: string;
  /** Channel label recorded in kv_queries; defaults from `channel`. */
  logChannel?: QueryLogEntry["channel"];
  /** Provider tag recorded alongside the query ("vobiz" | "agora" | "twilio" | "web"). */
  provider?: string;
  /** Stable call/session id recorded alongside the query. */
  callId?: string;
  /** Caller identity used when the farmer asks for a human expert. */
  caller?: { phone?: string; district?: string; state?: string };
  /**
   * Live-conversation mode (Agora). The spoken register is still "ivr", but a
   * real-time call has no keypad and no beep: repeat hints, numbered menus and
   * "after the beep" cues are removed from the reply before it reaches TTS.
   */
  voiceMode?: boolean;
};

export type AdvisoryStepResult = {
  /** Text to speak or send. Already includes menus/repeat hints for the channel. */
  text: string;
  source: string;
  phase: AdvisoryStepPhase;
  options?: string[];
  history?: AdvisoryMessage[];
  mandi?: MandiContext;
  mandiStep?: MandiStep;
  /** Resolved language of `text` — callers use it to pick a TTS voice. */
  lang?: string;
  detectedLang?: string;
  /** Set when this turn created a real escalation ticket. */
  ticket?: { id: string; kendra: string };
};

function logChannelFor(channel: AdvisoryChannelKind): QueryLogEntry["channel"] {
  return channel === "sms" ? "sms" : "call";
}

// ---------------------------------------------------------------------------
// Mandi
// ---------------------------------------------------------------------------

async function mandiPriceResult(
  commodity: string,
  district: string,
  state: string,
  channel: AdvisoryChannelKind,
  lang: string,
  baseUrl: string,
): Promise<AdvisoryStepResult> {
  const effectiveLang = resolveEffectiveLang(lang);
  const { text: priceText, source } = await fetchMandiPriceText(
    commodity,
    state,
    baseUrl,
    30_000,
    district,
    effectiveLang,
  );
  const copy = getAdvisoryCopy(effectiveLang);
  const follow = followupPrompt(channel, effectiveLang);
  const text =
    channel === "ivr"
      ? `${priceText}\n\n${copy.ivrRepeatHint}\n\n${follow.text}`
      : `${priceText}\n\n${follow.text}`;
  return { text, source, phase: "followup", options: follow.options ?? [], lang: effectiveLang };
}

function mandiMenuResult(
  result: MandiMenuHandlerResult,
  channel: AdvisoryChannelKind,
  lang: string,
): AdvisoryStepResult {
  return {
    text: channel === "ivr" ? withIvrRepeatHint(result.text, lang) : result.text,
    source: "data.gov.in",
    phase: "mandi",
    options: result.options,
    mandi: result.mandi,
    mandiStep: result.step,
    lang,
  };
}

// ---------------------------------------------------------------------------
// Weather
// ---------------------------------------------------------------------------

async function weatherResult(
  place: string,
  channel: AdvisoryChannelKind,
  lang: string,
  log: Pick<AdvisoryStepInput, "logChannel" | "provider" | "callId">,
): Promise<AdvisoryStepResult> {
  const effectiveLang = resolveEffectiveLang(lang);
  const copy = getAdvisoryCopy(effectiveLang);
  const follow = followupPrompt(channel, effectiveLang);

  if (!openWeatherApiKey()) {
    const unavailable =
      channel === "ivr" ? copy.weatherServiceUnavailable : copy.weatherUnavailable;
    const head = channel === "ivr" ? withIvrRepeatHint(unavailable, effectiveLang) : unavailable;
    return {
      text:
        channel === "sms"
          ? `${head}\n\n${follow.text}`
          : `${head}\n\n${copy.ivrRepeatHint}\n\n${follow.text}`,
      source: "cached",
      phase: "followup",
      options: follow.options ?? [],
      lang: effectiveLang,
    };
  }

  try {
    const weather = await fetchOpenWeatherSmart(place);
    const advice =
      effectiveLang === "en" ? formatWeatherAdvisoryEn(weather) : formatWeatherAdvisoryHi(weather);
    const text =
      channel === "ivr"
        ? `${advice}\n\n${copy.ivrRepeatHint}\n\n${follow.text}`
        : `${advice}\n\n${follow.text}`;
    logQuery({
      channel: log.logChannel ?? logChannelFor(channel),
      lang: effectiveLang,
      query: `weather ${place}`,
      responseSource: "openweathermap",
      provider: log.provider,
      callId: log.callId,
    });
    return {
      text,
      source: "openweathermap",
      phase: "followup",
      options: follow.options ?? [],
      lang: effectiveLang,
    };
  } catch (err) {
    console.error("advisory weather error:", err instanceof Error ? err.message : err);
    const fail = copy.weatherUnavailable;
    return {
      text:
        channel === "sms"
          ? `${fail}\n\n${follow.text}`
          : withIvrRepeatHint(fail, effectiveLang),
      source: "cached",
      phase: "followup",
      options: follow.options ?? [],
      lang: effectiveLang,
    };
  }
}

// ---------------------------------------------------------------------------
// Human escalation — a real kv_tickets row, not a canned line.
// ---------------------------------------------------------------------------

/** Last thing the farmer described, so the expert opens the ticket with context. */
function escalationSummary(history: AdvisoryMessage[], query: string): string {
  const said = [...history.filter((m) => m.role === "farmer").map((m) => m.text), query]
    .map((t) => t.trim())
    .filter((t) => t.length >= 4 && !/^[1-9]$/.test(t));
  return said.slice(-3).join(" | ").slice(0, 500) || query.trim().slice(0, 500);
}

async function escalationResult(
  input: AdvisoryStepInput,
  channel: AdvisoryChannelKind,
  lang: string,
  history: AdvisoryMessage[],
  query: string,
): Promise<AdvisoryStepResult> {
  const copy = getAdvisoryCopy(lang);
  const follow = followupPrompt(channel, lang);
  const summary = escalationSummary(history, query);

  try {
    const ticket = await createTicket({
      farmer: input.caller?.phone ? `Caller ${input.caller.phone.slice(-4)}` : undefined,
      district: input.caller?.district,
      state: input.caller?.state,
      channel: channel === "sms" ? "sms" : "call",
      crop: "—",
      aiDiagnosis: `Farmer asked for a human expert. Context: ${summary}`,
      confidence: 0,
      severity: "medium",
    });
    const spoken = copy.escalationCreated
      .replace("{{ticket}}", ticket.id)
      .replace("{{kendra}}", ticket.kendra);
    logQuery({
      channel: input.logChannel ?? logChannelFor(channel),
      lang,
      query: `escalation ${summary}`,
      responseSource: "escalation",
      district: input.caller?.district,
      provider: input.provider,
      callId: input.callId,
    });
    return {
      text:
        channel === "ivr"
          ? `${spoken}\n\n${copy.ivrRepeatHint}\n\n${follow.text}`
          : `${spoken}\n\n${follow.text}`,
      source: "escalation",
      phase: "followup",
      options: follow.options ?? [],
      lang,
      ticket: { id: ticket.id, kendra: ticket.kendra },
    };
  } catch (err) {
    console.error("advisory escalation error:", err instanceof Error ? err.message : err);
    return {
      text:
        channel === "ivr"
          ? withIvrRepeatHint(copy.escalationFailed, lang)
          : `${copy.escalationFailed}\n\n${follow.text}`,
      source: "cached",
      phase: "followup",
      options: follow.options ?? [],
      lang,
    };
  }
}

// ---------------------------------------------------------------------------
// One advisory turn
// ---------------------------------------------------------------------------

/**
 * Strip keypad chrome from a reply destined for a live voice call.
 *
 * The mandi, weather and escalation branches compose their text for the keypad
 * IVR, where "press zero to repeat" is correct and useful. Rather than fork
 * thirteen composition sites — and risk drifting the phone behaviour — the known
 * catalogue strings are removed here, at the boundary, by exact match.
 */
function toVoiceText(text: string, lang: AdvisoryLangCode, options?: string[]): string {
  const copy = getAdvisoryCopy(lang);
  let out = text;

  // Fixed catalogue chrome: repeat hint, follow-up menu, "none of these" hint.
  for (const chunk of [
    copy.ivrRepeatHint,
    copy.ivrFollowupMenu,
    copy.ivrOtherOptionHint,
    copy.smsFollowupMenu,
    copy.smsOtherOptionHint,
  ]) {
    if (chunk) out = out.split(chunk).join(" ");
  }

  // Per-option keypad clauses. A clarify turn is rendered as
  // "<question> यदि <label> है, तो एक दबाएँ। यदि <label> है, तो दो दबाएँ।" —
  // built from ivrClauseTemplates, so it is not a fixed string and has to be
  // reconstructed from the options to be removed. Without this the live agent
  // literally tells a browser caller to press a key they do not have.
  for (const [i, label] of (options ?? []).slice(0, 3).entries()) {
    const ivrClause = copy.ivrClauseTemplates[i]?.replace("{label}", label);
    if (ivrClause) out = out.split(ivrClause).join(" ");
    const smsClause = copy.smsClauseTemplate
      .replace("{label}", label)
      .replace("{n}", String(i + 1));
    out = out.split(smsClause).join(" ");
  }

  const join = copy.clauseJoin.trim() || "।";
  const escapedJoin = join.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return (
    stripBeepCue(out, lang)
      // Clause separators left stranded by the removals above.
      .replace(new RegExp(`(?:\\s*${escapedJoin}){2,}`, "gu"), join)
      .replace(new RegExp(`([?!])\\s*${escapedJoin}`, "gu"), "$1")
      .replace(new RegExp(`^\\s*${escapedJoin}\\s*`, "u"), "")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/\n\s+/g, "\n")
      .trim()
  );
}

export async function runAdvisoryStep(input: AdvisoryStepInput): Promise<AdvisoryStepResult> {
  const result = await runAdvisoryStepInner(input);
  if (!input.voiceMode) return result;
  const lang = resolveEffectiveLang(result.lang ?? input.lang ?? "hi", result.detectedLang);
  return { ...result, text: toVoiceText(result.text, lang, result.options) };
}

async function runAdvisoryStepInner(input: AdvisoryStepInput): Promise<AdvisoryStepResult> {
  const {
    lang = "hi",
    channel = "ivr",
    history = [],
    phase = null,
    options: priorOptions,
    skipFollowup = false,
    mandi: mandiCtx = null,
  } = input;

  const baseUrl = input.baseUrl ?? appBaseUrl();
  const logChannel = input.logChannel ?? logChannelFor(channel);
  let farmerText = input.query.trim();
  const effectiveLang = resolveEffectiveLang(lang);
  const copy = getAdvisoryCopy(effectiveLang);

  // Follow-up menu — 1 / 2 / 3 handled before a new advisory turn.
  if (phase === "followup" && priorOptions?.length) {
    const choice = resolveOptionChoice(farmerText, priorOptions);
    if (choice) {
      const idx = priorOptions.indexOf(choice);
      if (idx === 2 || /done|bas|dhanyavaad|thank/i.test(choice)) {
        return {
          text: copy.thanksDone,
          source: "gemini",
          phase: "done",
          options: [],
          lang: effectiveLang,
        };
      }
      if (idx === 1 || /mandi|bhav|price/i.test(choice)) {
        const entry = mandiEntryMenu(channel, effectiveLang);
        return {
          text: channel === "ivr" ? withIvrRepeatHint(entry.text, effectiveLang) : entry.text,
          source: "data.gov.in",
          phase: "mandi",
          options: entry.options,
          mandi: entry.mandi,
          mandiStep: entry.step,
          lang: effectiveLang,
        };
      }
      if (idx === 0 || /aur|krishi|samasy|prashn|fasal|another|crop|problem/i.test(choice)) {
        return {
          text: copy.askCropProblem,
          source: "gemini",
          phase: "listening",
          options: [],
          lang: effectiveLang,
        };
      }
    }
  }

  if (phase === "weather") {
    return weatherResult(farmerText, channel, lang, input);
  }

  if (phase === "mandi") {
    const mandi = mandiCtx ?? startMandiContext();
    const result = handleMandiInput(farmerText, mandi, channel, effectiveLang);

    if (result.kind === "price") {
      const price = await mandiPriceResult(
        result.commodity,
        result.district,
        result.state,
        channel,
        lang,
        baseUrl,
      );
      logQuery({
        channel: logChannel,
        lang: effectiveLang,
        query: `mandi ${result.commodity} ${result.district}`,
        responseSource: price.source,
        district: result.district,
        provider: input.provider,
        callId: input.callId,
      });
      return { ...price, mandi: undefined, mandiStep: undefined };
    }

    return mandiMenuResult(result as MandiMenuHandlerResult, channel, effectiveLang);
  }

  // Free-text intents — resolved before Gemini so "weather in Noida" never
  // becomes a crop clarification menu.
  if (isEscalationIntent(farmerText)) {
    return escalationResult(input, channel, effectiveLang, history, farmerText);
  }

  if (isWeatherIntent(farmerText)) {
    const place = extractPlaceFromWeatherQuery(farmerText);
    if (place) return weatherResult(place, channel, lang, input);
    const ask =
      channel === "sms"
        ? weatherAsk("sms", effectiveLang)
        : withIvrRepeatHint(weatherAsk("ivr", effectiveLang), effectiveLang);
    return {
      text: ask,
      source: "openweathermap",
      phase: "weather",
      options: [],
      lang: effectiveLang,
    };
  }

  if (isMandiIntent(farmerText)) {
    const entry = mandiEntryMenu(channel, effectiveLang);
    return {
      text: channel === "ivr" ? withIvrRepeatHint(entry.text, effectiveLang) : entry.text,
      source: "data.gov.in",
      phase: "mandi",
      options: entry.options,
      mandi: entry.mandi,
      mandiStep: entry.step,
      lang: effectiveLang,
    };
  }

  if (phase === "clarify" && priorOptions?.length) {
    if (isOtherOptionChoice(farmerText)) {
      return {
        text:
          channel === "sms"
            ? copy.smsAskFreeform
            : withIvrRepeatHint(copy.ivrAskFreeform, effectiveLang),
        source: "gemini",
        phase: "listening",
        options: [],
        lang: effectiveLang,
      };
    }
    const choice = resolveOptionChoice(farmerText, priorOptions);
    // The short-input reprompt exists because a keypad caller can only send a
    // digit. On a live call there is no keypad: a two-syllable spoken answer
    // ("हाँ", "पहला") is a real answer and must go to Gemini, not loop.
    if (!choice && !input.voiceMode && farmerText.length < 4) {
      return {
        text:
          channel === "sms"
            ? copy.smsClarifyReprompt
            : withIvrRepeatHint(copy.ivrClarifyReprompt, effectiveLang),
        source: "cached",
        phase: "clarify",
        options: priorOptions,
        lang: effectiveLang,
      };
    }
    if (choice) farmerText = choice;
  } else if (needsProblemDescription(history, farmerText)) {
    return {
      text:
        channel === "sms"
          ? copy.askCropProblem
          : withIvrRepeatHint(copy.ivrRepromptProblem, effectiveLang),
      source: "cached",
      phase: "listening",
      options: [],
      lang: effectiveLang,
    };
  } else {
    const mapped = resolveOptionChoice(farmerText, priorOptions);
    if (mapped) farmerText = mapped;
  }

  const nextHistory: AdvisoryMessage[] = [...history, { role: "farmer", text: farmerText }];

  const turn = await runAdvisoryTurn({ query: farmerText, history, lang, channel });
  const sessionLang = resolveEffectiveLang(lang, turn.detectedLang);

  if (turn.phase === "clarify") {
    logQuery({
      channel: logChannel,
      lang: sessionLang,
      query: farmerText,
      responseSource: turn.source,
      provider: input.provider,
      callId: input.callId,
    });
    return {
      text: turn.text,
      source: turn.source,
      phase: "clarify",
      options: turn.options ?? [],
      detectedLang: turn.detectedLang,
      lang: sessionLang,
      history: [...nextHistory, { role: "advisor", text: turn.text, kind: "clarify" }],
    };
  }

  const advisorMessages: AdvisoryMessage[] = [{ role: "advisor", text: turn.text, kind: "advise" }];
  let responseText = turn.text;
  let responsePhase: AdvisoryStepPhase = "advise";
  let responseOptions: string[] | undefined;

  if (!skipFollowup) {
    const follow = followupPrompt(channel, sessionLang);
    const sessionCopy = getAdvisoryCopy(sessionLang);
    responseText =
      channel === "ivr"
        ? `${turn.text}\n\n${sessionCopy.ivrRepeatHint}\n\n${follow.text}`
        : composeSmsAdvisoryReply(turn.text, sessionLang);
    responsePhase = "followup";
    responseOptions = follow.options;
    advisorMessages.push({ role: "advisor", text: follow.text, kind: "followup" });
  }

  logQuery({
    channel: logChannel,
    lang: sessionLang,
    query: farmerText,
    responseSource: turn.source,
    provider: input.provider,
    callId: input.callId,
  });

  return {
    text: responseText,
    source: turn.source,
    phase: responsePhase,
    options: responseOptions,
    history: [...nextHistory, ...advisorMessages],
    detectedLang: turn.detectedLang,
    lang: sessionLang,
  };
}

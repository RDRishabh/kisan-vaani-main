// Provider-independent IVR state machine.
//
// Preserves the KisanVaani keypad contract exactly as it shipped:
//
//   1 → crop advisory (speak the problem, multi-turn Gemini clarify → advise)
//   2 → mandi bhav    (district → state if ambiguous → crop → live price)
//   3 → weather       (speak a district/city → OpenWeatherMap advisory)
//   9 → "none of these" during a clarify menu
//   0 → repeat the last prompt
//
// Every turn runs through runAdvisoryStep(), the same function /api/advisory and
// the Agora agent call, so phone and web give the same agricultural answer.
//
// State lives in kv_voice_sessions keyed by the provider's call id, which means a
// call survives Vercel routing successive webhooks to different instances.

import { runAdvisoryStep } from "@/lib/advisory-engine";
import { getAdvisoryCopy, resolveCatalogLang } from "@/lib/advisory-i18n";
import { OTHER_OPTION_DIGIT, withIvrRepeatHint, type AdvisoryPhase } from "@/lib/advisory-flow";
import { mandiEntryMenu } from "@/lib/mandi-handler";
import { weatherAsk } from "@/lib/helpline-intent";
import { T_FULL, LANGS_FULL } from "@/lib/i18n-full";
import {
  endVoiceSession,
  loadVoiceSession,
  saveVoiceSession,
  type VoiceProviderId,
  type VoiceSession,
} from "@/lib/advisory-session";
import type { IncomingCallEvent, VoiceTurn } from "@/lib/telephony/provider";
import { safeErrorPrompt } from "@/lib/telephony/provider";

/** Gemini budget for one IVR turn — the caller is holding the line. */
const IVR_TURN_BUDGET_MS = 12_000;

/** Hard stop so a stuck call cannot loop forever on the farmer's bill. */
const MAX_TURNS = 40;

export type IvrStep = "greeting" | "menu" | "answer";

export type IvrRequest = {
  provider: VoiceProviderId;
  event: IncomingCallEvent;
  step: IvrStep;
  /** Absolute origin, used for action URLs and sibling API self-calls. */
  baseUrl: string;
  /** Path the provider should post the next input to, e.g. "/api/telephony/vobiz". */
  webhookPath: string;
  /** Language carried on the action URL; falls back to TELEPHONY_DEFAULT_LANG. */
  lang?: string | null;
};

function actionUrl(req: IvrRequest, step: IvrStep, lang: string): string {
  const qs = new URLSearchParams({ step, lang });
  return `${req.baseUrl}${req.webhookPath}?${qs.toString()}`;
}

function speechLangFor(lang: string): string {
  return LANGS_FULL.find((l) => l.code === lang)?.bcp47 ?? "hi-IN";
}

function uiText(lang: string, key: string): string {
  return T_FULL[lang]?.[key] ?? T_FULL.hi[key] ?? "";
}

/**
 * Default IVR language. VOBIZ_DEFAULT_LANG lets a deployment point its number at
 * a state's language without touching code; the caller can still be moved to
 * another language by Gemini's auto-detection on the advisory turn.
 */
function defaultLang(): string {
  return resolveCatalogLang(process.env.TELEPHONY_DEFAULT_LANG || "hi");
}

function emptySession(req: IvrRequest, lang: string): VoiceSession {
  const now = Date.now();
  return {
    callId: req.event.callId,
    provider: req.provider,
    callerPhone: req.event.from || null,
    lang,
    currentIntent: "menu",
    currentStep: "menu",
    state: { history: [], turns: 0 },
    createdAt: now,
    updatedAt: now,
  };
}

async function persist(session: VoiceSession): Promise<void> {
  await saveVoiceSession({
    callId: session.callId,
    provider: session.provider,
    callerPhone: session.callerPhone,
    lang: session.lang,
    currentIntent: session.currentIntent,
    currentStep: session.currentStep,
    state: session.state,
  });
}

/** A prompt plus a gather, in the call's current language. */
function ask(
  req: IvrRequest,
  session: VoiceSession,
  text: string,
  opts?: { input?: "dtmf" | "speech" | "both"; step?: IvrStep },
): VoiceTurn {
  const lang = session.lang;
  const copy = getAdvisoryCopy(lang);
  return {
    prompts: [{ text, lang }],
    gather: {
      action: actionUrl(req, opts?.step ?? "menu", lang),
      input: opts?.input ?? "both",
      numDigits: 1,
      speechLang: speechLangFor(lang),
      timeoutSec: 12,
    },
    fallbackPrompts: [{ text: copy.thanksDone, lang }],
    hangup: true,
  };
}

function goodbye(session: VoiceSession): VoiceTurn {
  return {
    prompts: [{ text: getAdvisoryCopy(session.lang).thanksDone, lang: session.lang }],
    hangup: true,
  };
}

/** The farmer's input for this turn: a digit, spoken text, or nothing. */
function callerInput(event: IncomingCallEvent): { digit: string; speech: string } {
  return { digit: event.digits, speech: event.speech };
}

/**
 * Map an advisory result's phase onto the IVR gather mode. Menus want a keypad
 * press; everything else wants the farmer to speak.
 */
function inputModeFor(phase: string): "dtmf" | "speech" | "both" {
  return phase === "clarify" || phase === "followup" ? "both" : "speech";
}

function applyResult(
  session: VoiceSession,
  result: Awaited<ReturnType<typeof runAdvisoryStep>>,
  farmerText: string,
): void {
  if (result.lang) session.lang = result.lang;
  session.state.lastAnswer = result.text;
  session.state.turns = (session.state.turns ?? 0) + 1;

  if (result.phase === "mandi") {
    session.currentIntent = "mandi";
    session.currentStep = "mandi";
    session.state.mandi = result.mandi;
    session.state.options = [];
    return;
  }
  if (result.phase === "weather") {
    session.currentIntent = "weather";
    session.currentStep = "weather";
    session.state.mandi = undefined;
    session.state.options = [];
    return;
  }
  if (result.phase === "clarify") {
    session.currentIntent = "advisory";
    session.currentStep = "clarify";
    session.state.options = result.options ?? [];
    session.state.history = result.history ?? [
      ...session.state.history,
      { role: "farmer", text: farmerText },
      { role: "advisor", text: result.text, kind: "clarify" },
    ];
    session.state.mandi = undefined;
    return;
  }
  if (result.phase === "followup") {
    session.currentIntent = "advisory";
    session.currentStep = "followup";
    session.state.options = result.options ?? [];
    if (result.history) session.state.history = result.history;
    session.state.mandi = undefined;
    return;
  }
  if (result.phase === "listening") {
    session.currentIntent = "advisory";
    session.currentStep = "clarify";
    session.state.options = [];
    session.state.mandi = undefined;
    return;
  }
  // "advise" or "done"
  session.currentIntent = "advisory";
  session.currentStep = result.phase === "done" ? null : "advise";
  session.state.options = [];
  session.state.mandi = undefined;
}

/** Run one advisory turn under a wall-clock budget the caller will tolerate. */
async function advisoryTurn(
  req: IvrRequest,
  session: VoiceSession,
  farmerText: string,
): Promise<Awaited<ReturnType<typeof runAdvisoryStep>>> {
  const phase = (session.currentStep === "menu" ? null : session.currentStep) as
    | AdvisoryPhase
    | null;

  return Promise.race([
    runAdvisoryStep({
      query: farmerText,
      lang: session.lang,
      channel: "ivr",
      history: session.state.history,
      phase,
      options: session.state.options,
      mandi: session.state.mandi ?? null,
      baseUrl: req.baseUrl,
      logChannel: "call",
      provider: req.provider,
      callId: session.callId,
      caller: { phone: session.callerPhone ?? undefined },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("ivr turn budget exceeded")), IVR_TURN_BUDGET_MS),
    ),
  ]);
}

// ---------------------------------------------------------------------------
// Turn handler
// ---------------------------------------------------------------------------

export async function handleIvrTurn(req: IvrRequest): Promise<VoiceTurn> {
  const lang = resolveCatalogLang(req.lang || defaultLang());

  let session: VoiceSession;
  try {
    session = (await loadVoiceSession(req.provider, req.event.callId)) ?? emptySession(req, lang);
  } catch (err) {
    console.error("ivr session load failed:", err instanceof Error ? err.message : err);
    session = emptySession(req, lang);
  }

  // New call — greet and open the main menu.
  if (req.step === "greeting") {
    session = emptySession(req, lang);
    await persist(session);
    const greeting = withIvrRepeatHint(uiText(session.lang, "ivrGreeting"), session.lang);
    session.state.lastAnswer = greeting;
    await persist(session);
    return ask(req, session, greeting, { input: "both" });
  }

  if ((session.state.turns ?? 0) >= MAX_TURNS) {
    await endVoiceSession(req.provider, req.event.callId);
    return goodbye(session);
  }

  const { digit, speech } = callerInput(req.event);
  const copy = getAdvisoryCopy(session.lang);

  // 0 — repeat the last thing we said. Never consumes an advisory turn.
  if (digit === "0" && session.state.lastAnswer) {
    return ask(req, session, session.state.lastAnswer, {
      input: inputModeFor(session.currentStep ?? "menu"),
    });
  }

  // Main menu keypad — only while the caller is actually at the menu.
  if (session.currentStep === "menu" && digit && !speech) {
    if (digit === "1") {
      session.currentIntent = "advisory";
      session.currentStep = "clarify";
      session.state = { history: [], options: [], turns: session.state.turns ?? 0 };
      const prompt = withIvrRepeatHint(uiText(session.lang, "ivrAskProblem"), session.lang);
      session.state.lastAnswer = prompt;
      await persist(session);
      return ask(req, session, prompt, { input: "speech" });
    }
    if (digit === "2") {
      const entry = mandiEntryMenu("ivr", session.lang);
      session.currentIntent = "mandi";
      session.currentStep = "mandi";
      session.state = {
        history: [],
        options: [],
        mandi: entry.mandi,
        turns: session.state.turns ?? 0,
      };
      const prompt = withIvrRepeatHint(entry.text, session.lang);
      session.state.lastAnswer = prompt;
      await persist(session);
      return ask(req, session, prompt, { input: "speech" });
    }
    if (digit === "3") {
      session.currentIntent = "weather";
      session.currentStep = "weather";
      session.state = { history: [], options: [], turns: session.state.turns ?? 0 };
      const prompt = withIvrRepeatHint(weatherAsk("ivr", session.lang), session.lang);
      session.state.lastAnswer = prompt;
      await persist(session);
      return ask(req, session, prompt, { input: "speech" });
    }
  }

  // 9 during a clarify menu — "none of these", let the farmer speak freely.
  if (digit === OTHER_OPTION_DIGIT && session.currentStep === "clarify") {
    session.state.options = [];
    const prompt = withIvrRepeatHint(copy.ivrAskFreeform, session.lang);
    session.state.lastAnswer = prompt;
    await persist(session);
    return ask(req, session, prompt, { input: "speech" });
  }

  // Nothing heard — re-prompt once rather than dropping the call.
  const farmerText = speech || digit;
  if (!farmerText) {
    const reprompt = withIvrRepeatHint(
      session.currentStep === "clarify" ? copy.ivrClarifyReprompt : copy.ivrRepromptProblem,
      session.lang,
    );
    session.state.lastAnswer = reprompt;
    await persist(session);
    return ask(req, session, reprompt, {
      input: inputModeFor(session.currentStep ?? "menu"),
    });
  }

  let result: Awaited<ReturnType<typeof runAdvisoryStep>>;
  try {
    result = await advisoryTurn(req, session, farmerText);
  } catch (err) {
    // Gemini timed out or the pipeline threw — the farmer hears a plain recovery
    // line and keeps the call, never a provider or model error string.
    console.error("ivr advisory turn failed:", err instanceof Error ? err.message : err);
    const recovery = safeErrorPrompt(session.lang);
    session.state.lastAnswer = recovery.text;
    await persist(session);
    return ask(req, session, recovery.text, { input: "speech" });
  }

  applyResult(session, result, farmerText);
  await persist(session);

  if (result.phase === "done") {
    await endVoiceSession(req.provider, req.event.callId);
    return { prompts: [{ text: result.text, lang: session.lang }], hangup: true };
  }

  return ask(req, session, result.text, { input: inputModeFor(result.phase) });
}

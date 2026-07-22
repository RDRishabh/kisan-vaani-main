import { NextRequest, NextResponse } from "next/server";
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
import { getAdvisoryCopy } from "@/lib/advisory-i18n";
import { logQuery } from "@/lib/db";
import {
  extractPlaceFromWeatherQuery,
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
} from "@/lib/mandi-flow";
import {
  fetchOpenWeatherSmart,
  formatWeatherAdvisoryEn,
  formatWeatherAdvisoryHi,
  openWeatherApiKey,
} from "@/lib/openweather";

type Body = {
  query?: string;
  lang?: string;
  channel?: "ivr" | "sms";
  history?: AdvisoryMessage[];
  phase?: AdvisoryPhase | null;
  options?: string[];
  skipFollowup?: boolean;
  mandi?: MandiContext | null;
};

async function mandiPriceResponse(
  req: NextRequest,
  commodity: string,
  district: string,
  state: string,
  channel: "ivr" | "sms",
  lang: string,
): Promise<{ text: string; source: string; phase: "followup"; options: string[] }> {
  const effectiveLang = resolveEffectiveLang(lang);
  const { text: priceText, source } = await fetchMandiPriceText(
    commodity,
    state,
    appBaseUrl(req),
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
  return { text, source, phase: "followup", options: follow.options ?? [] };
}

function mandiMenuResponse(
  result: MandiMenuHandlerResult,
  channel: "ivr" | "sms",
  lang: string,
) {
  const text = channel === "ivr" ? withIvrRepeatHint(result.text, lang) : result.text;
  return NextResponse.json({
    text,
    source: "data.gov.in",
    phase: "mandi" as const,
    options: result.options,
    mandi: result.mandi,
    mandiStep: result.step,
  });
}

async function weatherResponse(
  place: string,
  channel: "ivr" | "sms",
  lang: string,
): Promise<NextResponse> {
  const effectiveLang = resolveEffectiveLang(lang);
  const copy = getAdvisoryCopy(effectiveLang);
  const follow = followupPrompt(channel, effectiveLang);
  if (!openWeatherApiKey()) {
    const unavailable =
      channel === "ivr" ? copy.weatherServiceUnavailable : copy.weatherUnavailable;
    const text = channel === "ivr" ? withIvrRepeatHint(unavailable, effectiveLang) : unavailable;
    return NextResponse.json({
      text: channel === "sms" ? `${text}\n\n${follow.text}` : `${text}\n\n${copy.ivrRepeatHint}\n\n${follow.text}`,
      source: "cached",
      phase: "followup",
      options: follow.options ?? [],
      lang: effectiveLang,
    });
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
      channel: channel === "sms" ? "sms" : "call",
      lang: effectiveLang,
      query: `weather ${place}`,
      responseSource: "openweathermap",
    });
    return NextResponse.json({
      text,
      source: "openweathermap",
      phase: "followup",
      options: follow.options ?? [],
      lang: effectiveLang,
    });
  } catch (err) {
    console.error("advisory weather error:", err instanceof Error ? err.message : err);
    const fail = copy.weatherUnavailable;
    return NextResponse.json({
      text: channel === "sms" ? `${fail}\n\n${follow.text}` : withIvrRepeatHint(fail, effectiveLang),
      source: "cached",
      phase: "followup",
      options: follow.options ?? [],
      lang: effectiveLang,
    });
  }
}

export async function POST(req: NextRequest) {
  let parsed: Body;
  try {
    parsed = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const {
    query = "",
    lang = "hi",
    channel = "ivr",
    history = [],
    phase = null,
    options: priorOptions,
    skipFollowup = false,
    mandi: mandiCtx = null,
  } = parsed;

  if (!query.trim()) {
    return NextResponse.json({ error: "query required" }, { status: 400 });
  }

  let farmerText = query.trim();
  const effectiveLang = resolveEffectiveLang(lang);
  const copy = getAdvisoryCopy(effectiveLang);

  if (phase === "followup" && priorOptions?.length) {
    const choice = resolveOptionChoice(farmerText, priorOptions);
    if (choice) {
      const idx = priorOptions.indexOf(choice);
      if (idx === 2 || /done|bas|dhanyavaad|thank/i.test(choice)) {
        return NextResponse.json({
          text: copy.thanksDone,
          source: "gemini",
          phase: "done",
          options: [],
          lang: effectiveLang,
        });
      }
      if (idx === 1 || /mandi|bhav|price/i.test(choice)) {
        const entry = mandiEntryMenu(channel, effectiveLang);
        const text = channel === "ivr" ? withIvrRepeatHint(entry.text, effectiveLang) : entry.text;
        return NextResponse.json({
          text,
          source: "data.gov.in",
          phase: "mandi",
          options: entry.options,
          mandi: entry.mandi,
          mandiStep: entry.step,
          lang: effectiveLang,
        });
      }
      if (idx === 0 || /aur|krishi|samasy|prashn|fasal|another|crop|problem/i.test(choice)) {
        return NextResponse.json({
          text: copy.askCropProblem,
          source: "gemini",
          phase: "listening",
          options: [],
          lang: effectiveLang,
        });
      }
    }
  }

  if (phase === "weather") {
    return weatherResponse(farmerText, channel, lang);
  }

  if (phase === "mandi") {
    const mandi = mandiCtx ?? startMandiContext();
    const result = handleMandiInput(farmerText, mandi, channel, effectiveLang);

    if (result.kind === "price") {
      const price = await mandiPriceResponse(
        req,
        result.commodity,
        result.district,
        result.state,
        channel,
        lang,
      );
      logQuery({
        channel: channel === "sms" ? "sms" : "call",
        lang,
        query: `mandi ${result.commodity} ${result.district}`,
        responseSource: price.source,
      });
      return NextResponse.json({ ...price, mandi: undefined, mandiStep: undefined });
    }

    return mandiMenuResponse(result as MandiMenuHandlerResult, channel, effectiveLang);
  }

  // Free-text weather / mandi — before Gemini (SMS helpline + demo).
  if (isWeatherIntent(farmerText)) {
    const place = extractPlaceFromWeatherQuery(farmerText);
    if (place) return weatherResponse(place, channel, lang);
    const ask =
      channel === "sms" ? weatherAsk("sms", effectiveLang) : withIvrRepeatHint(weatherAsk("ivr", effectiveLang), effectiveLang);
    return NextResponse.json({
      text: ask,
      source: "openweathermap",
      phase: "weather",
      options: [],
      lang: effectiveLang,
    });
  }

  if (isMandiIntent(farmerText)) {
    const entry = mandiEntryMenu(channel, effectiveLang);
    const text = channel === "ivr" ? withIvrRepeatHint(entry.text, effectiveLang) : entry.text;
    return NextResponse.json({
      text,
      source: "data.gov.in",
      phase: "mandi",
      options: entry.options,
      mandi: entry.mandi,
      mandiStep: entry.step,
    });
  }

  if (phase === "clarify" && priorOptions?.length) {
    if (isOtherOptionChoice(farmerText)) {
      const ask =
        channel === "sms"
          ? copy.smsAskFreeform
          : withIvrRepeatHint(copy.ivrAskFreeform, effectiveLang);
      return NextResponse.json({
        text: ask,
        source: "gemini",
        phase: "listening",
        options: [],
        lang: effectiveLang,
      });
    }
    const choice = resolveOptionChoice(farmerText, priorOptions);
    if (!choice && farmerText.trim().length < 4) {
      const reprompt =
        channel === "sms"
          ? copy.smsClarifyReprompt
          : withIvrRepeatHint(copy.ivrClarifyReprompt, effectiveLang);
      return NextResponse.json({
        text: reprompt,
        source: "cached",
        phase: "clarify",
        options: priorOptions,
        lang: effectiveLang,
      });
    }
    if (choice) farmerText = choice;
  } else if (needsProblemDescription(history, farmerText)) {
    const ask =
      channel === "sms"
        ? copy.askCropProblem
        : withIvrRepeatHint(copy.ivrRepromptProblem, effectiveLang);
    return NextResponse.json({
      text: ask,
      source: "cached",
      phase: "listening",
      options: [],
      lang: effectiveLang,
    });
  } else {
    const mapped = resolveOptionChoice(farmerText, priorOptions);
    if (mapped) farmerText = mapped;
  }

  const nextHistory: AdvisoryMessage[] = [...history, { role: "farmer", text: farmerText }];

  const turn = await runAdvisoryTurn({
    query: farmerText,
    history,
    lang,
    channel,
  });

  const sessionLang = resolveEffectiveLang(lang, turn.detectedLang);

  if (turn.phase === "clarify") {
    logQuery({
      channel: channel === "sms" ? "sms" : "call",
      lang: sessionLang,
      query: farmerText,
      responseSource: turn.source,
    });
    return NextResponse.json({
      text: turn.text,
      source: turn.source,
      phase: "clarify",
      options: turn.options ?? [],
      detectedLang: turn.detectedLang,
      lang: sessionLang,
    });
  }

  const advisorMessages: AdvisoryMessage[] = [{ role: "advisor", text: turn.text, kind: "advise" }];
  let responseText = turn.text;
  let responsePhase: AdvisoryPhase | "done" = "advise";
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
    channel: channel === "sms" ? "sms" : "call",
    lang: sessionLang,
    query: farmerText,
    responseSource: turn.source,
  });

  return NextResponse.json({
    text: responseText,
    source: turn.source,
    phase: responsePhase,
    options: responseOptions,
    history: [...nextHistory, ...advisorMessages],
    detectedLang: turn.detectedLang,
    lang: sessionLang,
  });
}
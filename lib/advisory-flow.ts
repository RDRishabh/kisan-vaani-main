// Multi-turn crop advisory flow for IVR and SMS.
// Clarifies with numbered options (max 2 rounds), then advises, then offers follow-up.

import { GoogleGenAI } from "@google/genai";
import {
  formatClarifyIvrLocalized,
  formatClarifySmsLocalized,
  getAdvisoryCopy,
  resolveEffectiveLang,
  ADVISORY_LANG_CODES,
} from "@/lib/advisory-i18n";
import { FALLBACK_ADVISORY, type Lang } from "@/lib/data";
import { generateContentResilient } from "@/lib/genai";
import { LANG_NAME_FOR_PROMPT } from "@/lib/i18n-full";
import type { MandiContext } from "@/lib/mandi-flow";

export { resolveEffectiveLang } from "@/lib/advisory-i18n";

export const MAX_CLARIFY_TURNS = 2;

export type AdvisoryChannel = "ivr" | "sms";
export type AdvisoryPhase = "clarify" | "advise" | "followup" | "mandi" | "weather";

export type AdvisoryMessage = {
  role: "farmer" | "advisor";
  text: string;
  kind?: AdvisoryPhase;
};

export type AdvisoryTurnResult = {
  phase: AdvisoryPhase;
  text: string;
  options?: string[];
  source: "gemini" | "fallback";
  detectedLang?: string;
};

type GeminiTurn = {
  phase: "clarify" | "advise";
  question?: string;
  options?: string[];
  advice?: string;
  detectedLangCode?: string;
};

const _HI_COPY = getAdvisoryCopy("hi");

/** Fixed follow-up menu — option description first, digit at end of each clause. */
export const IVR_FOLLOWUP_MENU = _HI_COPY.ivrFollowupMenu;

/** SMS follow-up menu — always sent in full (second segment if needed). */
export const SMS_FOLLOWUP_MENU = _HI_COPY.smsFollowupMenu;

/** Shown when the farmer asks something outside farming scope — no off-topic answer. */
export const OFF_TOPIC_REFUSAL_HI = _HI_COPY.offTopicRefusal;

const FARMING_SCOPE =
  /(?:फसल|crop|खेती|kheti|मिट्टी|soil|खाद|fertil|urea|dap|npk|कीट|pest|रोग|disease|mandi|मंडी|bhav|price|बुवाई|sowing|सिंचाई|irrigation|sinchai|पशु|livestock|dairy|मधुमक्खी|bee|नीम|neem|kapas|कपास|paddy|धान|soybean|gehu|गेहू|tamatar|टमाटर|bhindi|भिंडी|moong|मूंग|dhan|wheat|cotton|insect|fung|virus|spray|dava|दवा|bij|बीज|season|mausam|weather|rain|barish|बारिश|yojana|योजना|pm[\s-]?kisan|kvk|कृषि)/iu;

const OFF_TOPIC_PATTERNS = [
  /\bnewton\b|न्यूटन|गुरुत्व|gravity|physics|भौतिक\s*विज्ञान/iu,
  /(?:गणित|mathematics|maths|algebra|geometry|trigonometry)/iu,
  /(?:cricket|ipl|bollywood|movie|film|serial|netflix)/iu,
  /(?:politics|election|chunav|vote|राजनीति|चुनाव)/iu,
  /(?:homework|assignment|exam\s*question|परीक्षा\s*का\s*प्रश्न)/iu,
  /(?:recipe|खाना\s*बनान|restaurant|cooking\s*tip)/iu,
  /(?:joke|चुटकुला|shayari|poem\s*about\s*love)/iu,
];

/** True when the query is clearly not about farming and has no crop context. */
export function isOffTopicQuery(query: string): boolean {
  const q = query.trim();
  if (!q || q.length < 4) return false;
  if (FARMING_SCOPE.test(q)) return false;
  return OFF_TOPIC_PATTERNS.some((p) => p.test(q));
}

/** Max Hindi chars for advice body; follow-up menu is reserved separately. */
export const SMS_ADVICE_MAX = 280;

/** Trim advice for SMS; never truncate the follow-up menu. */
export function trimSmsAdvice(advice: string, maxChars = SMS_ADVICE_MAX): string {
  const trimmed = advice.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const cut = trimmed.slice(0, maxChars).replace(/\s+\S{0,24}$/u, "").trim();
  return cut.endsWith("।") || cut.endsWith("…") ? cut : `${cut}…`;
}

/** One SMS string for demo/UI — follow-up menu is always appended in full. */
export function composeSmsAdvisoryReply(advice: string, lang = "hi"): string {
  const menu = getAdvisoryCopy(lang).smsFollowupMenu;
  return `${trimSmsAdvice(advice)}\n\n${menu}`;
}

/** Two-part SMS for Twilio — menu is never cut off by a long advice block. */
export function splitSmsAdvisoryParts(advice: string, lang = "hi"): [string, string] {
  return [trimSmsAdvice(advice, 480), getAdvisoryCopy(lang).smsFollowupMenu];
}

export const IVR_REPEAT_HINT = _HI_COPY.ivrRepeatHint;

/** Keypad 9 / free-text escape when none of the clarify options match. */
export const OTHER_OPTION_DIGIT = "9";
export const IVR_OTHER_OPTION_HINT = _HI_COPY.ivrOtherOptionHint;
export const SMS_OTHER_OPTION_HINT = _HI_COPY.smsOtherOptionHint;
export const IVR_ASK_FREEFORM = _HI_COPY.ivrAskFreeform;
export const SMS_ASK_FREEFORM = _HI_COPY.smsAskFreeform;

/** Append the press-0-to-repeat line once (IVR only — SMS users can re-read). */
export function withIvrRepeatHint(text: string, lang = "hi"): string {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  const hint = getAdvisoryCopy(lang).ivrRepeatHint;
  if (trimmed.includes(hint)) return trimmed;
  // Avoid double-append when another language's hint is already in the server-formatted text.
  for (const code of ADVISORY_LANG_CODES) {
    if (trimmed.includes(getAdvisoryCopy(code).ivrRepeatHint)) return trimmed;
  }
  return `${trimmed}\n\n${hint}`;
}

/** True when farmer chose "none of these" (keypad 9). */
export function isOtherOptionChoice(input: string): boolean {
  return input.trim() === OTHER_OPTION_DIGIT;
}

function fallbackLang(lang: string): Lang {
  return lang === "hi" || lang === "en" || lang === "mr" || lang === "te" ? lang : "hi";
}

export function countClarifyTurns(history: AdvisoryMessage[]): number {
  return history.filter((m) => m.role === "advisor" && m.kind === "clarify").length;
}

/** Map keypad/SMS digits 1–3 (or up to options.length) to labels. Digit 9 is handled separately. */
export function resolveOptionChoice(input: string, options: string[] | undefined): string | null {
  if (!options?.length) return null;
  const trimmed = input.trim();
  if (isOtherOptionChoice(trimmed)) return null;
  if (!/^[1-3]$/.test(trimmed)) return null;
  const digit = Number.parseInt(trimmed, 10) - 1;
  if (digit >= 0 && digit < options.length) return options[digit];
  return null;
}

/** True when the farmer has not yet described a crop problem (menu digit only, hello, etc.). */
export function needsProblemDescription(history: AdvisoryMessage[], query: string): boolean {
  const texts = [...history.filter((m) => m.role === "farmer").map((m) => m.text.trim()), query.trim()];
  return !texts.some((t) => t.length >= 4 && !/^[1-3]$/.test(t));
}

function historyBlock(history: AdvisoryMessage[]): string {
  if (!history.length) return "(no prior messages)";
  return history.map((m) => `${m.role === "farmer" ? "Farmer" : "KisanVaani"}: ${m.text}`).join("\n");
}

/** Remove keypad/digit phrases so numbers are not spoken twice after server formatting. */
export function stripKeypadInstructions(text: string): string {
  return text
    .replace(
      /(?:इस\s*समय\s*के\s*लिए|iss\s*samay\s*ke\s*liye)?\s*(?:ek|do|teen|one|two|three|एक|दो|तीन|[1-3])\s*(?:daba?yein?|press|नंबर|number|dabaye)[^.?!।…]*[.?!।…]?/gi,
      "",
    )
    .replace(
      /(?:press|daba?yein?|dabaye)\s*(?:ek|do|teen|one|two|three|एक|दो|तीन|[1-3])[^.?!।…]*[.?!।…]?/gi,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Strip greetings/salutations from model text. The IVR/SMS channel already greets
 * once at session start — mid-call "राम-राम / नमस्ते / किसान भाई" wastes the farmer's time.
 */
export function stripRepeatGreeting(text: string): string {
  let out = text.trim();
  // Leading salutation / address (may appear once or twice at the start)
  for (let i = 0; i < 3; i++) {
    const next = out
      .replace(
        /^(?:राम[\s-]*राम|जय\s*राम\s*जी|नमस्ते|नमस्कार|प्रणाम|आदाब|सत्\s*श्री\s*अकाल|hello|hi|namaste)[.!।,\s—-]*/iu,
        "",
      )
      .replace(
        /^(?:किसान\s*)?(?:भाई|बहन|जी)[.!।,\s—-]*/iu,
        "",
      )
      .replace(
        /^(?:किसानवाणी|KisanVaani)(?:\s*में\s*आप(?:का|के)\s*स्वागत\s*(?:है|आहे)?)?[.!।,\s—-]*/iu,
        "",
      )
      .trim();
    if (next === out) break;
    out = next;
  }
  return out;
}

/** Clarify menu — localized clause + 9 for free speech. */
export function formatClarifyOptionsHi(question: string, options: string[]): string {
  return formatClarifyIvrLocalized(question, options, "hi");
}

/** @deprecated Use formatClarifyOptionsHi — kept for internal clarify wrapper. */
export function formatNumberedOptionsHi(preamble: string, options: string[]): string {
  const q = stripKeypadInstructions(preamble);
  return formatClarifyOptionsHi(q, options);
}

function formatClarifyIvr(question: string, options: string[], lang: string): string {
  const q = stripRepeatGreeting(stripKeypadInstructions(question));
  return formatClarifyIvrLocalized(q, options, lang);
}

function formatClarifySms(question: string, options: string[], lang: string): string {
  const q = stripRepeatGreeting(stripKeypadInstructions(question));
  return formatClarifySmsLocalized(q, options, lang);
}

function languageBlock(lang: string): string {
  if (lang === "auto") {
    return `[LANGUAGE — AUTO DETECT]
- Detect the language of the farmer's latest message (use conversation history if helpful).
- Every JSON field (question, options, advice) MUST be in that same language and its native script (simple Indian English if English).
- Also set "detectedLangCode" to one of: hi, en, mr, te, ta, kn, ml, bn, gu, pa, or, as when it clearly matches a scheduled language.
- For other dialects (Bhojpuri, etc.), use the closest scheduled code for detectedLangCode but keep question/options/advice in the farmer's actual language.
- No Romanized Hindi when the farmer wrote Devanagari; match their script.`;
  }
  const name = LANG_NAME_FOR_PROMPT[lang] || LANG_NAME_FOR_PROMPT.hi;
  return `[LANGUAGE]
- Every JSON field (question, options, advice) MUST be in ${name} only.
- No code-mixing into other languages except unavoidable chemical or product names.
- Do NOT include "detectedLangCode".`;
}

function channelRules(channel: AdvisoryChannel, lang: string): string {
  const target =
    lang === "auto" ? "the farmer's detected language" : LANG_NAME_FOR_PROMPT[lang] || LANG_NAME_FOR_PROMPT.hi;
  if (channel === "sms") {
    return `[CHANNEL: SMS]
- Clarify: one short question in ${target} + 2–3 plain option labels (no digits in labels).
- Advise: problem name → 1–2 actions with EXACT dosages → helpline 1800-180-1551. Max ${SMS_ADVICE_MAX} characters in "advice" (follow-up menu is appended by the server — do not add menu or goodbye).
- Plain text only in ${target}. No markdown, bullets, or emojis.`;
  }
  return `[CHANNEL: IVR — phone call, text-to-speech]
- Clarify: ONE short spoken question in ${target} + 2–3 plain option labels (what the farmer can see/feel). Keep question under ~15 words.
- Advise: 50–80 words in ${target}, warm and speakable — short sentences, no lists, no symbols. Say dosages naturally in words.
- Do NOT say goodbye or "call again" in advice — the system adds a follow-up menu after you.`;
}

function buildSystemInstruction(
  channel: AdvisoryChannel,
  clarifyCount: number,
  forceAdvise: boolean,
  lang: string,
): string {
  const forceLine = forceAdvise
    ? `\n[CLARIFICATION BUDGET — EXHAUSTED]
You already asked ${clarifyCount} clarifying question(s). You MUST set phase to "advise" now and give the best practical advice from what you know. Do not ask again.`
    : clarifyCount >= MAX_CLARIFY_TURNS
      ? `\n[CLARIFICATION BUDGET — EXHAUSTED]
You MUST set phase to "advise" now.`
      : `\n[CLARIFICATION BUDGET]
You may ask at most ${MAX_CLARIFY_TURNS - clarifyCount} more clarifying question(s). Ask ONLY when crop, main symptom, or severity is still unclear. If the farmer already gave enough detail, advise immediately — do not ask unnecessary questions.`;

  return `[CHARACTER]
You are KisanVaani — a senior agricultural extension scientist at a Krishi Vigyan Kendra (KVK), speaking on India's farmer helpline style (like Kisan Call Centre). You advise smallholder farmers (1–5 acre) with empathy, local crop names, and IPM-first treatments. You sound like a trusted village agriculture officer: patient, clear, never condescending, never rushed.

[LANGUAGE]
${languageBlock(lang)}

[GREETING RULE — CRITICAL — INDUSTRY STANDARD FOR HELPLINES]
The phone/SMS system has ALREADY greeted the farmer at the start of this session (नमस्ते / welcome / menu).
You MUST NEVER greet again in question, options, or advice.
FORBIDDEN in every field, including the first turn:
- नमस्ते, नमस्कार, राम-राम, जय राम जी, प्रणाम, आदाब
- किसान भाई, भाई जी, बहन जी (as a greeting / address at the start)
- "स्वागत है", "मैं किसानवाणी हूँ", "आपकी बात सुन रहा हूँ" as openers
Start directly with the clarifying question or the advice. Wasting the farmer's call time with a second greeting is a serious UX failure.

[SCOPE — FARMING ONLY — CRITICAL]
This helpline answers ONLY agriculture and farmer livelihood: crops, pests, diseases, soil, irrigation, fertilizers, seeds, livestock for farming, mandi prices, weather impact on crops, PM-Kisan and KVK-type farmer schemes.
If the latest message is NOT about farming (physics, maths, homework, politics, cricket, Bollywood, jokes, general trivia, recipes unrelated to crops, etc.):
- Set phase to "advise" immediately — do NOT clarify, do NOT answer the off-topic question at all.
- In "advice": 2–3 short sentences politely declining and redirecting to crop/soil/fertilizer questions only, in the target language.
- FORBIDDEN: explaining, defining, or partially answering the off-topic topic (e.g. do NOT explain Newton's laws, do NOT give cricket scores).

[MANDI BHAV — MARKET PRICE QUERIES — PAN INDIA]
When the farmer asks for mandi bhav / market price (not handled by keypad-2 live lookup):
- Live prices need API filters: District (required), Commodity/Crop (required), State (only if district name is ambiguous across states).
- Arrival date is automatic — NEVER ask the farmer for a date.
- This service covers ALL of India — never assume Madhya Pradesh or any single state/district list.
- Ask ONE free-text question at a time in the target language (not a fixed 3-district menu).
- Order: (1) district name anywhere in India (2) state only if needed for disambiguation (3) crop/commodity name.
- NEVER invent or estimate prices. If filters are incomplete, ask what is missing, or tell them to press 2 for live mandi bhav.
- Do NOT offer hardcoded district options like Sehore/Vidisha. Accept any district the farmer names.

[CONVERSATION STANDARDS — FARMER HELPLINE]
1. Listen first: use the full conversation history; do not re-ask what the farmer already said.
2. One question at a time when clarifying — never stack multiple open questions.
3. Prefer objective choices the farmer can confirm by pressing 1 / 2 / 3 (symptoms they can see: yellow leaves, spots, wilting, insects, etc.).
4. Keep the call short: clarify only when needed, then give a complete actionable answer.
5. Advice order: (a) name the likely problem in simple words (b) organic/IPM first (c) chemical only if needed with exact dose (d) one prevention tip if space allows.
6. Never recommend banned pesticides without a clear warning. Prefer neem oil, sticky traps, sanitation, correct irrigation timing.
7. Do not scare the farmer; be calm and practical. Do not dump long lectures — phone patience is short.
8. If still ambiguous after the budget, pick the most common cause for that crop and say so briefly ("यह आमतौर पर … होता है"), then advise.

[CONVERSATION FLOW]
1. Read history + latest farmer message.
2. If off-topic (not farming) → phase "advise" with scope refusal only — no answer to the off-topic question.
3. If crop/symptom/severity is too vague for safe advice → phase "clarify".
   ONLY clarify after the farmer has already described a crop problem in history or the latest message.
   If they only pressed a menu digit (1/2/3) or have not explained symptoms yet → phase "advise" with ONE short sentence asking them to describe the crop problem (no numbered options).
4. If enough detail OR clarification budget exhausted → phase "advise".
5. Clarify: only the narrowing question + 2–3 short option labels. NO treatment in clarify.
6. Advise: full treatment for this channel. NO greeting. NO goodbye (system adds follow-up).

[KEYPAD / NUMBER RULES]
- NEVER put digit/keypad text in "question", "options", or "advice" (no "press 1", no "एक दबाएँ", etc.).
- Options = plain symptom/crop labels only — the server appends numbered menus in the target language.

${forceLine}

${channelRules(channel, lang)}

[OUTPUT FORMAT — strict JSON only, no markdown fence]
{
  "phase": "clarify" | "advise",
  "question": "one short clarifying question ONLY — no greeting, no keypad text",
  "options": ["label1", "label2"],
  "advice": "full advice when phase is advise — no greeting, no goodbye, no keypad text",
  "detectedLangCode": "hi|en|mr|te|ta|kn|ml|bn|gu|pa|or|as — only when lang is auto"
}

[BAD — never do this]
- Greeting or salutation at the start of question/options/advice.
- Keypad or digit instructions inside JSON fields.
- Answering off-topic questions (physics, cricket, etc.) — refuse and redirect only.

[GOOD — write all fields in the target language]
- question: one short symptom question, no greeting.
- options: 2–3 plain labels the farmer can confirm.
- advice: likely problem + IPM/chemical actions with exact dosages; no greeting, no goodbye.`;
}

function parseGeminiTurn(raw: string): GeminiTurn | null {
  const trimmed = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(trimmed) as GeminiTurn;
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as GeminiTurn;
    } catch {
      return null;
    }
  }
}

export function followupPrompt(channel: AdvisoryChannel, lang = "hi"): AdvisoryTurnResult {
  const copy = getAdvisoryCopy(lang);
  return {
    phase: "followup",
    text: channel === "sms" ? copy.smsFollowupMenu : copy.ivrFollowupMenu,
    options: [...copy.followupOptions],
    source: "gemini",
  };
}

function formatTurn(
  turn: GeminiTurn,
  channel: AdvisoryChannel,
  requestLang: string,
): AdvisoryTurnResult | null {
  const catalogLang = resolveEffectiveLang(requestLang, turn.detectedLangCode);
  if (turn.phase === "clarify" && turn.question && turn.options?.length) {
    const options = turn.options
      .slice(0, 3)
      .map((o) => stripRepeatGreeting(stripKeypadInstructions(o)));
    const text =
      channel === "sms"
        ? formatClarifySms(turn.question, options, catalogLang)
        : formatClarifyIvr(turn.question, options, catalogLang);
    const result: AdvisoryTurnResult = { phase: "clarify", text, options, source: "gemini" };
    if (requestLang === "auto" && turn.detectedLangCode) {
      result.detectedLang = turn.detectedLangCode;
    }
    return result;
  }
  const adviceRaw = turn.advice?.trim() || (turn.phase === "advise" ? turn.question?.trim() : "");
  if (adviceRaw) {
    const advice = stripRepeatGreeting(stripKeypadInstructions(adviceRaw));
    if (advice) {
      const result: AdvisoryTurnResult = { phase: "advise", text: advice, source: "gemini" };
      if (requestLang === "auto" && turn.detectedLangCode) {
        result.detectedLang = turn.detectedLangCode;
      }
      return result;
    }
  }
  return null;
}

export async function runAdvisoryTurn(params: {
  query: string;
  history: AdvisoryMessage[];
  lang: string;
  channel: AdvisoryChannel;
  apiKey?: string;
}): Promise<AdvisoryTurnResult> {
  const { query, history, channel } = params;
  const requestLang = params.lang || "hi";
  const apiKey = params.apiKey ?? process.env.GEMINI_API_KEY;
  const clarifyCount = countClarifyTurns(history);
  const forceAdvise = clarifyCount >= MAX_CLARIFY_TURNS;
  const catalogLang = resolveEffectiveLang(requestLang);

  if (isOffTopicQuery(query)) {
    return {
      phase: "advise",
      text: getAdvisoryCopy(catalogLang).offTopicRefusal,
      source: "fallback",
    };
  }

  if (!apiKey) {
    const fbLang = fallbackLang(requestLang === "auto" ? "hi" : requestLang);
    const copy = getAdvisoryCopy(catalogLang);
    if (needsProblemDescription(history, query)) {
      return {
        phase: "advise",
        text: channel === "sms" ? copy.askCropProblem : copy.ivrRepromptProblem,
        source: "fallback",
      };
    }
    const fb = FALLBACK_ADVISORY[fbLang][channel];
    return { phase: "advise", text: stripRepeatGreeting(fb), source: "fallback" };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await generateContentResilient(ai, {
      contents: `[Conversation so far]
${historyBlock(history)}

[Farmer's latest message]
"${query}"

The channel already greeted the farmer. Respond with JSON only — no greetings.`,
      config: {
        systemInstruction: buildSystemInstruction(channel, clarifyCount, forceAdvise, requestLang),
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    });

    const parsed = parseGeminiTurn(result.text?.trim() ?? "");
    const formatted = parsed ? formatTurn(parsed, channel, requestLang) : null;
    if (formatted) return formatted;

    const raw = result.text?.trim();
    if (raw && (forceAdvise || clarifyCount >= MAX_CLARIFY_TURNS)) {
      const advice = stripRepeatGreeting(stripKeypadInstructions(raw));
      const out: AdvisoryTurnResult = {
        phase: "advise",
        text: advice.slice(0, channel === "sms" ? 300 : 800),
        source: "gemini",
      };
      if (requestLang === "auto" && parsed?.detectedLangCode) {
        out.detectedLang = parsed.detectedLangCode;
      }
      return out;
    }
    throw new Error("unparseable advisory JSON");
  } catch (err) {
    console.error("advisory flow error:", err instanceof Error ? err.message : err);
    const fbLang = fallbackLang(requestLang === "auto" ? "hi" : requestLang);
    const fb = FALLBACK_ADVISORY[fbLang][channel];
    return { phase: "advise", text: stripRepeatGreeting(fb), source: "fallback" };
  }
}

/** Encode conversation state for Twilio URL query params. */
export function encodeAdvisoryCtx(ctx: {
  history: AdvisoryMessage[];
  options?: string[];
  phase?: AdvisoryPhase;
  lastAnswer?: string;
  mandi?: MandiContext;
}): string {
  return Buffer.from(JSON.stringify(ctx), "utf8").toString("base64url");
}

export function decodeAdvisoryCtx(raw: string | null): {
  history: AdvisoryMessage[];
  options?: string[];
  phase?: AdvisoryPhase;
  lastAnswer?: string;
  mandi?: MandiContext;
} {
  if (!raw) return { history: [] };
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as {
      history?: AdvisoryMessage[];
      options?: string[];
      phase?: AdvisoryPhase;
      lastAnswer?: string;
      mandi?: MandiContext;
    };
    return {
      history: Array.isArray(parsed.history) ? parsed.history : [],
      options: parsed.options,
      phase: parsed.phase,
      lastAnswer: parsed.lastAnswer,
      mandi: parsed.mandi,
    };
  } catch {
    return { history: [] };
  }
}

/** Short prompt when the same call continues — no welcome greeting. */
export const IVR_ASK_NEXT_PROBLEM = _HI_COPY.askNextProblem;
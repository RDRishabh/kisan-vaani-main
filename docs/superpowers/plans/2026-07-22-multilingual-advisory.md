# Multilingual Advisory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make IVR/SMS multi-turn advisory reply in the farmer’s selected language (12 codes) or Auto-detect from their text, including server menus and canned strings.

**Architecture:** Pass `lang` into Gemini `buildSystemInstruction`; add `lib/advisory-i18n.ts` catalogs for menus/hints; on `auto`, parse `detectedLangCode` from Gemini JSON and persist it on the session. Digits `1|2|3` stay Arabic numerals; Gemini never embeds keypad text.

**Tech Stack:** Next.js 16, TypeScript, `@google/genai`, existing `LANG_NAME_FOR_PROMPT` in `lib/i18n-full.ts`.

## Global Constraints

- Languages: `hi|en|mr|te|ta|kn|ml|bn|gu|pa|or|as` + session value `auto` (from `LANGS_FULL`).
- Server owns numbering; Gemini JSON options are plain labels only.
- Catalog missing key → Hindi fallback.
- Live Twilio SMS default `lang` remains `hi` unless session is `auto` or a regional code.
- No new test runner (project has none) — verify with `npx tsc --noEmit` and manual demo checks.
- Do not commit unless the user explicitly asks.

## File map

| File | Responsibility |
|------|----------------|
| `lib/advisory-i18n.ts` | **Create** — catalogs + helpers `resolveCatalogLang`, `advisoryStrings`, `formatClarifySmsLocalized`, etc. |
| `lib/advisory-flow.ts` | Lang-aware prompt, formatters, `runAdvisoryTurn` returns `detectedLang?` |
| `app/api/advisory/route.ts` | Pass lang into follow-ups; return `detectedLang` |
| `lib/twilio.ts` | Persist resolved lang; localize follow-up / freeform |
| `app/api/telephony/sms/route.ts` | Localized empty-body hint |
| `lib/helpline-intent.ts` | Lang-aware weather ask getters |
| `lib/mandi-flow.ts` | Lang-aware mandi entry ask getters (or thin wrappers) |
| `components/DemoClient.tsx` | Send `lang: "auto"` for SMS multi-turn; show detected lang |

---

### Task 1: Advisory i18n catalog module

**Files:**
- Create: `lib/advisory-i18n.ts`
- Consumes: `LANG_NAME_FOR_PROMPT` / `LANGS_FULL` from `lib/i18n-full.ts` (import codes only; do not duplicate prompt name map)

**Interfaces:**
- Produces:
  - `export type AdvisoryLangCode = "hi"|"en"|"mr"|"te"|"ta"|"kn"|"ml"|"bn"|"gu"|"pa"|"or"|"as"`
  - `export const ADVISORY_LANG_CODES: AdvisoryLangCode[]`
  - `export function resolveCatalogLang(lang: string | undefined | null): AdvisoryLangCode` — maps `auto`/unknown → `hi`; valid codes pass through
  - `export type AdvisoryCopy = { smsFollowupMenu, ivrFollowupMenu, offTopicRefusal, ivrRepeatHint, smsOtherOptionHint, ivrOtherOptionHint, smsAskFreeform, ivrAskFreeform, clarifyPrefix, smsAskWeather, ivrAskWeather, smsMandiAskDistrict, ivrMandiAskDistrict, askNextProblem, smsEmptyBody, thanksDone, askCropProblem, followupOptions: [string, string, string], digitWords: [string, string, string] }`
  - `export function getAdvisoryCopy(lang: string): AdvisoryCopy`
  - `export function formatClarifySmsLocalized(question: string, options: string[], lang: string): string`
  - `export function formatClarifyIvrLocalized(question: string, options: string[], lang: string): string`

- [ ] **Step 1: Create `lib/advisory-i18n.ts` with helpers + full Hindi and English copy; other 10 langs with accurate translations of the same keys**

Implement `resolveCatalogLang`:

```ts
import { LANGS_FULL } from "@/lib/i18n-full";

export type AdvisoryLangCode =
  | "hi" | "en" | "mr" | "te" | "ta" | "kn"
  | "ml" | "bn" | "gu" | "pa" | "or" | "as";

export const ADVISORY_LANG_CODES = LANGS_FULL.map((l) => l.code) as AdvisoryLangCode[];

export function resolveCatalogLang(lang: string | undefined | null): AdvisoryLangCode {
  if (lang && (ADVISORY_LANG_CODES as string[]).includes(lang)) return lang as AdvisoryLangCode;
  return "hi";
}
```

Hindi `smsFollowupMenu` / `ivrFollowupMenu` must match current strings in `advisory-flow.ts` exactly (regression). English examples:

```ts
smsFollowupMenu:
  "If you have another crop problem, reply 1. For mandi prices, reply 2 or type mandi. For weather, type weather and your place. If that is all for now, reply 3.",
ivrFollowupMenu:
  "If you have another crop problem or farming question, press one. For mandi prices, press two. If that is all for now, press three. Thank you.",
offTopicRefusal:
  "This helpline is only for farming and crops. Please ask about your crop, soil, or fertilizer.",
clarifyPrefix: "To understand a bit more —",
// SMS clause builder:
// `If ${label}, reply ${i+1}`  (English)
// Hindi keep: `यदि ${label} है, तो ${i+1}`
```

`formatClarifySmsLocalized`:

```ts
export function formatClarifySmsLocalized(question: string, options: string[], lang: string): string {
  const copy = getAdvisoryCopy(lang);
  const q = question.trim();
  const parts = options.slice(0, 3).map((opt, i) =>
    lang === "en" || resolveCatalogLang(lang) === "en"
      ? `If ${opt}, reply ${i + 1}`
      : // For Indic: use language-specific templates stored on copy if needed;
        // minimal approach: store `smsClause(label, n)` per lang as template strings with {label} {n}
        copy.smsClauseTemplate.replace("{label}", opt).replace("{n}", String(i + 1)),
  );
  return `${q} ${parts.join(copy.clauseJoin)}. ${copy.smsOtherOptionHint}`.slice(0, 300);
}
```

Prefer storing on `AdvisoryCopy`:

```ts
smsClauseTemplate: string; // e.g. "यदि {label} है, तो {n}" / "If {label}, reply {n}"
ivrClauseTemplates: [string, string, string]; // with {label} only; digit word baked in OR use digitWords
clauseJoin: string; // "। " or ". "
```

Include all 12 languages for every key (no lazy empty objects).

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors from `lib/advisory-i18n.ts`

- [ ] **Step 3: Do not commit** (unless user asks)

---

### Task 2: Lang-aware Gemini prompt + `runAdvisoryTurn`

**Files:**
- Modify: `lib/advisory-flow.ts`
- Consumes: `getAdvisoryCopy`, `resolveCatalogLang`, `formatClarifySmsLocalized`, `formatClarifyIvrLocalized`, `LANG_NAME_FOR_PROMPT`

**Interfaces:**
- Produces:
  - `buildSystemInstruction(channel, clarifyCount, forceAdvise, lang: string): string`
  - `AdvisoryTurnResult` extended: `detectedLang?: string`
  - `runAdvisoryTurn` uses `params.lang` in prompt + formatters
  - `followupPrompt(channel, lang: string)`
  - Re-export catalog strings via thin wrappers OR update call sites to use catalog (prefer call sites import from `advisory-i18n` for new code; keep exported Hindi constants as deprecated aliases pointing at `getAdvisoryCopy("hi")` for compatibility)

- [ ] **Step 1: Extend types and `parseGeminiTurn`**

```ts
type GeminiTurn = {
  phase: "clarify" | "advise";
  question?: string;
  options?: string[];
  advice?: string;
  detectedLangCode?: string;
};

export type AdvisoryTurnResult = {
  phase: AdvisoryPhase;
  text: string;
  options?: string[];
  source: "gemini" | "fallback";
  detectedLang?: string;
};
```

- [ ] **Step 2: Rewrite `[LANGUAGE]` block in `buildSystemInstruction`**

Add `lang` parameter. Import `LANG_NAME_FOR_PROMPT` from `@/lib/i18n-full`.

```ts
function languageBlock(lang: string): string {
  if (lang === "auto") {
    return `[LANGUAGE — AUTO DETECT]
- Detect the language of the farmer's latest message (and history if helpful).
- Every JSON field (question, options, advice) MUST be in that same language and its native script (simple Indian English if English).
- Also set "detectedLangCode" to one of: hi, en, mr, te, ta, kn, ml, bn, gu, pa, or, as when it clearly matches; for other dialects use the closest scheduled code for menus but keep question/options/advice in the farmer's actual language.
- No Romanized Hindi when the farmer wrote Devanagari; match their script.`;
  }
  const name = LANG_NAME_FOR_PROMPT[lang] || LANG_NAME_FOR_PROMPT.hi;
  return `[LANGUAGE]
- Every JSON field (question, options, advice) MUST be in ${name} only.
- No code-mixing into other languages except unavoidable chemical/product names.
- Do NOT include "detectedLangCode" unless lang was auto.`;
}
```

Replace all hardcoded “Hindi” channel-rule wording with “the target language”. Keep greeting ban list (multilingual salutations already partially listed). Keep keypad rules unchanged.

Update OUTPUT FORMAT example to mention optional `detectedLangCode` for auto.

- [ ] **Step 3: Wire formatters and `runAdvisoryTurn`**

```ts
function formatTurn(turn: GeminiTurn, channel: AdvisoryChannel, lang: string): AdvisoryTurnResult | null {
  const catalogLang = turn.detectedLangCode && lang === "auto"
    ? resolveCatalogLang(turn.detectedLangCode)
    : resolveCatalogLang(lang);
  // ... format clarify with formatClarifySmsLocalized(..., catalogLang)
  // attach detectedLang when lang === "auto" && turn.detectedLangCode
}

export async function runAdvisoryTurn(params: {...}): Promise<AdvisoryTurnResult> {
  const lang = params.lang || "hi";
  // off-topic: getAdvisoryCopy(resolveCatalogLang(lang === "auto" ? "hi" : lang)).offTopicRefusal
  //   For auto off-topic before detection, Hindi refusal is OK; or English if query is Latin-only — keep simple: hi fallback for auto off-topic
  systemInstruction: buildSystemInstruction(channel, clarifyCount, forceAdvise, lang),
  // formatTurn(..., lang)
  // fallback clarify only for hi or when no key; else advise with FALLBACK_ADVISORY[fallbackLang]
}
```

Update `followupPrompt(channel, lang)`:

```ts
export function followupPrompt(channel: AdvisoryChannel, lang = "hi"): AdvisoryTurnResult {
  const copy = getAdvisoryCopy(lang);
  return {
    phase: "followup",
    text: channel === "sms" ? copy.smsFollowupMenu : copy.ivrFollowupMenu,
    options: [...copy.followupOptions],
    source: "gemini",
  };
}
```

Update `composeSmsAdvisoryReply(advice, lang)` / `splitSmsAdvisoryParts(advice, lang)` to use catalog menu.

Keep exports `SMS_FOLLOWUP_MENU` etc. as `getAdvisoryCopy("hi").smsFollowupMenu` aliases so older imports compile during migration.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS (fix any call sites that need the new `lang` arg — fixed in Task 3)

---

### Task 3: Wire `/api/advisory` + Twilio SMS

**Files:**
- Modify: `app/api/advisory/route.ts`
- Modify: `lib/twilio.ts`
- Modify: `app/api/telephony/sms/route.ts`

**Interfaces:**
- Consumes: `followupPrompt(channel, lang)`, `runAdvisoryTurn` → `detectedLang`, `getAdvisoryCopy`
- Produces: JSON may include `detectedLang?: string`; session `lang` updated from detection

- [ ] **Step 1: Update `app/api/advisory/route.ts`**

Everywhere `followupPrompt(channel)` → `followupPrompt(channel, resolvedLang)`.

Define:

```ts
function resolvedLang(lang: string, detected?: string): string {
  if (lang === "auto" && detected) return resolveCatalogLang(detected);
  return lang === "auto" ? "hi" : resolveCatalogLang(lang);
}
```

After `runAdvisoryTurn`, set `const effectiveLang = resolvedLang(lang, turn.detectedLang)`.

Use `getAdvisoryCopy(effectiveLang)` for `SMS_ASK_FREEFORM` / `IVR_ASK_FREEFORM` / weather asks.

Return:

```ts
return NextResponse.json({
  text: responseText,
  source: turn.source,
  phase: responsePhase,
  options: responseOptions,
  history: [...],
  detectedLang: turn.detectedLang,
  lang: effectiveLang,
});
```

Follow-up index handling: when `phase === "followup"`, branch on digit via `resolveOptionChoice` then **option index**:

```ts
const idx = priorOptions.indexOf(choice);
if (idx === 2) { /* done */ }
if (idx === 1) { /* mandi */ }
if (idx === 0) { /* new problem */ }
```

Keep keyword regex as secondary for free-text “mandi” / “मंडी”.

- [ ] **Step 2: Update `lib/twilio.ts` `textAdvisory`**

Same `effectiveLang` persistence:

```ts
const sessionLang = session?.lang ?? "hi";
// after turn:
const lang = sessionLang === "auto" && turn.detectedLang
  ? resolveCatalogLang(turn.detectedLang)
  : sessionLang;
saveAdvisorySession(phone, { ..., lang });
followupPrompt("sms", lang);
splitSmsAdvisoryParts(turn.text, lang);
```

Freeform / weather / thanks strings from `getAdvisoryCopy(lang)`.

Follow-up menu branching by option index (same as advisory route).

- [ ] **Step 3: Update empty SMS body in `app/api/telephony/sms/route.ts`**

```ts
import { getAdvisoryCopy } from "@/lib/advisory-i18n";
// use getAdvisoryCopy("hi").smsEmptyBody for anonymous empty (no session yet)
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS

---

### Task 4: Weather + mandi entry strings by language

**Files:**
- Modify: `lib/helpline-intent.ts`
- Modify: `lib/mandi-flow.ts` (entry asks only)
- Modify: call sites in `advisory/route.ts` and `twilio.ts` that use `SMS_ASK_WEATHER_DISTRICT` / mandi asks

**Interfaces:**
- Produces: `askWeatherDistrict(channel, lang)`, or use `getAdvisoryCopy(lang).smsAskWeather` directly at call sites

- [ ] **Step 1: Point weather/mandi entry asks at catalog**

In `helpline-intent.ts`:

```ts
export const SMS_ASK_WEATHER_DISTRICT = /* keep hi default for imports */;
export function weatherAsk(channel: "sms"|"ivr", lang = "hi"): string {
  const c = getAdvisoryCopy(lang);
  return channel === "sms" ? c.smsAskWeather : c.ivrAskWeather;
}
```

Same pattern for mandi district ask in `mandi-flow.ts` → `mandiAskDistrict(channel, lang)`.

Update call sites to pass session/request `lang`.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`

---

### Task 5: DemoClient Auto for SMS multi-turn

**Files:**
- Modify: `components/DemoClient.tsx`

**Interfaces:**
- Consumes: `/api/advisory` response fields `detectedLang`, `lang`

- [ ] **Step 1: Send real lang including auto**

Where advisory is fetched (~line 357):

```ts
lang: lang === "auto" ? "auto" : uiLang,
```

(Previously always `uiLang` which forced `hi` for auto.)

- [ ] **Step 2: After first advisory response, if `data.detectedLang` or `data.lang`, optionally show a small “Detected: Tamil” note; keep picker on Auto**

Do not force-change the picker away from Auto (session language is returned for display only).

- [ ] **Step 3: Ensure SMS mode with Auto still uses `/api/advisory` (multi-turn), not only `/api/voice`**

Call mode + Auto may keep `/api/voice` one-shot as today; SMS + Auto must use advisory.

- [ ] **Step 4: Typecheck / lint**

Run: `npx tsc --noEmit`

---

### Task 6: Manual acceptance (spec checklist)

- [ ] **Step 1: Start dev server** `npm run dev`
- [ ] **Step 2: Demo Tamil SMS** — clarify + advice + follow-up in Tamil; digits 1/2/3 work
- [ ] **Step 3: Demo English SMS** — English menus + advice
- [ ] **Step 4: Demo Auto SMS** — English query → English; Hindi query → Hindi; follow-up stays consistent after detection
- [ ] **Step 5: Off-topic in English selection → English refusal
- [ ] **Step 6: Hindi regression — picker Hindi behaves as before
- [ ] **Step 7: Update design doc status to Implemented (optional one-line)

---

## Spec coverage self-review

| Spec requirement | Task |
|------------------|------|
| Lang-aware `buildSystemInstruction` | Task 2 |
| Auto + `detectedLangCode` + session persist | Tasks 2–3 |
| Catalog menus / clarify / off-topic | Tasks 1–2 |
| Digits server-owned | Tasks 1–2 |
| Advisory + Twilio wiring | Task 3 |
| Weather/mandi entry asks | Task 4 |
| Demo Auto SMS | Task 5 |
| Acceptance tests | Task 6 |
| Live SMS default hi | Task 3 (unchanged default) |
| `/api/voice` one-shot unchanged | Task 5 notes |

## Placeholder scan

No TBD/TODO steps; verification uses `tsc` because no test runner exists.

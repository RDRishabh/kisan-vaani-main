### Task 1: Advisory i18n catalog module

**Files:**
- Create: `lib/advisory-i18n.ts`
- Consumes: `LANG_NAME_FOR_PROMPT` / `LANGS_FULL` from `lib/i18n-full.ts` (import codes only; do not duplicate prompt name map)

**Interfaces:**
- Produces:
  - `export type AdvisoryLangCode = "hi"|"en"|"mr"|"te"|"ta"|"kn"|"ml"|"bn"|"gu"|"pa"|"or"|"as"`
  - `export const ADVISORY_LANG_CODES: AdvisoryLangCode[]`
  - `export function resolveCatalogLang(lang: string | undefined | null): AdvisoryLangCode` — maps `auto`/unknown → `hi`; valid codes pass through
  - `export type AdvisoryCopy = { smsFollowupMenu, ivrFollowupMenu, offTopicRefusal, ivrRepeatHint, smsOtherOptionHint, ivrOtherOptionHint, smsAskFreeform, ivrAskFreeform, clarifyPrefix, smsAskWeather, ivrAskWeather, smsMandiAskDistrict, ivrMandiAskDistrict, askNextProblem, smsEmptyBody, thanksDone, askCropProblem, followupOptions: [string, string, string], digitWords: [string, string, string], smsClauseTemplate, ivrClauseTemplates: [string, string, string], clauseJoin }`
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

**Hindi source of truth (must match exactly — copy from current `lib/advisory-flow.ts`):**

```
ivrFollowupMenu: "यदि आपके पास किसी और फसल की समस्या है, या कृषि से जुड़ा कुछ और जानना चाहते हैं, तो एक दबाएँ। मंडी भाव जानने के लिए दो दबाएँ। यदि अभी के लिए बस इतना ही, तो तीन दबाएँ। धन्यवाद।"

smsFollowupMenu: "यदि और फसल की समस्या है, तो 1। मंडी भाव के लिए 2 या मंडी लिखें। मौसम के लिए मौसम और जगह लिखें। अभी के लिए बस, तो 3।"

offTopicRefusal: "यह हेल्पलाइन केवल खेती और फसलों से जुड़ी समस्याओं के लिए है। कृपया अपनी फसल, मिट्टी या खाद से संबंधित प्रश्न पूछें।"

ivrRepeatHint: "दोहराने के लिए शून्य दबाएँ।"
smsOtherOptionHint: "विकल्प मेल न खाएँ तो समस्या लिखकर भेजें।"
ivrOtherOptionHint: "यदि इनमें से कोई विकल्प मेल नहीं खाता, तो नौ दबाएँ और अपनी समस्या बोलें।"
ivrAskFreeform: "ठीक है। बीप के बाद अपनी समस्या अपने शब्दों में बताएँ।"
smsAskFreeform: "ठीक है। अपनी फसल की समस्या लिखकर भेजें।"
clarifyPrefix: "थोड़ा और समझने के लिए —"
smsClauseTemplate: "यदि {label} है, तो {n}"
digitWords: ["एक", "दो", "तीन"]
followupOptions: ["और फसल की समस्या या कृषि प्रश्न", "मंडी भाव", "अभी के लिए बस, धन्यवाद"]
askNextProblem: "अपनी अगली फसल की समस्या बताएँ। बीप के बाद बोलें।"
smsEmptyBody: "किसानवाणी: फसल का नाम और समस्या लिखकर भेजें। उदाहरण: KAPAS PILA PATTA"
smsAskWeather: "मौसम जानने के लिए अपने जिले या शहर का नाम लिखकर भेजें (भारत का कोई भी स्थान)।"
ivrAskWeather: "मौसम सलाह — बीप के बाद अपने जिले या शहर का नाम बोलें। भारत का कोई भी स्थान चलता है।"
smsMandiAskDistrict: "मंडी भाव — पहले अपने जिले का नाम लिखकर भेजें (भारत का कोई भी जिला)।"
ivrMandiAskDistrict: "मंडी भाव — पहले अपने जिले का नाम बताएँ। बीप के बाद जिला बोलें।"
```

Also add `thanksDone` and `askCropProblem` (Hindi equivalents used in twilio.ts):
- thanksDone: `किसानवाणी: धन्यवाद। कभी भी 1800-180-1551 पर कॉल करें।`
- askCropProblem: `अपनी फसल की समस्या या कृषि से जुड़ा प्रश्न लिखकर भेजें।`

English examples from plan:

```
smsFollowupMenu: "If you have another crop problem, reply 1. For mandi prices, reply 2 or type mandi. For weather, type weather and your place. If that is all for now, reply 3."
ivrFollowupMenu: "If you have another crop problem or farming question, press one. For mandi prices, press two. If that is all for now, press three. Thank you."
offTopicRefusal: "This helpline is only for farming and crops. Please ask about your crop, soil, or fertilizer."
clarifyPrefix: "To understand a bit more —"
smsClauseTemplate: "If {label}, reply {n}"
```

Prefer storing on `AdvisoryCopy`:

```ts
smsClauseTemplate: string;
ivrClauseTemplates: [string, string, string]; // with {label}; digit words baked in OR use digitWords
clauseJoin: string; // "। " or ". "
```

`formatClarifySmsLocalized` / `formatClarifyIvrLocalized` as specified in plan.

Include all 12 languages for every key (no lazy empty objects).

- [ ] **Step 2: Typecheck** — Run: `npx tsc --noEmit` — Expected: no errors from `lib/advisory-i18n.ts`

- [ ] **Step 3: Do not commit** (unless user asks)

# Multilingual Voice/SMS Advisory — Design Spec

**Date:** 2026-07-22  
**Status:** Approved — implementation plan ready  
**Approach:** Prompt-driven language + translated string catalogs (Approach 1)  
**Scope choice:** Full channel UX + Auto for multi-turn SMS/IVR (option C)

## Problem

The demo language picker exposes 12 languages + Auto, but `lib/advisory-flow.ts` hardcodes Hindi Devanagari in the Gemini system instruction and in server menus (`SMS_FOLLOWUP_MENU`, clarify wrappers, off-topic refusal, etc.). Selecting Tamil/Marathi/etc. only changes UI chrome; Gemini still answers in Hindi. Live Twilio SMS always logs/uses `hi`.

## Goals

1. When the farmer (or demo) selects a fixed language, clarify questions, option labels, advice, follow-up menus, and canned strings are in that language.
2. When language is **Auto**, detect language from the farmer’s latest text (or spoken transcript), reply in that language, and **persist** the detected code on the session so later menus stay consistent.
3. Keep server-owned `1` / `2` / `3` (and IVR digit words) routing reliable — Gemini must not embed keypad instructions in JSON fields.
4. Preserve SMS length budgets and existing clarify → advise → follow-up state machine.

## Non-goals (this change)

- Translating the entire command-center / ops UI.
- Changing live Twilio SMS to present a language-picker SMS menu (session already has `lang`; default remains `hi` unless set to `auto` or a regional code).
- Reworking one-shot `/api/voice` audio Auto (already multilingual) beyond ensuring demo multi-turn Auto uses the advisory path where appropriate.
- Expanding `FALLBACK_ADVISORY` beyond existing `hi|en|mr|te` (non-covered langs fall back to Hindi canned text when Gemini is unavailable).

## Languages in scope

Same set as `LANGS_FULL` in `lib/i18n-full.ts`:

`hi`, `en`, `mr`, `te`, `ta`, `kn`, `ml`, `bn`, `gu`, `pa`, `or`, `as`, plus session value `"auto"`.

Use existing `LANG_NAME_FOR_PROMPT` for Gemini language/script hints.

## Architecture

```
Demo picker / Twilio session.lang
        │
        ▼
POST /api/advisory  or  textAdvisory()  (lang: code | "auto")
        │
        ▼
runAdvisoryTurn({ lang, channel, ... })
        │
        ├─ buildSystemInstruction(..., lang)     ← language rules
        ├─ Gemini JSON (question/options/advice [+ detectedLangCode if auto])
        ├─ formatClarifySms/Ivr(lang)            ← catalog wrappers
        └─ followupPrompt(channel, lang)         ← catalog menus
        │
        ▼
Persist session.lang = resolvedLang (detected if was auto)
```

## Detailed design

### 1. System prompt (`buildSystemInstruction`)

Signature becomes:

```ts
buildSystemInstruction(channel, clarifyCount, forceAdvise, lang: string)
```

**Fixed language (`lang` ∈ 12 codes):**

- Replace hardcoded “MUST be Hindi in Devanagari” with:
  - Reply **only** in `LANG_NAME_FOR_PROMPT[lang]` (native script for Indic; simple Indian English for `en`).
  - No code-mixing into English (except unavoidable chemical names / doses where industry standard uses Latin).
- Keep greeting ban, farming-only scope, keypad rules (no digits in JSON fields), channel rules — but phrase channel rules as “target language” not “Hindi”.
- Examples in the prompt: keep one Hindi GOOD example **plus** a one-line note that output language must match the selected language (do not require full example packs for all 12 in the prompt).

**Auto (`lang === "auto"`):**

- Detect language from the farmer’s latest message (and history if helpful).
- Reply in that same language/script.
- JSON gains optional field: `"detectedLangCode": "ta" | "hi" | ...` using the 12 codes when it maps cleanly; if dialect (e.g. Bhojpuri), map to closest scheduled language for menus (`hi`) but keep `question`/`options`/`advice` in the farmer’s language.
- Server: if `detectedLangCode` is a known catalog key, set `resolvedLang` for formatters and session; else use `hi` for catalog wrappers only.

### 2. Gemini turn schema

Extend parseable turn:

```ts
{ phase, question?, options?, advice?, detectedLangCode? }
```

`detectedLangCode` ignored when `lang !== "auto"`.

### 3. Localized string catalog

New module (suggested): `lib/advisory-i18n.ts`

Keys per language (minimum):

| Key | Purpose |
|-----|---------|
| `smsFollowupMenu` | Post-advice 1/2/3 menu |
| `ivrFollowupMenu` | Spoken follow-up |
| `offTopicRefusal` | Scope refusal |
| `ivrRepeatHint` | Press 0 to repeat |
| `smsOtherOptionHint` | Options don’t match — write freely |
| `ivrOtherOptionHint` | Press 9 + speak |
| `smsAskFreeform` / `ivrAskFreeform` | After “none of these” |
| `clarifyPrefix` | “To understand a bit more —” |
| `clarifySmsClause` | Template: if {label}, then {n} |
| `clarifyIvrClause` | Template: if {label}, then press {digitWord} |
| `digitWords` | `["one","two","three"]` equivalents for IVR |
| `followupOptions` | Three labels for `resolveOptionChoice` matching (or keep English regex + localized labels carefully) |
| `askNextProblem` | Continue call |
| `smsEmptyBody` / thanks / ask crop problem (Twilio canned) | As needed for parity |

**Fallback:** missing key → Hindi string (existing copy).

**Follow-up option matching:** Today Twilio/advisory route match with English/Hindi regex on choice labels. After localization, prefer **index-based** handling: digit `1` → `options[0]`, etc. (already true via `resolveOptionChoice`). Branch on digit / option index rather than `/mandi|bhav/` on localized label text where possible; keep intent keywords (`मंडी`, `mandi`, weather words) as a secondary free-text path.

### 4. Formatters

Update:

- `formatClarifySms(question, options, lang)`
- `formatClarifyOptionsHi` → rename to `formatClarifyOptions(lang)` (keep deprecated alias if needed)
- `followupPrompt(channel, lang)`
- `composeSmsAdvisoryReply` / `splitSmsAdvisoryParts` take `lang`
- Off-topic early return uses catalog `offTopicRefusal`

Digits in SMS remain Arabic `1|2|3` for all languages (universal on feature phones).

### 5. Session / API wiring

- `runAdvisoryTurn` already accepts `lang` — pass into `buildSystemInstruction` and formatters; return optional `detectedLang` on result if useful.
- `app/api/advisory/route.ts`: pass `lang` through; on Auto + detection, return `lang` in JSON so DemoClient can update session state.
- `lib/twilio.ts` `textAdvisory`: on Auto resolution, `saveAdvisorySession({ ..., lang: resolved })`.
- DemoClient: when picker is Auto and mode is SMS (or multi-turn call not using `/api/voice`), send `lang: "auto"`; after first reply with `detectedLang`, optionally lock UI or keep Auto while session stores resolved code server-side.

**Voice Auto (mic):** Keep existing `POST /api/voice` one-shot path for call + Auto as today. Multi-turn SMS Auto always uses `/api/advisory`. For call + Auto multi-turn clarify loops, prefer advisory with auto-detect from transcript if the demo already STTs into advisory; do not break the current one-shot voice demo.

### 6. Mandi / weather canned strings

In scope for “full UX”: at least weather ask + mandi ask entry strings used on SMS/IVR should use the catalog or `lang === "en"` English variants already present for weather. Deep mandi-flow Hindi templates may remain Hindi in v1 **only if** timeboxed — prefer translating the entry asks (`SMS_MANDI_ASK_*`, `SMS_ASK_WEATHER_DISTRICT`) in the same catalog pass so Auto/Tamil users don’t get a Hindi interrupt mid-flow. Price body from APIs can stay as currently formatted.

### 7. Fallbacks without API key

Continue using `FALLBACK_ADVISORY[fallbackLang(lang)]` where `fallbackLang` maps unknown → `hi`, and known `hi|en|mr|te` to existing canned text. Clarify fallback options stay Hindi only when lang is hi/auto-without-detection; for fixed non-fallback langs, either skip clarify and advise with closest fallback or keep Hindi clarify (document as known limitation). Prefer: if no API key and lang not in `hi|en|mr|te`, use Hindi fallback advise immediately (no fake clarify).

## Files to change

| File | Change |
|------|--------|
| `lib/advisory-i18n.ts` | **New** — catalogs + `tAdvisory(lang, key)` |
| `lib/advisory-flow.ts` | Lang-aware prompt, formatters, follow-up, off-topic |
| `lib/i18n-full.ts` | Reuse `LANG_NAME_FOR_PROMPT` (no duplicate names) |
| `app/api/advisory/route.ts` | Pass lang; return detected lang; localize follow-ups |
| `lib/twilio.ts` | Persist resolved lang; localize replies |
| `app/api/telephony/sms/route.ts` | Localized empty-body hint if session/lang known |
| `components/DemoClient.tsx` | Send `auto`; handle detected lang on multi-turn |
| `lib/helpline-intent.ts` / `lib/mandi-flow.ts` | Entry strings via catalog or lang param (as scoped above) |

## Testing / acceptance

1. Demo: pick **Tamil** → SMS clarify options and advice in Tamil; follow-up menu in Tamil; `1/2/3` still work.
2. Demo: pick **English** → English advise + English menus.
3. Demo: pick **Auto**, SMS “brown spots on paddy” → English (or detected) reply; subsequent follow-up in same language.
4. Demo: pick **Auto**, Hindi cotton query → Hindi end-to-end.
5. Keypad/SMS digit `2` after advise still opens mandi flow.
6. Off-topic query refuses in selected language.
7. No API key: does not crash; returns fallback for supported langs.
8. Existing Hindi path still works (regression).

## Risks

- Catalog quality for 12 languages — use careful translations; Hindi is source of truth.
- Auto mis-detect → wrong menu language; mitigation: persist only when code ∈ catalog; allow free-text intents regardless of menu language.
- Follow-up regex on localized labels — prefer index-based branching.

## Open points (resolved for v1)

- Approach: **1** (catalog + prompt).
- Scope: **C** (full UX + Auto detect on multi-turn).
- Live SMS default language: remains **`hi`** unless session sets otherwise.
- Mandi/weather entry asks: include in catalog for v1; deep mandi templates best-effort same PR if small.

## Spec self-review

- [x] No TBD placeholders for core behavior
- [x] No contradiction with “server owns numbering”
- [x] Scope excludes full ops UI and new SMS language-picker menu
- [x] Auto persistence and catalog fallback to Hindi are explicit

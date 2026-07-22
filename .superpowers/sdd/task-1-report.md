# Task 1 Report: Advisory i18n catalog module

## Status

**DONE**

## Summary

Created `lib/advisory-i18n.ts` as the foundation catalog for multilingual IVR/SMS advisory menus. Hindi strings match the existing source of truth in `lib/advisory-flow.ts` / Twilio / weather / mandi entry asks. All 12 scheduled languages have complete copy for every `AdvisoryCopy` key. Formatters and `resolveCatalogLang` are exported for later wiring (Task 2+). No commit was made.

## Files changed

| File | Action |
|------|--------|
| `lib/advisory-i18n.ts` | **Created** |
| `lib/advisory-flow.ts` | Not modified (per task scope) |

## Exports implemented

- `AdvisoryLangCode` — union of 12 codes
- `ADVISORY_LANG_CODES` — from `LANGS_FULL.map(l => l.code)`
- `resolveCatalogLang(lang)` — valid code pass-through; `auto` / unknown / null → `hi`
- `AdvisoryCopy` — full shape including `smsClauseTemplate`, `ivrClauseTemplates`, `clauseJoin`
- `getAdvisoryCopy(lang)` — resolves lang then returns catalog entry (Hindi fallback)
- `formatClarifySmsLocalized(question, options, lang)` — plan-specified SMS clarify builder (300-char slice)
- `formatClarifyIvrLocalized(question, options, lang)` — IVR clarify with prefix, clause templates, other-option + repeat hints

## Catalog coverage

Languages: `hi`, `en`, `mr`, `te`, `ta`, `kn`, `ml`, `bn`, `gu`, `pa`, `or`, `as` (no empty / lazy objects).

Keys per language (22 fields):

- Menus: `smsFollowupMenu`, `ivrFollowupMenu`, `followupOptions`
- Refusal / hints: `offTopicRefusal`, `ivrRepeatHint`, `smsOtherOptionHint`, `ivrOtherOptionHint`
- Freeform / clarify: `smsAskFreeform`, `ivrAskFreeform`, `clarifyPrefix`, `smsClauseTemplate`, `ivrClauseTemplates`, `digitWords`, `clauseJoin`
- Weather / mandi entry: `smsAskWeather`, `ivrAskWeather`, `smsMandiAskDistrict`, `ivrMandiAskDistrict`
- Session canned: `askNextProblem`, `smsEmptyBody`, `thanksDone`, `askCropProblem`

## Hindi regression checks (verbatim)

Verified against brief / current code:

- `ivrFollowupMenu` / `smsFollowupMenu` — match `advisory-flow.ts`
- `offTopicRefusal`, repeat / other / freeform strings — match exports
- Weather / mandi district asks — match `helpline-intent.ts` / `mandi-flow.ts`
- `askNextProblem` — match `IVR_ASK_NEXT_PROBLEM`
- `smsEmptyBody` — match telephony SMS empty-body hint
- `thanksDone` / `askCropProblem` — match Twilio canned strings
- `digitWords` / IVR clause templates — match `formatClarifyOptionsHi` wording
- `smsClauseTemplate` — `यदि {label} है, तो {n}`

English examples from the plan are used for the corresponding English keys.

## Verification

```text
npx tsc --noEmit
exit_code: 0
```

No errors attributed to `lib/advisory-i18n.ts`. Project typecheck passed.

## Self-review notes

1. **Imports:** Only `LANGS_FULL` from `@/lib/i18n-full` (codes). Did not duplicate `LANG_NAME_FOR_PROMPT`.
2. **Scope:** Did not touch `advisory-flow.ts` or call sites.
3. **SMS formatter:** Follows plan snippet (English hardcodes `If {label}, reply {n}`; Indic uses `smsClauseTemplate`). Plan joins with `clauseJoin` then a literal `.` before the other-option hint — retained as specified (minor mixed punctuation for Indic scripts).
4. **IVR formatter:** Uses `ivrClauseTemplates` with `{label}`; sentence terminator derived from `clauseJoin` so English uses `.` not `।`.
5. **Regional translations:** Non-Hindi/English strings are careful working translations in native scripts, aligned with tone of `T_FULL` / sample queries. Not professional localization QA — acceptable for v1 catalog foundation; may need native-speaker polish later.
6. **Punctuation convention:** Indic copy often uses Devanagari danda `।` as clause terminator (including some South Indian strings) for IVR TTS consistency with Hindi source patterns.

## Commits

none (per global constraint)

## Concerns

- Regional (non-hi/en) string quality is best-effort agent translation, not certified localization.
- `formatClarifySmsLocalized` keeps the plan’s trailing `.` after `clauseJoin`, which can look slightly odd after Indic `।`.
- Runtime path-alias smoke import via bare `tsx` fails without Next/tsconfig path resolution; `tsc` is the intended gate and passes.

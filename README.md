# KisanVaani — किसानवाणी 
 
KisanVaani is a farm-advisory platform for Indian farmers who do not own smartphones. It delivers AI-assisted advice over **voice calls** and **SMS** in 12+ Indian languages, diagnoses crop disease from photos, recommends crops from satellite and Soil Health Card data, issues dry-spell and heavy-rain zone alerts, reads out **live pan-India mandi prices**, gives **live weather advisories**, and escalates uncertain or severe cases to human experts at Rythu Seva Kendras (RSKs) and Krishi Vigyan Kendras (KVKs).

## Problem

India has more than 146 million farm holdings; 86% are smallholders. Roughly 45% of rural users carry feature phones — no apps, no data plans, oral-first. Existing agri-apps assume a smartphone the farmer does not have, while an estimated 15–25% of yield is lost to pests, disease, and mistimed irrigation. KisanVaani works on the phones farmers already own, and aggregates every interaction into district-level intelligence for agriculture officers.

---

## Tech stack

| Layer | Technology |
|---|---|
| App framework | [Next.js](https://nextjs.org/) 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| AI | Google Gemini via [`@google/genai`](https://www.npmjs.com/package/@google/genai) — primary `gemini-3.5-flash`, fallback `gemini-3.1-flash-lite` |
| Database | Postgres ([Neon](https://neon.tech) serverless driver) — tickets, broadcasts, query log |
| Telephony | [Twilio](https://www.twilio.com/) Voice + SMS + WhatsApp webhooks (TwiML); production path: Indian toll-free / Exotel + DLT SMS |
| Hosting | Vercel-ready Node server (`npm run build` / `npm start`) |
| Demo UI | Browser Speech Recognition + Speech Synthesis (stand-in for Bhashini / Cloud ASR-TTS) |

### Key packages

- `next`, `react`, `react-dom` — UI and API routes  
- `@google/genai` — Gemini (advisory, diagnosis, voice, place resolution)  
- `@neondatabase/serverless` — Postgres  
- `lucide-react` — icons  
- `tailwindcss` — styling  

---

## API keys and environment

Copy `.env.example` → `.env` / `.env.local`. Every key is optional for boot; missing keys degrade to cached/fallback answers so the farmer still gets a reply.

| Variable | Required for | Used by |
|---|---|---|
| `GEMINI_API_KEY` | Live AI advisories, diagnosis, language detect, **smart place resolution** for weather | `/api/advisory`, `/api/diagnose`, `/api/voice`, `lib/place-resolve.ts`, telephony |
| `GEMINI_MODEL` / `GEMINI_MODEL_FALLBACK` | Optional model overrides | `lib/genai.ts` |
| `DATABASE_URL` | Persistent tickets / broadcasts / query log / voice sessions | `lib/db.ts`, `lib/advisory-session.ts` |
| `AGORA_APP_ID` | Browser real-time voice | `/api/agora/*` |
| `AGORA_APP_CERTIFICATE` | RTC token minting — **server only** | `lib/agora/token.ts` |
| `AGORA_CUSTOMER_ID` / `AGORA_CUSTOMER_SECRET` | Starting/stopping the voice agent — **server only** | `lib/agora/agent.ts` |
| `NEXT_PUBLIC_AGORA_APP_ID` | Optional browser-safe App ID mirror | client |
| `SARVAM_API_KEY` | Indian-language ASR + TTS for the voice agent — **server only** | `lib/agora/agent.ts` |
| `VOBIZ_AUTH_ID` / `VOBIZ_AUTH_TOKEN` | Phone line + webhook HMAC validation — **server only** | `/api/telephony/vobiz` |
| `VOBIZ_FROM_NUMBER` | Outbound call identity | `lib/telephony/vobiz.ts` |
| `TELEPHONY_DEFAULT_LANG` | Default IVR language for an inbound number | `lib/telephony/ivr.ts` |
| `TELEPHONY_TTS_SECRET` | Signs IVR audio URLs (falls back to the Vobiz/Twilio token) | `/api/telephony/tts` |
| `TWILIO_ACCOUNT_SID` | Fallback voice rail + SMS/WhatsApp signature validation | `/api/telephony/*` |
| `TWILIO_AUTH_TOKEN` | HMAC webhook validation | `lib/twilio.ts` |
| `TWILIO_FROM_NUMBER` | Outbound identity | Twilio config scripts |
| `DATA_GOV_IN_API_KEY` | Live pan-India mandi prices (preferred) | `/api/mandi` → `lib/mandi-data-gov.ts` |
| `DATA_GOV_IN_MANDI_RESOURCE_ID` | Mandi resource UUID (default below) | data.gov.in Current Daily Prices |
| `OPENWEATHERMAP_API_KEY` | Farmer weather telling (IVR 3 / SMS) | `/api/weather` → `lib/openweather.ts` |

**Default mandi resource:** `35985678-0d79-46b4-9ed6-6f13308a1d24`  
([data.gov.in — Current Daily Price of Various Commodities from Various Markets](https://data.gov.in))

**OpenWeather endpoint:** `https://api.openweathermap.org`  
(current weather + 5-day / 3-hour forecast + geocoding)

Full setup and verification: [docs/SETUP.md](docs/SETUP.md) · Telephony wiring: [docs/TELEPHONY.md](docs/TELEPHONY.md)

---

## Data sources

| Source | What we use | Auth | Where in code |
|---|---|---|---|
| **data.gov.in** (Agmarknet republication) | Mandi modal / min / max by `State`, `District`, `Commodity`, `Arrival_Date` | API key | `lib/mandi-data-gov.ts` |
| **Agmarknet 2.0** | Mandi fallback if data.gov.in fails | None | `app/api/mandi/route.ts` |
| **OpenWeatherMap** | Current + 5-day weather for farmer advisories | API key | `lib/openweather.ts` |
| **Open-Meteo** | 16-day rain, ET₀, soil moisture for recommend / zone alerts | None | `lib/weather.ts`, `lib/soil-profile.ts` |
| **ISRIC SoilGrids v2** | 250 m pH, SOC, texture, WRB | None | `lib/soil-profile.ts` |
| **Soil Health Card** (soilhealth4.dac.gov.in) | District N/P/K/OC notes | None (GraphQL) | `lib/soil-profile.ts` |
| **NASA POWER** | Agroclimate (supporting) | None | research / soil pipeline |
| **ICAR / SAU / FAO** | Embedded Package of Practices crop table | Bundled | `lib/agronomy.ts` |
| **IMD thresholds** | Dry-spell / heavy-rain / heatwave definitions | Constants | `lib/weather.ts` |

### Mandi filters (data.gov.in)

| Filter | How it is set |
|---|---|
| `filters[State]` | Resolved from district (or asked only if name is ambiguous) |
| `filters[District]` | Farmer speech/SMS — any Indian district |
| `filters[Commodity]` | Farmer speech/SMS crop name (Hindi/English normalized) |
| `filters[Arrival_Date]` | **Automatic** — today (IST `DD-MM-YYYY`), then look back up to **7 days** until rows exist |

The farmer is never asked for a date.

---

## Architecture

```
Farmer (feature phone / smartphone / browser)
  │
  ├─ Phone call ──► Vobiz PSTN ────► /api/telephony/vobiz  (VobizXML Gather)
  │                 Twilio (opt.) ─► /api/telephony/voice  (TwiML Gather)
  ├─ SMS ─────────► Twilio SMS ────► /api/telephony/sms    (TwiML Message)
  ├─ WhatsApp ────► Twilio WA ─────► /api/telephony/whatsapp
  ├─ Live voice ──► Agora RTC ─────► Conversational AI Engine
  │                                    └─► /api/agora/llm  (OpenAI-compatible SSE)
  └─ Web demo ────► /demo ─────────► /api/advisory | /api/mandi | /api/weather | /api/diagnose
                              │
                              ▼
                    ┌─────────────────────┐
                    │  lib/advisory-      │
                    │  engine.ts          │
                    │  runAdvisoryStep()  │
                    │  — one pipeline for │
                    │  every channel      │
                    └─────────┬───────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
   Gemini (advisory,     data.gov.in /        OpenWeatherMap
   clarify, diagnose,    Agmarknet mandi      (+ Gemini place
   place resolve)                             resolve → nearby)
          │                   │                   │
          └───────────────────┴───────────────────┘
                              │
                              ▼
                    Postgres (Neon) — tickets,
                    broadcasts, query log,
                    voice sessions
                              │
                              ▼
                    /command — DAO ops console
```

Every live call path has a **cached / Hindi fallback** so the number always answers if Gemini or an external API fails.

**Vobiz and Agora never contain agricultural logic.** Vobiz carries the phone leg; Agora carries the browser leg and handles speech recognition, turn-taking and barge-in. Both hand the farmer's words to `runAdvisoryStep()` in [lib/advisory-engine.ts](lib/advisory-engine.ts) — the same function `/api/advisory` calls — so the phone, the browser and SMS cannot drift apart.

---

## Voice setup

### Agora (browser voice on `/demo`)

1. Create a project at [console.agora.io](https://console.agora.io) and enable **Conversational AI** on it.
2. Copy the **App ID** and **App Certificate** (Project Management) into `AGORA_APP_ID` and `AGORA_APP_CERTIFICATE`.
3. Console → **RESTful API** → *Add a secret*. Copy the customer ID and secret into `AGORA_CUSTOMER_ID` / `AGORA_CUSTOMER_SECRET`.
4. Get a [Sarvam AI](https://dashboard.sarvam.ai) key for `SARVAM_API_KEY` — it supplies the Indian-language ASR and TTS the agent uses.
5. Open `/demo` → **Live voice** → *Start voice session*, allow the microphone, and speak.

Token generation runs in [`/api/agora/token`](app/api/agora/token/route.ts) and inside [`/api/agora/session`](app/api/agora/session/route.ts); tokens default to a one-hour lifetime and are minted per session. **The App Certificate and the customer secret never reach the browser** — the client receives only `{ appId, channel, uid, token }`.

The agent is configured to call [`/api/agora/llm`](app/api/agora/llm/route.ts), an OpenAI-compatible chat-completions endpoint that streams SSE. That endpoint runs the existing advisory pipeline; it does **not** contain a second Gemini prompt. It is protected by a bearer token derived from the App Certificate (override with `AGORA_LLM_SECRET`).

### Vobiz (phone line)

1. Create an account at [vobiz.ai](https://www.vobiz.ai) and open the Developer Console for your **Auth ID** and **Auth Token**.
2. Rent a DID number (Phone Numbers).
3. Create an application pointing at this deployment:

```bash
curl -X POST "https://api.vobiz.ai/api/v1/Account/$VOBIZ_AUTH_ID/Application/" -H "X-Auth-ID: $VOBIZ_AUTH_ID" -H "X-Auth-Token: $VOBIZ_AUTH_TOKEN" -H "Content-Type: application/json" -d '{"app_name":"kisanvaani","answer_url":"https://<your-deployment>/api/telephony/vobiz","answer_method":"POST"}'
```

4. Attach the number to the returned `app_id`.
5. Set `VOBIZ_AUTH_ID` / `VOBIZ_AUTH_TOKEN` in the deployment environment and call the number.

The IVR keypad is unchanged: **1** crop advisory · **2** mandi bhav · **3** weather · **9** "none of these" during a clarify menu · **0** repeat.

**Indian telephony compliance.** An Indian inbound number requires KYC with the operator. Outbound SMS from an Indian sender needs a TRAI **DLT**-registered entity and templates; KisanVaani's SMS rail still runs on Twilio, so DLT applies when that is moved to an Indian gateway. Outbound calls to farmers must respect TRAI's DND/UCC rules.

#### Known provider limitations

- **Vobiz `<Speak>` has no Indian-language voice** — the documented set is 16 Western locales (Danish through Swedish). KisanVaani therefore renders its own prompt audio with Gemini TTS at [`/api/telephony/tts`](app/api/telephony/tts/route.ts) and plays it with `<Play>`. Without `GEMINI_API_KEY` the IVR falls back to `<Speak language="en-US">`, which will mispronounce Devanagari and other Indic scripts — **set `GEMINI_API_KEY` for a usable phone line.**
- **Vobiz `<Gather>` speech recognition** is sent `language="hi-IN"` (or the caller's language). Vobiz does not publish its ASR language list; DTMF is always available as the fallback path, and the menu is fully navigable by keypad alone.
- **`<Stream>` (bidirectional WebSocket audio) is not used.** It needs a persistent WSS server, which Vercel's serverless runtime cannot host. The phone rail is therefore turn-based (Gather → webhook → reply), while the browser rail gets true continuous conversation through Agora. Moving the phone leg to continuous audio would require a long-running host outside Vercel.
- **Sarvam has no Assamese voice.** Assamese callers are recognised and spoken in Bengali (nearest supported script) while Gemini still writes the advisory in Assamese. The other 11 languages are natively supported.
- **Voice sessions need `DATABASE_URL` to be reliable.** Without it, sessions live in the process and a call can lose context if Vercel routes the next webhook to a different instance.

---

## What the voice agent can and cannot do

**It can:** diagnose crop problems from a spoken description (IPM-first, with exact dosages); look up live mandi prices for any Indian district via data.gov.in; give a district weather advisory via OpenWeatherMap; open a real escalation ticket to a KVK/RSK; and hold all of that in one continuous conversation across 12 languages.

**It cannot:** see a photo during a voice call (photo diagnosis is a separate `/demo` flow and WhatsApp), quote a price for a district or commodity the government feed does not carry, promise a specific officer or a callback time beyond the 48-hour SLA, or answer anything outside farming — off-topic questions are declined and redirected by design ([`isOffTopicQuery`](lib/advisory-flow.ts)).

**What it has access to:** the current conversation's history, the farmer's selected language, live mandi and weather feeds, and the ticket store. It has no farmer profile, no land records, and no memory of previous calls.

**When it asks a clarifying question:** when crop, main symptom or severity is too vague for safe advice — at most twice per problem ([`MAX_CLARIFY_TURNS`](lib/advisory-flow.ts)), after which it advises with the most likely cause and says so. For mandi it asks for district, then state only if the district name is ambiguous, then the crop.

**When it requires confirmation:** before opening an escalation ticket it states the ticket number and the kendra back to the farmer, so a mistaken escalation is visible immediately.

**When it escalates to a human:** whenever the farmer asks for one in any supported language ([`isEscalationIntent`](lib/helpline-intent.ts)). This creates a real `kv_tickets` row carrying the last few things the farmer said, so the officer opens it with context rather than a bare "farmer called". Low-confidence photo diagnoses escalate the same way.

**When it is uncertain:** it names the most common cause for that crop, says plainly that it is the likely cause rather than a certainty, and offers the human path. It never invents a mandi price — if the feed has no row it says the price is unavailable.

**When an external API fails:** Gemini failure falls back to reviewed cached advisories per language; mandi failure returns "price unavailable" rather than an estimate; weather failure returns a recoverable message; TTS failure degrades to the provider's own voice; a failed Agora agent start leaves `/demo` on the IVR simulator. **A farmer never hears a provider error string** — every rail speaks a plain recovery line and keeps the session alive.

---

## How the flows work

### 1. Crop advisory (IVR press **1** / free SMS problem)

1. Farmer describes a crop problem (speech or text).  
2. `runAdvisoryTurn` (Gemini) may **clarify** with numbered options (max 2 rounds), then **advise**.  
3. System appends a follow-up menu: another problem / mandi / done.  
4. Off-topic questions are refused (farming-only scope).  
5. Session state for SMS is kept in memory (`lib/advisory-session.ts`) keyed by phone.

### 2. Mandi bhav — pan-India (IVR press **2** / SMS “मंडी” / “mandi”)

```
Press 2 or text "मंडी भाव"
        │
        ▼
Ask district (free speech/text — any India district)
        │
        ▼
If name is ambiguous across states → ask state
        │
        ▼
Ask crop / commodity (free speech/text)
        │
        ▼
GET /api/mandi?crop=&district=&state=
        │
        ├─ data.gov.in resource 35985678-… (Arrival_Date auto lookback)
        └─ else Agmarknet 2.0 → else "unavailable" (no fake Sehore price)
        │
        ▼
Hindi price line + follow-up menu
```

Shared state machine: `lib/mandi-handler.ts` + `lib/mandi-flow.ts` + `lib/mandi-geo.ts`.

### 3. Weather (IVR press **3** / SMS “weather in …” / “मौसम”)

```
Press 3 or text "Weather in Noida Nalgadha region"
        │
        ▼
Intent detect (lib/helpline-intent.ts) — before Gemini clarify
        │
        ▼
Extract / ask place
        │
        ▼
fetchOpenWeatherSmart (lib/openweather.ts)
        │
        ├─ Registry coords (if known district)
        ├─ OpenWeather geocode
        └─ Gemini place-resolve (lib/place-resolve.ts)
              → primary city/district + nearby stations
              → try until API succeeds
        │
        ▼
Hindi advisory (temp, humidity, 24h / 5-day rain, irrigation tip)
  If nearby used: "X के नज़दीकी स्थान Y का मौसम…"
```

### 4. Photo diagnosis (WhatsApp / `/demo` photo)

1. Image → `/api/diagnose` → Gemini multimodal JSON (disease, confidence, organic/chemical treatment).  
2. Low confidence / high severity → escalation ticket → `/command`.

### 5. Crop recommendation (`/recommend`)

1. `/api/soil-profile` merges SoilGrids + SHC + Open-Meteo.  
2. `/api/recommend` ranks crops with Gemini grounded on measured soil/weather + ICAR table.  
3. Mandi context may be attached from `/api/mandi`.

### 6. Ops console (`/command`)

- Weather zone alerts (Open-Meteo + IMD thresholds)  
- Outbreak clusters, escalations, broadcasts, farmer registry  
- Live query feed from `kv_queries`

---

## Modules (product routes)

| Module | Description | Route |
|---|---|---|
| Voice IVR & SMS advisory | Multi-turn clarify → advise; free-text mandi & weather intents on SMS | `/demo` |
| Spoken-language auto-detect | Gemini from raw audio | `/demo` (Auto) |
| Crop recommendation | SoilGrids + SHC + weather + ICAR | `/recommend` |
| Zone alerts | Dry spell / heavy rain / heatwave | `/command` |
| WhatsApp photo / voice | Diagnosis + voice-note style reply | `/whatsapp` |
| RSK/KVK escalation | Tickets with 48h SLA | `/command` |

---

## Live telephony and persistence

A Twilio line can be wired to the deploy: Voice → `/api/telephony/voice`, SMS → `/api/telephony/sms`, WhatsApp → `/api/telephony/whatsapp`. Webhooks validate Twilio HMAC-SHA1 when `TWILIO_AUTH_TOKEN` is set.

Escalation tickets, broadcasts, and the query log persist to Postgres (`kv_tickets`, `kv_broadcasts`, `kv_queries`). Without `DATABASE_URL`, storage falls back to per-instance memory.

---

## Run locally

```bash
npm install
cp .env.example .env.local   # set GEMINI_API_KEY at minimum; add mandi + weather keys for live demos
npm run dev
```

Open [http://localhost:3000/demo](http://localhost:3000/demo).

Suggested local keys for a full demo:

```bash
GEMINI_API_KEY=...
DATA_GOV_IN_API_KEY=...
DATA_GOV_IN_MANDI_RESOURCE_ID=35985678-0d79-46b4-9ed6-6f13308a1d24
OPENWEATHERMAP_API_KEY=...
DATABASE_URL=...            # optional
TWILIO_*                    # optional for real phone
```

---

## Repository layout

```
app/
  api/advisory|mandi|weather|diagnose|voice|soil-profile|recommend
  api/agora/token|session|llm|transcript      # browser real-time voice
  api/telephony/vobiz|voice|sms|whatsapp|tts  # phone rails
  demo|recommend|whatsapp|command|   # product surfaces
components/
  demo/AgoraVoicePanel.tsx  # live voice UI inside /demo
lib/
  advisory-engine.ts    # runAdvisoryStep() — one pipeline for every channel
  advisory-flow.ts      # Gemini multi-turn prompts + SMS compose
  advisory-session.ts   # advisory + durable voice sessions (kv_voice_sessions)
  helpline-intent.ts    # SMS/voice intent: mandi vs weather vs escalation
  agora/
    config.ts           # env + Sarvam locale mapping (server-only secrets)
    token.ts            # RTC token minting
    agent.ts            # Conversational AI Engine join/leave
    client.ts           # browser RTC helper (dynamic SDK import)
  telephony/
    provider.ts         # vendor-neutral VoiceTurn / event contract
    vobiz.ts twilio.ts  # VobizXML / TwiML renderers + signature validation
    ivr.ts              # shared keypad + advisory state machine
    tts.ts              # Gemini TTS → WAV for Indian-language <Play>
  mandi-*.ts            # pan-India mandi menus, geo, data.gov.in, handler
  openweather.ts        # OpenWeatherMap client + smart fetch
  place-resolve.ts      # Gemini → place candidates + nearby
  weather.ts            # Open-Meteo zone alerts (IMD thresholds)
  soil-profile.ts       # SoilGrids + SHC + Open-Meteo merge
  twilio.ts             # signature + SMS textAdvisory
docs/SETUP.md TELEPHONY.md
research/*.json         # verified endpoint research
```

---

## Pilot plan

1. Weeks 1–4: toll-free number and SMS shortcode in one block (~2,000 farmers); onboarding through gram panchayats and the local KVK; missed-call registration.  
2. Months 2–4: district scale; KVK/RSK officers review low-confidence diagnoses; weather-zone alerts live for the District Agriculture Officer.  
3. Estimated operating cost: under ₹12 per farmer per season.

---

Team Vishwakarma Devs — Build with AI: Code for Communities (Google Cloud × Hack2Skill), Track 4: Kisan Alert.

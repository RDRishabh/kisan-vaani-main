# KisanVaani Real Telephony

**Vobiz** is the production voice provider. **Twilio** is retained as an optional
second voice rail and still carries SMS and WhatsApp. Both voice routes render the
same provider-independent IVR machine in [`lib/telephony/ivr.ts`](../lib/telephony/ivr.ts),
so the menu, advisory, mandi and weather behaviour is identical on either rail.

```
lib/telephony/
  provider.ts   VoiceTurn / IncomingCallEvent contract — no vendor names above this
  vobiz.ts      VobizXML rendering, HMAC-SHA256 signature validation, REST client
  twilio.ts     TwiML rendering (fallback rail)
  ivr.ts        the shared menu machine → runAdvisoryStep()
  tts.ts        Gemini speech synthesis for Indian-language <Play> prompts
```

## Endpoints

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/telephony/vobiz` | POST (form-encoded) | **Vobiz voice IVR.** `?step=menu` / `?step=answer` drive the turn; session state is keyed on `CallUUID`. Validates `X-Vobiz-Signature-V2/V3`. |
| `/api/telephony/tts` | GET | WAV audio for `<Play>`. Text is base64url in `t` and HMAC-signed in `sig`; unsigned requests are refused. |
| `/api/telephony/voice` | POST (form-encoded) | Twilio voice IVR (fallback rail), same machine rendered as TwiML. |
| `/api/telephony/sms` | POST (form-encoded) | SMS advisory. `Body` → Gemini (≤300 chars, native script; Latin shorthand answered in Hindi Devanagari). |
| `/api/telephony/whatsapp` | POST (form-encoded) | WhatsApp sandbox. Photo (`NumMedia>0`) → crop diagnosis via `/api/diagnose`; text → same advisory as SMS. |

The Twilio routes validate `X-Twilio-Signature` (HMAC-SHA1 over the URL + sorted form params) and return 403 TwiML on mismatch. If `TWILIO_AUTH_TOKEN` is not set, validation is skipped so local dev works. Any Gemini failure degrades to canned Hindi fallbacks — the number always answers.

## Vobiz setup

1. Developer Console at [console.vobiz.ai](https://console.vobiz.ai) → copy the **Auth ID** and **Auth Token** into `VOBIZ_AUTH_ID` / `VOBIZ_AUTH_TOKEN`.
2. Rent a DID number under **Phone Numbers**.
3. Create an application whose `answer_url` is this deployment:

```bash
curl -X POST "https://api.vobiz.ai/api/v1/Account/$VOBIZ_AUTH_ID/Application/" -H "X-Auth-ID: $VOBIZ_AUTH_ID" -H "X-Auth-Token: $VOBIZ_AUTH_TOKEN" -H "Content-Type: application/json" -d '{"app_name":"kisanvaani","answer_url":"https://kisan-vaani-main.vercel.app/api/telephony/vobiz","answer_method":"POST"}'
```

4. Attach the rented number to the returned `app_id`, then call it.

### Signature validation

Vobiz signs the callback URL, query string stripped:

```
X-Vobiz-Signature-V2 = base64(HMAC-SHA256(authToken, baseURL + nonce))
X-Vobiz-Signature-V3 = base64(HMAC-SHA256(authToken, baseURL + "." + nonce))
```

with the nonce in `X-Vobiz-Signature-V2-Nonce` / `-V3-Nonce`. Either version is accepted; comparison is constant-time. `https` is always tried as the scheme (Vobiz only issues HTTPS callbacks) plus the forwarded scheme, so a proxy reporting `http` cannot cause a false rejection. With `VOBIZ_AUTH_TOKEN` unset, validation is skipped for local dev.

### Simulating a Vobiz call locally

With `VOBIZ_AUTH_TOKEN` unset, no signature header is needed:

```bash
curl -s -X POST "http://localhost:3000/api/telephony/vobiz" --data-urlencode "CallUUID=CALL123" --data-urlencode "From=+919999999999"
```

Then walk the menu — press 2, speak a district, speak a crop:

```bash
curl -s -X POST "http://localhost:3000/api/telephony/vobiz?step=menu&lang=hi" --data-urlencode "CallUUID=CALL123" --data-urlencode "InputType=dtmf" --data-urlencode "Digits=2"
```

```bash
curl -s -X POST "http://localhost:3000/api/telephony/vobiz?step=menu&lang=hi" --data-urlencode "CallUUID=CALL123" --data-urlencode "InputType=speech" --data-urlencode "Speech=Sehore"
```

### Why prompts are `<Play>` and not `<Speak>`

Vobiz `<Speak>` supports 16 Western locales only — there is no Indian voice. IVR prompts are therefore synthesised by `/api/telephony/tts` (Gemini TTS → PCM 24 kHz → WAV) and played with `<Play>`. Each prompt is split on sentence boundaries so every audio URL stays short, and the URLs are HMAC-signed. Without `GEMINI_API_KEY` the renderer falls back to `<Speak language="en-US">`, which mispronounces Indic scripts — so a Gemini key is effectively required for a usable Indian-language phone line.

## Pointing the number at a deployment

```bash
node scripts/configure-twilio.mjs                     # defaults to https://kisan-vaani.vercel.app
node scripts/configure-twilio.mjs https://my-preview.vercel.app
```

Reads `.env.local`, lists the account's incoming numbers, sets the number's VoiceUrl and SmsUrl (POST), prints before/after. Idempotent.

## Twilio trial-account caveats

- Every call starts with Twilio's trial preamble ("You have a trial account…") and requires a keypress before our greeting plays. Inbound SMS get a "Sent from your Twilio trial account" prefix.
- **Inbound is unrestricted** — anyone can call or text the number. **Outbound** (calls/SMS initiated by us) only works to numbers verified in the Twilio console.
- The number is US-based; callers from India pay international rates. See "Production path" below.

## WhatsApp sandbox setup

1. Twilio Console → Messaging → Try it out → **Send a WhatsApp message**.
2. From your WhatsApp, send the sandbox join code (e.g. `join <two-words>`) to **+1 415 523 8886**.
3. In **Sandbox settings**, set *"When a message comes in"* to
   `https://kisan-vaani.vercel.app/api/telephony/whatsapp` (method POST) and save.
4. Send a crop photo or a text like "कपास के पत्ते पीले हो रहे हैं" to the sandbox number.

Sandbox sessions expire after 72 hours; re-send the join code to reconnect.

## Simulating webhooks with curl

Signature validation runs against the server's `TWILIO_AUTH_TOKEN`. Locally either **unset `TWILIO_AUTH_TOKEN` in the server's env** (validation is then skipped) or compute a valid signature. Twilio signs `base64(HMAC-SHA1(authToken, url + sortedKey1 + value1 + sortedKey2 + value2 …))`; the server reconstructs the URL as `https://<host><path><query>` — use the `https` scheme in the signed URL even against local http.

Compute a signature (params must exactly match the form body):

```bash
SIG=$(node -e '
const crypto = require("crypto");
const token = process.env.TWILIO_AUTH_TOKEN;
const url = "https://localhost:3100/api/telephony/sms";
const params = { Body: "KAPAS PILA PATTA", From: "+919999999999" };
const data = url + Object.keys(params).sort().map(k => k + params[k]).join("");
console.log(crypto.createHmac("sha1", token).update(data, "utf8").digest("base64"));
')
```

**SMS** (reply is TwiML `<Message>`):

```bash
curl -s -X POST http://localhost:3100/api/telephony/sms \
  -H "X-Twilio-Signature: $SIG" \
  --data-urlencode "Body=KAPAS PILA PATTA" \
  --data-urlencode "From=+919999999999"
```

**Voice** — new call (greeting + Gather), then menu, then answer:

```bash
curl -s -X POST http://localhost:3100/api/telephony/voice \
  -H "X-Twilio-Signature: <sig for https://localhost:3100/api/telephony/voice with these params>" \
  --data-urlencode "CallSid=CA123" --data-urlencode "From=+919999999999"

curl -s -X POST "http://localhost:3100/api/telephony/voice?step=menu" \
  -H "X-Twilio-Signature: <sig — note the URL string must include ?step=menu>" \
  --data-urlencode "Digits=2" --data-urlencode "From=+919999999999"

curl -s -X POST "http://localhost:3100/api/telephony/voice?step=answer" \
  -H "X-Twilio-Signature: <sig>" \
  --data-urlencode "SpeechResult=मेरी कपास की पत्तियाँ पीली पड़ रही हैं" \
  --data-urlencode "From=+919999999999"
```

**WhatsApp** — text message (photo simulation needs a reachable MediaUrl0):

```bash
curl -s -X POST http://localhost:3100/api/telephony/whatsapp \
  -H "X-Twilio-Signature: <sig>" \
  --data-urlencode "Body=धान में भूरे धब्बे" \
  --data-urlencode "From=whatsapp:+919999999999" \
  --data-urlencode "NumMedia=0"
```

A wrong or missing signature returns HTTP 403 with `<Response><Reject/></Response>`.

## Production path (India)

The Twilio US number is a pilot rail. For production in India:

- **Exotel** (or Knowlarity) Indian toll-free 1800 number for voice + IVR — no international charges for farmers, DTMF+speech supported, webhooks map 1:1 onto these endpoints.
- **SMS via DLT-registered headers** (TRAI mandate): register entity + templates on a DLT platform (e.g. Vodafone Idea, Jio), then send through Exotel/Gupshup.
- **WhatsApp Business API** via Meta BSP (Gupshup/Twilio) with a verified business — replaces the sandbox, supports proactive outbreak alerts via approved templates.
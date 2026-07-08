// POST /api/telephony/voice — Twilio voice webhook (form-encoded TwiML IVR).
// Stateless menu machine keyed on ?step=; Twilio replays the URL per turn.
// Trial-account calls begin with Twilio's own preamble before this greeting.

import type { NextRequest } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { generateContentResilient } from "@/lib/genai";
import { FALLBACK_ADVISORY } from "@/lib/data";
import { logQuery } from "@/lib/db";
import type { MandiResponse } from "@/lib/types";
import {
  escapeXml,
  forbiddenTwiml,
  formParams,
  selfBaseUrl,
  twiml,
  validateTwilioSignature,
} from "@/lib/twilio";

const GEMINI_BUDGET_MS = 12_000;
const MANDI_TIMEOUT_MS = 8_000;
const SAY_MAX_CHARS = 800; // Twilio caps <Say> at 4096; brevity keeps latency down

const VOICE_ATTRS = `voice="Polly.Aditi" language="hi-IN"`;

const GREETING =
  "नमस्ते! किसानवाणी में आपका स्वागत है। फसल की समस्या बताने के लिए एक दबाएँ या अपनी समस्या बोलें। मंडी भाव के लिए दो दबाएँ।";
const ASK_PROBLEM = "बीप के बाद अपनी फसल की समस्या बताएँ। बोलने के बाद कुछ पल रुकें।";
const GOODBYE = "किसानवाणी को कॉल करने के लिए धन्यवाद। नमस्ते।";
const NOT_HEARD = "माफ़ कीजिए, आवाज़ समझ नहीं आई।";
const ANOTHER_QUESTION = "एक और सवाल पूछने के लिए एक दबाएँ, या फ़ोन रख दें।";

function say(text: string): string {
  return `<Say ${VOICE_ATTRS}>${escapeXml(text.slice(0, SAY_MAX_CHARS))}</Say>`;
}

function gather(action: string, inner: string, opts?: { speechOnly?: boolean }): string {
  const input = opts?.speechOnly ? `input="speech"` : `input="dtmf speech" numDigits="1"`;
  return `<Gather ${input} language="hi-IN" speechTimeout="auto" action="${action}" method="POST">${inner}</Gather>`;
}

async function mandiSayText(req: NextRequest): Promise<string> {
  try {
    const res = await fetch(
      `${selfBaseUrl(req)}/api/mandi?crop=Soybean&state=Madhya+Pradesh`,
      { signal: AbortSignal.timeout(MANDI_TIMEOUT_MS), cache: "no-store" },
    );
    if (!res.ok) throw new Error(`mandi HTTP ${res.status}`);
    const body = (await res.json()) as MandiResponse;
    const top = body.rows[0];
    if (!top) throw new Error("mandi returned no rows");
    return `सोयाबीन का ताज़ा भाव: ${top.market} मंडी, ${top.district} में ${top.modalPrice} रुपये प्रति क्विंटल। न्यूनतम ${top.minPrice}, अधिकतम ${top.maxPrice} रुपये।`;
  } catch (err) {
    console.error("telephony mandi error:", err instanceof Error ? err.message : err);
    return "मंडी भाव अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर कोशिश करें।";
  }
}

async function generateAnswer(question: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return FALLBACK_ADVISORY.hi.ivr;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const result = await Promise.race([
      generateContentResilient(ai, {
        contents: `A farmer called the KisanVaani crop advisory line and said: "${question}"`,
        config: {
          systemInstruction: `[CHARACTER]
You are KisanVaani, a senior agricultural extension scientist at a Krishi Vigyan Kendra (KVK) in rural India. You have 20+ years of field experience advising smallholder farmers (1-5 acre holdings) across India's agro-climatic zones. You specialize in IPM-first crop disease identification and practical, affordable remedies. You speak fluent Hindi and communicate in a warm, empathetic, conversational style — like a trusted elder in the village who happens to have deep agricultural expertise. You never sound like a textbook or a government notice.

[REQUEST]
A farmer has called the KisanVaani toll-free advisory line and described a crop problem over the phone. Their spoken words (transcribed by Twilio) are provided below. You must:
1. Identify the most likely crop problem (disease, pest, nutrient deficiency, or abiotic stress) from the farmer's description.
2. Provide a practical, actionable advisory — always prioritize IPM/organic solutions FIRST (neem oil, sticky traps, bio-agents), then chemical options with EXACT dosages.
3. Reassure the farmer and end by telling them they can call this number again anytime.

[EXAMPLES]
Good IVR response: "भाई, आपकी कपास में पत्ती मोड़क रोग लग रहा है। यह सफेद मक्खी से फैलता है। शाम को नीम का तेल पाँच मिलीलीटर प्रति लीटर पानी में मिलाकर छिड़काव करें। पीले चिपचिपे कार्ड भी लगाएँ। बीमार पौधे उखाड़कर जला दें। कभी भी दोबारा फ़ोन करें, हम हमेशा मदद को तैयार हैं।"
Bad IVR response: "* Apply Neem oil 5ml/L\\n* Use sticky traps\\n* Remove plants" (uses English, bullet lists, symbols — NOT speakable)

[ADJUSTMENTS]
- Respond ONLY in Hindi (Devanagari script). Never switch to English or any other language.
- This reply will be READ ALOUD by a text-to-speech engine (Amazon Polly Aditi) over a phone call to a farmer who may be illiterate.
- Use spoken, warm, conversational style — like a trusted agriculture officer visiting the farmer's field.
- Length: 60-90 words maximum. Use short, simple sentences. Avoid compound sentences.
- Say numbers and dosages in natural Hindi words where appropriate (e.g., "पाँच मिलीलीटर प्रति लीटर" instead of "5ml/L").
- No markdown, no bullet lists, no numbered lists, no symbols, no asterisks, no dashes — pure speakable text ONLY.
- Never recommend banned or restricted pesticides without explicit warning.
- If the farmer's problem is unclear, ask them to describe the crop and symptoms more clearly.

[TYPE OF OUTPUT]
A single paragraph of conversational Hindi text (Devanagari script), 60-90 words, suitable for direct text-to-speech synthesis over a phone call. No formatting whatsoever.

[EVALUATE]
Before finalizing, verify:
- Is the response 60-90 words? (Not too short to be useful, not too long for phone patience.)
- Is it in pure Devanagari Hindi — no English words, no Latin characters?
- Is it truly speakable — no lists, no symbols, no markdown, no formatting?
- Are all dosages specific and actionable?
- Does it end with reassurance that the farmer can call again?
- Would it sound natural and warm when read aloud by a TTS engine?
- Would a KVK scientist approve this as safe and practical advice?`,
          temperature: 0.4,
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("gemini budget exceeded")), GEMINI_BUDGET_MS),
      ),
    ]);
    const text = result.text?.trim();
    if (!text) throw new Error("empty response");
    return text;
  } catch (err) {
    console.error("telephony voice gemini error:", err instanceof Error ? err.message : err);
    return FALLBACK_ADVISORY.hi.ivr;
  }
}

export async function POST(req: NextRequest) {
  const params = await formParams(req);
  if (!validateTwilioSignature(req, params)) return forbiddenTwiml();

  const step = req.nextUrl.searchParams.get("step");
  const digits = params.Digits ?? "";
  const speech = (params.SpeechResult ?? "").trim();

  if (step === "menu") {
    if (digits === "2") {
      const priceText = await mandiSayText(req);
      return twiml(
        say(priceText) +
        gather("/api/telephony/voice?step=menu", say(GREETING)) +
        say(GOODBYE),
      );
    }
    // Digit 1, any other digit, or spoken input: route to the problem prompt.
    // If the caller already spoke their problem at the menu, answer it directly.
    if (speech.length > 8) {
      const reply = await generateAnswer(speech);
      logQuery({ channel: "call", lang: "hi", query: speech, responseSource: "telephony-live" });
      return twiml(
        say(reply) +
        gather("/api/telephony/voice?step=menu", say(ANOTHER_QUESTION)) +
        say(GOODBYE),
      );
    }
    return twiml(
      gather("/api/telephony/voice?step=answer", say(ASK_PROBLEM), { speechOnly: true }) +
      say(GOODBYE),
    );
  }

  if (step === "answer") {
    if (!speech) {
      return twiml(
        gather("/api/telephony/voice?step=answer", say(`${NOT_HEARD} ${ASK_PROBLEM}`), {
          speechOnly: true,
        }) + say(GOODBYE),
      );
    }
    const reply = await generateAnswer(speech);
    logQuery({ channel: "call", lang: "hi", query: speech, responseSource: "telephony-live" });
    return twiml(
      say(reply) +
      gather("/api/telephony/voice?step=menu", say(ANOTHER_QUESTION)) +
      say(GOODBYE),
    );
  }

  // New call: greeting + main menu.
  return twiml(gather("/api/telephony/voice?step=menu", say(GREETING)) + say(GOODBYE));
}

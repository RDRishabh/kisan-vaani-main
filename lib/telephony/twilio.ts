// Twilio telephony provider — retained as an optional fallback rail.
//
// Vobiz is the production telephony provider. Twilio stays supported because the
// project's existing number, SMS and WhatsApp webhooks run on it, and because a
// second rail is useful while a Vobiz number is being provisioned. Choose with
// TELEPHONY_PROVIDER=vobiz|twilio.
//
// Signature validation and the SMS/WhatsApp helpers still live in lib/twilio.ts;
// this module only adds the TelephonyProvider implementation so the shared IVR
// machine can render TwiML as easily as VobizXML.

import { NextResponse } from "next/server";
import {
  escapeXml,
  type RenderContext,
  type TelephonyProvider,
  type VoicePrompt,
  type VoiceTurn,
} from "@/lib/telephony/provider";
import { ttsAudioUrls, ttsConfigured } from "@/lib/telephony/tts";
import { validateTwilioSignature } from "@/lib/twilio";
import { LANGS_FULL } from "@/lib/i18n-full";

/**
 * Twilio <Say> locales we trust for Indian speech. Anything else falls back to
 * Indian English rather than mispronouncing a script Twilio cannot voice.
 */
const TWILIO_SAY_VOICE: Record<string, { voice: string; language: string }> = {
  hi: { voice: "Polly.Aditi", language: "hi-IN" },
  en: { voice: "Polly.Raveena", language: "en-IN" },
};

function sayVoice(lang: string): { voice: string; language: string } {
  return TWILIO_SAY_VOICE[lang] ?? TWILIO_SAY_VOICE.hi;
}

function bcp47For(lang: string): string {
  return LANGS_FULL.find((l) => l.code === lang)?.bcp47 ?? "hi-IN";
}

/** Twilio caps <Say> at 4096 chars; brevity also keeps the call moving. */
const SAY_MAX_CHARS = 1500;

function sayElement(prompt: VoicePrompt): string {
  const { voice, language } = sayVoice(prompt.lang);
  return `<Say voice="${voice}" language="${language}">${escapeXml(
    prompt.text.slice(0, SAY_MAX_CHARS),
  )}</Say>`;
}

function promptElements(prompt: VoicePrompt, ctx: RenderContext): string {
  if (!prompt.text.trim()) return "";
  // Prefer our own TTS so all 12 languages sound the same on both rails; fall
  // back to Twilio's built-in voices when Gemini TTS is not configured.
  if (!ttsConfigured()) return sayElement(prompt);
  return ttsAudioUrls(ctx.baseUrl, prompt.text, prompt.lang)
    .map((url) => `<Play>${escapeXml(url)}</Play>`)
    .join("");
}

function gatherElement(turn: VoiceTurn, ctx: RenderContext): string {
  const g = turn.gather;
  if (!g) return "";
  const input = g.input === "dtmf" ? "dtmf" : g.input === "speech" ? "speech" : "dtmf speech";
  const attrs = [
    `input="${input}"`,
    `language="${g.speechLang}"`,
    `speechTimeout="auto"`,
    `timeout="${g.timeoutSec ?? 12}"`,
    `action="${escapeXml(g.action)}"`,
    `method="POST"`,
  ];
  if (g.input !== "speech") attrs.push(`numDigits="${g.numDigits ?? 1}"`);
  const inner = turn.prompts.map((p) => promptElements(p, ctx)).join("");
  return `<Gather ${attrs.join(" ")}>${inner}</Gather>`;
}

export function renderTwiml(turn: VoiceTurn, ctx: RenderContext): string {
  const parts: string[] = [];
  if (turn.gather) {
    parts.push(gatherElement(turn, ctx));
    for (const prompt of turn.fallbackPrompts ?? []) parts.push(promptElements(prompt, ctx));
  } else {
    for (const prompt of turn.prompts) parts.push(promptElements(prompt, ctx));
  }
  if (turn.hangup) parts.push("<Hangup/>");
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${parts.join("")}</Response>`;
}

function xmlResponse(xml: string, status = 200): NextResponse {
  return new NextResponse(xml, {
    status,
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

export const twilioProvider: TelephonyProvider = {
  id: "twilio",

  isConfigured() {
    return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
  },

  validateSignature(req, params) {
    return validateTwilioSignature(req, params);
  },

  parseEvent(params) {
    const confidenceRaw = params.Confidence;
    const confidence = confidenceRaw ? Number.parseFloat(confidenceRaw) : Number.NaN;
    return {
      callId: params.CallSid || "unknown",
      from: params.From ?? "",
      to: params.To ?? "",
      direction: params.Direction ?? "inbound",
      digits: (params.Digits ?? "").trim(),
      speech: (params.SpeechResult ?? "").trim(),
      speechConfidence: Number.isFinite(confidence) ? confidence : null,
      event: params.CallStatus ?? "",
      raw: params,
    };
  },

  render(turn, ctx) {
    return xmlResponse(renderTwiml(turn, ctx));
  },

  reject() {
    return xmlResponse(
      `<?xml version="1.0" encoding="UTF-8"?><Response><Reject/></Response>`,
      403,
    );
  },
};

export { bcp47For as twilioSpeechLang };

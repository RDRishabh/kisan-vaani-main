// Provider-independent telephony contract.
//
// Application code (lib/telephony/ivr.ts) decides WHAT the caller should hear and
// what input to collect. A TelephonyProvider decides HOW that is expressed on the
// wire — VobizXML, TwiML, or anything added later. Nothing above this file
// mentions a vendor.

import type { NextRequest } from "next/server";
import type { NextResponse } from "next/server";

export type VoiceInputMode = "dtmf" | "speech" | "both" | "none";

/** One spoken unit. `lang` is a KisanVaani language code ("hi", "ta", …). */
export type VoicePrompt = {
  text: string;
  lang: string;
};

/** What the caller hears this turn, and what we collect afterwards. */
export type VoiceTurn = {
  prompts: VoicePrompt[];
  /** Absent when the turn only speaks (e.g. goodbye before hangup). */
  gather?: {
    /** Absolute or app-relative URL the provider posts the caller's input to. */
    action: string;
    input: VoiceInputMode;
    /** Only meaningful for dtmf/both. */
    numDigits?: number;
    /** BCP-47 hint for the provider's speech recogniser, e.g. "hi-IN". */
    speechLang: string;
    /** Seconds to wait for input before falling through. */
    timeoutSec?: number;
  };
  /** Spoken after the gather times out, before the call ends. */
  fallbackPrompts?: VoicePrompt[];
  hangup?: boolean;
};

/** Normalized webhook payload — the same shape whoever sent it. */
export type IncomingCallEvent = {
  /** Stable per-call id used as the session key. */
  callId: string;
  from: string;
  to: string;
  direction: string;
  /** DTMF digits pressed, if any. */
  digits: string;
  /** Transcribed speech, if any. */
  speech: string;
  /** 0..1 recogniser confidence, when the provider reports one. */
  speechConfidence: number | null;
  /** Provider event name (Vobiz "Event", Twilio "CallStatus"), for logging. */
  event: string;
  raw: Record<string, string>;
};

export type TelephonyProviderId = "vobiz" | "twilio";

export type TelephonyProvider = {
  id: TelephonyProviderId;

  /** True when credentials are configured well enough to run this provider. */
  isConfigured(): boolean;

  /**
   * Verify the request really came from the provider.
   * Implementations return true when no secret is configured, so local dev and
   * preview deploys keep working — same rule the Twilio helper already used.
   */
  validateSignature(req: NextRequest, params: Record<string, string>): boolean;

  /** Parse the provider's form-encoded webhook into the normalized event. */
  parseEvent(params: Record<string, string>): IncomingCallEvent;

  /** Render a turn into the provider's call-control document. */
  render(turn: VoiceTurn, ctx: RenderContext): NextResponse;

  /** Document returned when signature validation fails. */
  reject(): NextResponse;
};

export type RenderContext = {
  /** Absolute origin, e.g. "https://kisan-vaani-main.vercel.app". */
  baseUrl: string;
};

/** Collect string form fields — shared by every form-encoded webhook. */
export async function formParams(req: NextRequest): Promise<Record<string, string>> {
  const form = await req.formData();
  const params: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") params[key] = value;
  }
  return params;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Absolute origin for building action URLs and audio URLs behind Vercel's proxy. */
export function telephonyBaseUrl(req: NextRequest): string {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "localhost:3000";
  const proto =
    req.headers.get("x-forwarded-proto") ??
    (/^(localhost|127\.0\.0\.1)/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Never let a provider error reach a farmer verbatim. Callers log the real cause
 * and speak this instead.
 */
export function safeErrorPrompt(lang: string): VoicePrompt {
  return { text: TELEPHONY_ERROR_TEXT[lang] ?? TELEPHONY_ERROR_TEXT.hi, lang };
}

const TELEPHONY_ERROR_TEXT: Record<string, string> = {
  hi: "माफ़ कीजिए, अभी तकनीकी दिक्कत आ रही है। कृपया थोड़ी देर बाद फिर कॉल करें।",
  en: "Sorry, we are facing a technical problem right now. Please call again in a little while.",
  mr: "माफ करा, आत्ता तांत्रिक अडचण येत आहे. कृपया थोड्या वेळाने पुन्हा कॉल करा.",
  te: "క్షమించండి, ప్రస్తుతం సాంకేతిక సమస్య ఉంది. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ కాల్ చేయండి.",
  ta: "மன்னிக்கவும், இப்போது தொழில்நுட்பச் சிக்கல் உள்ளது. சிறிது நேரம் கழித்து மீண்டும் அழைக்கவும்.",
  kn: "ಕ್ಷಮಿಸಿ, ಈಗ ತಾಂತ್ರಿಕ ಸಮಸ್ಯೆ ಇದೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಕರೆ ಮಾಡಿ.",
  ml: "ക്ഷമിക്കണം, ഇപ്പോൾ സാങ്കേതിക പ്രശ്നമുണ്ട്. ദയവായി അല്പസമയത്തിനു ശേഷം വീണ്ടും വിളിക്കുക.",
  bn: "দুঃখিত, এখন কারিগরি সমস্যা হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পরে আবার ফোন করুন।",
  gu: "માફ કરશો, અત્યારે તકનીકી સમસ્યા છે. કૃપા કરીને થોડી વાર પછી ફરી કૉલ કરો.",
  pa: "ਮਾਫ਼ ਕਰਨਾ, ਹੁਣ ਤਕਨੀਕੀ ਸਮੱਸਿਆ ਆ ਰਹੀ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਥੋੜ੍ਹੀ ਦੇਰ ਬਾਅਦ ਦੁਬਾਰਾ ਫ਼ੋਨ ਕਰੋ।",
  or: "କ୍ଷମା କରନ୍ତୁ, ବର୍ତ୍ତମାନ ଯାନ୍ତ୍ରିକ ସମସ୍ୟା ଆସୁଛି। ଦୟାକରି କିଛି ସମୟ ପରେ ପୁନର୍ବାର ଫୋନ କରନ୍ତୁ।",
  as: "ক্ষমা কৰিব, এতিয়া কাৰিকৰী সমস্যা হৈছে। অনুগ্ৰহ কৰি অলপ পিছত পুনৰ ফোন কৰক।",
};

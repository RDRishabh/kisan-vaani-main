// Vobiz telephony provider.
//
// Implements TelephonyProvider against the documented Vobiz surface:
//   XML          <Response> / <Speak> / <Play> / <Gather> / <Redirect> / <Hangup>
//   webhooks     form-encoded POST with CallUUID, From, To, Direction, Event,
//                and on Gather actions InputType / Digits / Speech /
//                SpeechConfidenceScore
//   signature    base64(HMAC-SHA256(authToken, baseUrl + nonce))        for V2
//                base64(HMAC-SHA256(authToken, baseUrl + "." + nonce))  for V3
//   REST         https://api.vobiz.ai/api/v1 with X-Auth-ID / X-Auth-Token
//
// Indian-language prompts are rendered by /api/telephony/tts and played with
// <Play>, because Vobiz <Speak> has no Indian voice. English falls back to
// <Speak language="en-US"> when Gemini TTS is unavailable, so the line still
// answers with something intelligible instead of silence.

import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { LANGS_FULL } from "@/lib/i18n-full";
import {
  escapeXml,
  type RenderContext,
  type TelephonyProvider,
  type VoicePrompt,
  type VoiceTurn,
} from "@/lib/telephony/provider";
import { ttsAudioUrls, ttsConfigured } from "@/lib/telephony/tts";

export const VOBIZ_API_BASE = "https://api.vobiz.ai/api/v1";

/** Vobiz <Speak> locales — the full documented set. No Indian locale exists. */
const VOBIZ_SPEAK_LOCALES = new Set([
  "da-DK", "nl-NL", "en-AU", "en-GB", "en-US", "fr-FR", "fr-CA", "de-DE",
  "it-IT", "pl-PL", "pt-PT", "pt-BR", "ru-RU", "es-ES", "es-US", "sv-SE",
]);

export function vobizAuthId(): string | null {
  return process.env.VOBIZ_AUTH_ID || null;
}

export function vobizAuthToken(): string | null {
  return process.env.VOBIZ_AUTH_TOKEN || null;
}

function bcp47For(lang: string): string {
  return LANGS_FULL.find((l) => l.code === lang)?.bcp47 ?? "hi-IN";
}

// ---------------------------------------------------------------------------
// XML rendering
// ---------------------------------------------------------------------------

function speakElement(prompt: VoicePrompt): string {
  const locale = bcp47For(prompt.lang);
  // Only emit <Speak> for a locale Vobiz can actually voice; otherwise use its
  // Indian-English voice so a TTS outage still produces speech, not silence.
  const language = VOBIZ_SPEAK_LOCALES.has(locale) ? locale : "en-US";
  return `<Speak language="${language}">${escapeXml(prompt.text)}</Speak>`;
}

/** One prompt becomes N <Play> elements (chunked by sentence), or a <Speak>. */
function promptElements(prompt: VoicePrompt, ctx: RenderContext): string {
  if (!prompt.text.trim()) return "";
  if (!ttsConfigured()) return speakElement(prompt);
  return ttsAudioUrls(ctx.baseUrl, prompt.text, prompt.lang)
    .map((url) => `<Play>${escapeXml(url)}</Play>`)
    .join("");
}

function inputTypeAttr(input: VoiceTurn["gather"]): string {
  switch (input?.input) {
    case "dtmf":
      return "dtmf";
    case "speech":
    default:
      return "dtmf speech";
  }
}

function gatherElement(turn: VoiceTurn, ctx: RenderContext): string {
  const g = turn.gather;
  if (!g) return "";
  const attrs = [
    `action="${escapeXml(g.action)}"`,
    `method="POST"`,
    `inputType="${inputTypeAttr(g)}"`,
    `language="${g.speechLang ?? "hi-IN"}"`,
    `speechModel="phone_call"`,
    `speechEndTimeout="3"`,
    `executionTimeout="${g.timeoutSec ?? 30}"`,
    `hints="कपास,धान,गेहूं,सोयाबीन,मक्का,टमाटर,मिर्च,रोग,कीट,खाद,दवा,छिड़काव,मौसम,पत्ती,पीली,cotton,paddy,wheat,pest,disease,weather"`,
  ];
  const inner = turn.prompts.map((p) => promptElements(p, ctx)).join("");
  return `<Gather ${attrs.join(" ")}>${inner}</Gather>`;
}

export function renderVobizXml(turn: VoiceTurn, ctx: RenderContext): string {
  const parts: string[] = [];

  if (turn.gather) {
    // Prompts belong inside <Gather> so the caller can barge in with a digit
    // or start speaking before the prompt has finished playing.
    parts.push(gatherElement(turn, ctx));
  } else {
    for (const prompt of turn.prompts) parts.push(promptElements(prompt, ctx));
    if (turn.hangup) parts.push("<Hangup/>");
  }

  return `<?xml version="1.0" encoding="UTF-8"?><Response>${parts.join("")}</Response>`;
}

function xmlResponse(xml: string, status = 200): NextResponse {
  return new NextResponse(xml, {
    status,
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}

// ---------------------------------------------------------------------------
// Signature validation
// ---------------------------------------------------------------------------

/**
 * Vobiz signs the callback URL with its query string stripped.
 */
function baseUrlCandidates(req: NextRequest): string[] {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  const path = req.nextUrl.pathname.replace(/\/$/, "");
  const forwarded = req.headers.get("x-forwarded-proto");
  const candidates = [
    `https://${host}${path}`,
    `https://${host}${path}/`,
    `http://${host}${path}`,
  ];
  if (forwarded && forwarded !== "https") {
    candidates.push(`${forwarded}://${host}${path}`);
  }
  return candidates;
}

function hmacMatches(secret: string, message: string, signature: string): boolean {
  const expected = createHmac("sha256", secret).update(message).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Accept a request signed with either the V2 or the V3 scheme. Returns true when
 * VOBIZ_AUTH_TOKEN is unset so local dev and preview deploys keep working — the
 * same posture the existing Twilio helper takes.
 */
export function validateVobizSignature(req: NextRequest): boolean {
  const authToken = vobizAuthToken();
  if (!authToken) return true;

  const v3 = req.headers.get("x-vobiz-signature-v3");
  const v3Nonce = req.headers.get("x-vobiz-signature-v3-nonce");
  const v2 = req.headers.get("x-vobiz-signature-v2");
  const v2Nonce = req.headers.get("x-vobiz-signature-v2-nonce");

  for (const base of baseUrlCandidates(req)) {
    if (v3 && v3Nonce && hmacMatches(authToken, `${base}.${v3Nonce}`, v3)) return true;
    if (v2 && v2Nonce && hmacMatches(authToken, `${base}${v2Nonce}`, v2)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export const vobizProvider: TelephonyProvider = {
  id: "vobiz",

  isConfigured() {
    return Boolean(vobizAuthId() && vobizAuthToken());
  },

  validateSignature(req) {
    return validateVobizSignature(req);
  },

  parseEvent(params) {
    const confidenceRaw = params.SpeechConfidenceScore;
    const confidence = confidenceRaw ? Number.parseFloat(confidenceRaw) : Number.NaN;
    const digits = (params.Digits ?? params.digits ?? params.dtmf ?? params.DTMF ?? "").trim();
    const speech = (
      params.Speech ??
      params.SpeechResult ??
      params.speech ??
      params.speech_result ??
      params.Transcription ??
      params.transcription ??
      params.SpeechText ??
      params.speech_text ??
      params.Text ??
      params.text ??
      ""
    ).trim();

    return {
      callId:
        params.CallUUID ||
        params.CallUuid ||
        params.call_uuid ||
        params.CallId ||
        params.callId ||
        "unknown",
      from: params.From ?? params.from ?? params.Caller ?? params.caller ?? "",
      to: params.To ?? params.to ?? params.Called ?? params.called ?? "",
      direction: params.Direction ?? params.direction ?? "inbound",
      digits,
      speech,
      speechConfidence: Number.isFinite(confidence) ? confidence : null,
      event: params.Event ?? params.event ?? "",
      raw: params,
    };
  },

  render(turn, ctx) {
    return xmlResponse(renderVobizXml(turn, ctx));
  },

  reject() {
    return xmlResponse(
      `<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>`,
      200,
    );
  },
};

// ---------------------------------------------------------------------------
// REST helpers — outbound calls and provisioning
// ---------------------------------------------------------------------------

function vobizHeaders(): Record<string, string> | null {
  const id = vobizAuthId();
  const token = vobizAuthToken();
  if (!id || !token) return null;
  return { "X-Auth-ID": id, "X-Auth-Token": token, "Content-Type": "application/json" };
}

export type VobizCallResult =
  | { ok: true; body: unknown }
  | { ok: false; error: string; status?: number };

/**
 * Place an outbound call that runs our IVR on answer (used for outbreak
 * callbacks and expert call-backs). Credentials never leave the server.
 */
export async function placeVobizCall(params: {
  to: string;
  answerUrl: string;
  from?: string;
}): Promise<VobizCallResult> {
  const headers = vobizHeaders();
  const authId = vobizAuthId();
  if (!headers || !authId) return { ok: false, error: "vobiz not configured" };

  const from = params.from ?? process.env.VOBIZ_FROM_NUMBER;
  if (!from) return { ok: false, error: "VOBIZ_FROM_NUMBER not configured" };

  try {
    const res = await fetch(`${VOBIZ_API_BASE}/Account/${authId}/Call/`, {
      method: "POST",
      headers,
      body: JSON.stringify({ from, to: params.to, answer_url: params.answerUrl, answer_method: "POST" }),
      signal: AbortSignal.timeout(10_000),
    });
    const body: unknown = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Log the status, never the credentials or the full provider payload.
      console.error(`vobiz call failed: HTTP ${res.status}`);
      return { ok: false, error: `vobiz responded ${res.status}`, status: res.status };
    }
    return { ok: true, body };
  } catch (err) {
    console.error("vobiz call error:", err instanceof Error ? err.message : err);
    return { ok: false, error: "vobiz unreachable" };
  }
}

// Agora configuration and language mapping.
//
// Everything here is server-only except NEXT_PUBLIC_AGORA_APP_ID. The App
// Certificate and the customer secret are never sent to the browser: the client
// receives a short-lived RTC token minted in /api/agora/token and nothing else.

import { LANGS_FULL } from "@/lib/i18n-full";
import { resolveCatalogLang } from "@/lib/advisory-i18n";

export const AGORA_API_BASE = "https://api.agora.io/api/conversational-ai-agent/v2/projects";

/** Token lifetime. Agora caps RTC tokens at 86400s; a demo session needs minutes. */
export const TOKEN_TTL_SECONDS = Number(process.env.AGORA_TOKEN_TTL_SECONDS || 3600);

/** UID the agent publishes on. Fixed so the client can tell agent audio apart. */
export const AGENT_RTC_UID = "1000";

export function agoraAppId(): string | null {
  // NEXT_PUBLIC_ is the browser-visible mirror; either may be set.
  return process.env.AGORA_APP_ID || process.env.NEXT_PUBLIC_AGORA_APP_ID || null;
}

export function agoraAppCertificate(): string | null {
  return process.env.AGORA_APP_CERTIFICATE || null;
}

/** Basic-auth credentials for the Conversational AI Engine REST API. */
export function agoraRestAuthHeader(): string | null {
  const id = process.env.AGORA_CUSTOMER_ID;
  const secret = process.env.AGORA_CUSTOMER_SECRET;
  if (!id || !secret) return null;
  return `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
}

export function sarvamApiKey(): string | null {
  return process.env.SARVAM_API_KEY || null;
}

/** True when a browser can at least join a channel (token minting works). */
export function rtcConfigured(): boolean {
  return Boolean(agoraAppId() && agoraAppCertificate());
}

/** True when the Conversational AI agent can actually be started. */
export function agentConfigured(): boolean {
  return Boolean(rtcConfigured() && agoraRestAuthHeader() && sarvamApiKey());
}

// ---------------------------------------------------------------------------
// Language mapping
// ---------------------------------------------------------------------------

/**
 * Sarvam ASR/TTS locales. Sarvam covers 11 of KisanVaani's 12 languages; it has
 * no Assamese voice today, so Assamese callers are served in Bengali, the
 * closest supported script and the one Assamese speakers read most easily. The
 * advisory text itself is still generated in Assamese by Gemini.
 */
const SARVAM_LOCALE: Record<string, string> = {
  hi: "hi-IN",
  en: "en-IN",
  mr: "mr-IN",
  te: "te-IN",
  ta: "ta-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  bn: "bn-IN",
  gu: "gu-IN",
  pa: "pa-IN",
  or: "od-IN",
  as: "bn-IN",
};

/** Languages with a native Sarvam voice — used to warn about the Assamese gap. */
export const SARVAM_NATIVE_LANGS = new Set([
  "hi", "en", "mr", "te", "ta", "kn", "ml", "bn", "gu", "pa", "or",
]);

/**
 * Resolve a KisanVaani language code to the locale Sarvam expects.
 * "auto" is not passed through to the vendor: Agora needs a concrete ASR locale
 * at agent-start time, so auto-detect falls back to Hindi for recognition while
 * Gemini still answers in whatever language the farmer actually used.
 */
export function sarvamLocale(lang: string): string {
  if (lang === "auto") return SARVAM_LOCALE.hi;
  return SARVAM_LOCALE[resolveCatalogLang(lang)] ?? SARVAM_LOCALE.hi;
}

export function bcp47For(lang: string): string {
  if (lang === "auto") return "hi-IN";
  return LANGS_FULL.find((l) => l.code === resolveCatalogLang(lang))?.bcp47 ?? "hi-IN";
}

/** Sarvam speaker used for the helpline. Female voice, matching the IVR persona. */
export function sarvamSpeaker(): string {
  return process.env.SARVAM_SPEAKER || "anushka";
}

// ---------------------------------------------------------------------------
// Channel naming
// ---------------------------------------------------------------------------

/** Agora channel names allow letters, digits and a small punctuation set. */
export function sanitizeChannel(name: string): string {
  return name.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
}

export function newChannelName(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return sanitizeChannel(`kv-${Date.now().toString(36)}-${rand}`);
}

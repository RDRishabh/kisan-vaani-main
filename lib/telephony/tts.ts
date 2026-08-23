// Server-side speech synthesis for the telephony rail.
//
// Why this exists: Vobiz <Speak> supports 16 Western locales only — Danish through
// Swedish, no Indian language at all (docs: /docs/xml/speak). A Hindi, Tamil or
// Marathi IVR therefore cannot use <Speak>; it has to play audio we render
// ourselves and serve over HTTPS via <Play>.
//
// Gemini already powers the advisory, so its TTS models render the audio: PCM
// 16-bit mono at 24 kHz, which we wrap in a 44-byte WAV header (no new
// dependency) because <Play> accepts MP3 and WAV.
//
// Prompt text travels in the audio URL, signed with an HMAC so this route cannot
// be used as a free open TTS proxy.

import { createHmac, timingSafeEqual } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { LANGS_FULL } from "@/lib/i18n-full";

/** Longest text placed in a single audio URL — keeps URLs comfortably short. */
const MAX_CHUNK_CHARS = 240;

const PCM_SAMPLE_RATE = 24_000;
const PCM_BITS_PER_SAMPLE = 16;
const PCM_CHANNELS = 1;

/** Gemini voice used for the helpline. Warm, even-paced — suits an advisory line. */
const DEFAULT_VOICE = "Kore";

function ttsModels(): string[] {
  const primary = process.env.GEMINI_TTS_MODEL || "gemini-3.1-flash-tts-preview";
  const fallback = process.env.GEMINI_TTS_MODEL_FALLBACK || "gemini-2.5-flash-preview-tts";
  return primary === fallback ? [primary] : [primary, fallback];
}

/** Secret for signing audio URLs. Falls back through the telephony secrets. */
function signingSecret(): string | null {
  return (
    process.env.TELEPHONY_TTS_SECRET ||
    process.env.VOBIZ_AUTH_TOKEN ||
    process.env.TWILIO_AUTH_TOKEN ||
    null
  );
}

export function ttsConfigured(): boolean {
  return Boolean(process.env.SARVAM_API_KEY || process.env.GEMINI_API_KEY);
}

function sign(payload: string): string {
  const secret = signingSecret();
  if (!secret) return "dev";
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function verifyTtsSignature(payload: string, signature: string): boolean {
  const expected = sign(payload);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Split spoken text into URL-sized chunks on sentence boundaries so each <Play>
 * stays short and the caller hears natural pauses between sentences.
 */
export function splitForSpeech(text: string, maxChars = MAX_CHUNK_CHARS): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  // Keep the terminator attached to the sentence it closes.
  const sentences = normalized.match(/[^।.!?\n]+[।.!?]*\s*/gu) ?? [normalized];
  const chunks: string[] = [];
  let current = "";

  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      // A single very long sentence — break it on word boundaries.
      let rest = sentence;
      while (rest.length > maxChars) {
        const cut = rest.lastIndexOf(" ", maxChars);
        const at = cut > maxChars * 0.5 ? cut : maxChars;
        chunks.push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      if (rest) current = rest;
      continue;
    }
    if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= maxChars) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Signed, absolute audio URL for one chunk of text. */
export function ttsAudioUrl(baseUrl: string, text: string, lang: string): string {
  const encoded = Buffer.from(text, "utf8").toString("base64url");
  const payload = `${lang}.${encoded}`;
  const qs = new URLSearchParams({ t: encoded, lang, sig: sign(payload) });
  return `${baseUrl}/api/telephony/tts?${qs.toString()}`;
}

/** Every audio URL needed to speak `text` in order. */
export function ttsAudioUrls(baseUrl: string, text: string, lang: string): string[] {
  return splitForSpeech(text).map((chunk) => ttsAudioUrl(baseUrl, chunk, lang));
}

function bcp47For(lang: string): string {
  return LANGS_FULL.find((l) => l.code === lang)?.bcp47 ?? "hi-IN";
}

function languageName(lang: string): string {
  return LANGS_FULL.find((l) => l.code === lang)?.label ?? "Hindi";
}

/** Minimal RIFF/WAVE header for raw little-endian PCM. */
function wavHeader(dataBytes: number): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = (PCM_SAMPLE_RATE * PCM_CHANNELS * PCM_BITS_PER_SAMPLE) / 8;
  const blockAlign = (PCM_CHANNELS * PCM_BITS_PER_SAMPLE) / 8;

  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // audio format: PCM
  header.writeUInt16LE(PCM_CHANNELS, 22);
  header.writeUInt32LE(PCM_SAMPLE_RATE, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(PCM_BITS_PER_SAMPLE, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(dataBytes, 40);
  return header;
}

export function pcmToWav(pcm: Buffer): Buffer {
  return Buffer.concat([wavHeader(pcm.length), pcm]);
}

/**
 * Render `text` to a WAV buffer using Sarvam AI (Indian languages) or Gemini TTS.
 */
export async function synthesizeWav(text: string, lang: string): Promise<Buffer | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // 1. Sarvam AI Text-to-Speech (fast, high quality Indian voices)
  const sarvamKey = process.env.SARVAM_API_KEY;
  if (sarvamKey) {
    try {
      const targetLang = bcp47For(lang);
      const res = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: {
          "api-subscription-key": sarvamKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: [trimmed],
          target_language_code: targetLang,
          speaker: process.env.SARVAM_TTS_SPEAKER || "anushka",
          pace: 1.0,
          speech_sample_rate: 8000,
          enable_preprocessing: true,
          model: "bulbul:v2",
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (res.ok) {
        const data = (await res.json()) as { audios?: string[] };
        if (data.audios?.[0]) {
          const buf = Buffer.from(data.audios[0], "base64");
          if (buf.slice(0, 4).toString("ascii") === "RIFF") {
            return buf;
          }
          return pcmToWav(buf);
        }
      } else {
        const errText = await res.text().catch(() => "");
        console.error(`sarvam tts failed HTTP ${res.status}:`, errText);
      }
    } catch (err) {
      console.error("sarvam tts error:", err instanceof Error ? err.message : err);
    }
  }

  // 2. Fallback to Gemini TTS
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `Read this ${languageName(lang)} (${bcp47For(lang)}) message aloud for a farmer on a phone helpline. Speak warmly, clearly and unhurried, like a trusted village agriculture officer. Read only the message, add nothing:\n\n${trimmed}`;

  for (const model of ttsModels()) {
    try {
      const result = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: process.env.GEMINI_TTS_VOICE || DEFAULT_VOICE },
            },
          },
          abortSignal: AbortSignal.timeout(20_000),
        },
      });
      const data = result.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!data) throw new Error("no audio in TTS response");
      return pcmToWav(Buffer.from(data, "base64"));
    } catch (err) {
      console.error(
        `telephony tts ${model} failed:`,
        err instanceof Error ? err.message : err,
      );
    }
  }
  return null;
}

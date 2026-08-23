// POST /api/agora/llm — OpenAI-compatible chat-completions facade for the Agora
// Conversational AI Engine.
//
// Agora's agent config points llm.url here. Agora POSTs an OpenAI-shaped request
// and expects an SSE stream of `chat.completion.chunk` objects terminated by
// `data: [DONE]`. Inside, this route does NOT prompt Gemini directly: it calls
// runAdvisoryStep(), the same pipeline behind /api/advisory and the Vobiz IVR.
// That is what keeps phone voice, web voice and SMS giving one answer.
//
//   Agora  ──ASR──▶  this route  ──▶ runAdvisoryStep ──▶ runAdvisoryTurn ──▶ Gemini
//                          │                    ├──▶ mandi (data.gov.in)
//                          │                    ├──▶ weather (OpenWeatherMap)
//                          │                    └──▶ escalation (kv_tickets)
//   Agora  ◀──TTS───  SSE chunks
//
// Authentication: Agora presents the shared secret from the agent config as a
// bearer token. Without it, this endpoint would be an open Gemini proxy.

import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runAdvisoryStep } from "@/lib/advisory-engine";
import { llmSharedSecret } from "@/lib/agora/agent";
import { sanitizeChannel } from "@/lib/agora/config";
import { getAdvisoryCopy, resolveCatalogLang } from "@/lib/advisory-i18n";
import type { AdvisoryMessage, AdvisoryPhase } from "@/lib/advisory-flow";
import {
  appendTranscript,
  loadVoiceSession,
  saveVoiceSession,
  type VoiceSession,
} from "@/lib/advisory-session";
import { appBaseUrl } from "@/lib/mandi-flow";

type ChatMessage = { role: string; content?: string | null };
type ChatBody = { messages?: ChatMessage[]; stream?: boolean };

/** Bounded so a stuck Gemini call cannot hold an RTC turn open indefinitely. */
const LLM_BUDGET_MS = 15_000;

function bearerToken(req: NextRequest): string {
  const header = req.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

function secretMatches(presented: string): boolean {
  const expected = llmSharedSecret();
  const a = Buffer.from(expected);
  const b = Buffer.from(presented);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The farmer's latest utterance. */
function latestUserText(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === "user" && typeof m.content === "string" && m.content.trim()) {
      return m.content.trim();
    }
  }
  return "";
}

/**
 * Convert Agora's message list into KisanVaani history, minus the final user
 * turn (runAdvisoryStep takes that separately as `query`). Session history is
 * authoritative when we have it; this is the fallback after a cold start, which
 * is exactly the case Agora's own max_history covers for us.
 */
function historyFromMessages(messages: ChatMessage[]): AdvisoryMessage[] {
  const history: AdvisoryMessage[] = [];
  const conversational = messages.filter((m) => m.role === "user" || m.role === "assistant");
  for (const m of conversational.slice(0, -1)) {
    const text = typeof m.content === "string" ? m.content.trim() : "";
    if (!text) continue;
    history.push({ role: m.role === "user" ? "farmer" : "advisor", text });
  }
  return history.slice(-12);
}

function sseChunk(id: string, content: string, finish: string | null): string {
  const payload = {
    id,
    object: "chat.completion.chunk",
    created: Math.floor(Date.now() / 1000),
    model: "kisanvaani-advisory",
    choices: [
      {
        index: 0,
        delta: finish ? {} : { role: "assistant", content },
        finish_reason: finish,
      },
    ],
  };
  return `data: ${JSON.stringify(payload)}\n\n`;
}

/**
 * First chunk: tells the engine whether the farmer may interrupt this reply.
 * Everything KisanVaani says is interruptible — a farmer must always be able to
 * cut in, and a long agronomy answer is precisely when they need to.
 */
function metadataChunk(id: string): string {
  const payload = {
    id,
    object: "chat.completion.custom_metadata",
    choices: [],
    // MUST stay true. This is the per-reply switch: setting it false tells the
    // engine the farmer may not cut in, which overrides the agent's own
    // interruption config and makes every answer unstoppable.
    metadata: { interruptable: true },
  };
  return `data: ${JSON.stringify(payload)}\n\n`;
}

/** Provide cohesive speech blocks so TTS speaks smoothly without choppy fragments. */
function speechDeltas(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  // Split on strong sentence boundaries if long, otherwise send complete
  const sentences = trimmed.match(/[^।!?\n]+[।!?\n]*/gu);
  return sentences?.length ? sentences : [trimmed];
}

function streamReply(text: string): Response {
  const id = `kv-${Date.now().toString(36)}`;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(metadataChunk(id)));
      for (const delta of speechDeltas(text)) {
        controller.enqueue(encoder.encode(sseChunk(id, delta, null)));
      }
      controller.enqueue(encoder.encode(sseChunk(id, "", "stop")));
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
    },
  });
}

/** Fold the advisory result back into the durable voice session. */
function applyToSession(
  session: VoiceSession,
  result: Awaited<ReturnType<typeof runAdvisoryStep>>,
  farmerText: string,
): void {
  if (result.lang) session.lang = result.lang;
  session.state.turns = (session.state.turns ?? 0) + 1;
  session.state.lastAnswer = result.text;

  switch (result.phase) {
    case "mandi":
      session.currentIntent = "mandi";
      session.currentStep = "mandi";
      session.state.mandi = result.mandi;
      session.state.options = [];
      break;
    case "weather":
      session.currentIntent = "weather";
      session.currentStep = "weather";
      session.state.mandi = undefined;
      session.state.options = [];
      break;
    case "clarify":
      session.currentIntent = "advisory";
      session.currentStep = "clarify";
      session.state.options = result.options ?? [];
      session.state.history = result.history ?? [
        ...session.state.history,
        { role: "farmer", text: farmerText },
        { role: "advisor", text: result.text, kind: "clarify" },
      ];
      session.state.mandi = undefined;
      break;
    case "followup":
      session.currentIntent = "advisory";
      session.currentStep = "followup";
      session.state.options = result.options ?? [];
      if (result.history) session.state.history = result.history;
      session.state.mandi = undefined;
      break;
    default:
      session.currentIntent = "advisory";
      session.currentStep = null;
      session.state.options = [];
      session.state.mandi = undefined;
      if (result.history) session.state.history = result.history;
  }
}

export async function POST(req: NextRequest) {
  if (!secretMatches(bearerToken(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const channel = sanitizeChannel(req.nextUrl.searchParams.get("channel") ?? "");
  const requestedLang = req.nextUrl.searchParams.get("lang") || "hi";
  const fallbackCopy = getAdvisoryCopy(
    requestedLang === "auto" ? "hi" : resolveCatalogLang(requestedLang),
  );

  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const farmerText = latestUserText(messages);
  if (!farmerText) {
    // Nothing recognisable was said — nudge rather than answering nothing.
    return streamReply(fallbackCopy.voiceSilenceNudge);
  }

  let session: VoiceSession | null = null;
  try {
    session = channel ? await loadVoiceSession("agora", channel) : null;
  } catch (err) {
    console.error("agora llm session load:", err instanceof Error ? err.message : err);
  }

  const now = Date.now();
  const active: VoiceSession = session ?? {
    callId: channel || "unknown",
    provider: "agora",
    callerPhone: null,
    lang: requestedLang,
    currentIntent: "advisory",
    currentStep: null,
    // Cold start: rebuild context from the transcript Agora replays to us.
    state: { history: historyFromMessages(messages), turns: 0 },
    createdAt: now,
    updatedAt: now,
  };

  // Publish what the farmer just said BEFORE running the advisory.
  // Gemini takes a few seconds; writing the transcript only afterwards meant the
  // farmer watched a blank panel and could not tell whether they had been heard.
  // This lands in the panel on the next poll (~0.5s), which is the "it heard me"
  // signal. Fire-and-forget: a slow write must never delay the spoken reply.
  const heardAt = Date.now();
  if (channel) {
    active.state.transcript = appendTranscript(active.state.transcript, [
      { role: "farmer", text: farmerText, at: heardAt },
    ]);
    void saveVoiceSession({
      callId: active.callId,
      provider: "agora",
      callerPhone: active.callerPhone,
      lang: active.lang,
      currentIntent: active.currentIntent,
      currentStep: active.currentStep,
      state: active.state,
    }).catch(() => {
      // The reply still goes out; the panel just shows this turn a beat later.
    });
  }

  try {
    const result = await Promise.race([
      runAdvisoryStep({
        query: farmerText,
        lang: active.lang,
        // "ivr" gives the spoken register: short sentences, no markdown, no
        // bullet lists — exactly what a TTS engine needs.
        channel: "ivr",
        history: active.state.history,
        phase: (active.currentStep === "menu" ? null : active.currentStep) as AdvisoryPhase | null,
        options: active.state.options,
        mandi: active.state.mandi ?? null,
        // A live conversation does not need the keypad follow-up menu read out;
        // the farmer simply keeps talking. voiceMode also strips repeat hints
        // and "after the beep" cues from the shared mandi/weather prompts.
        skipFollowup: true,
        voiceMode: true,
        baseUrl: appBaseUrl(req),
        logChannel: "voice",
        provider: "agora",
        callId: active.callId,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("llm budget exceeded")), LLM_BUDGET_MS),
      ),
    ]);

    applyToSession(active, result, farmerText);
    // The farmer's line was already appended above; only the reply is new here.
    active.state.transcript = appendTranscript(active.state.transcript, [
      { role: "advisor", text: result.text, at: Math.max(Date.now(), heardAt + 1) },
    ]);
    if (channel) {
      await saveVoiceSession({
        callId: active.callId,
        provider: "agora",
        callerPhone: active.callerPhone,
        lang: active.lang,
        currentIntent: active.currentIntent,
        currentStep: active.currentStep,
        state: active.state,
      });
    }

    return streamReply(result.text);
  } catch (err) {
    console.error(
      JSON.stringify({
        at: "agora.llm",
        provider: "agora",
        callId: active.callId,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    // Speak a recoverable line instead of failing the turn — the conversation
    // continues and the farmer can simply repeat themselves.
    return streamReply(getAdvisoryCopy(active.lang === "auto" ? "hi" : active.lang).voiceFailure);
  }
}

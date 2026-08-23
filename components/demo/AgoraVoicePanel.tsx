"use client";

// Live voice panel for /demo, powered by Agora Conversational AI.
//
// This replaces the old push-to-talk simulation with a real conversation: the
// farmer speaks naturally, can interrupt KisanVaani mid-sentence, and the agent
// keeps context across the session. The agricultural answers still come from the
// existing advisory pipeline — see app/api/agora/llm/route.ts.
//
// Styling deliberately reuses the demo's existing visual language (paper/forest/
// turmeric, rounded-xl cards) rather than introducing a new look.

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Radio, Loader2, AlertTriangle } from "lucide-react";
import {
  MicrophoneError,
  joinVoiceChannel,
  type VoiceConnection,
} from "@/lib/agora/client";

type Status = "idle" | "connecting" | "listening" | "processing" | "speaking" | "ended" | "error";

type TranscriptTurn = { role: "farmer" | "advisor"; text: string; at: number };

type SessionResponse = {
  channel?: string;
  appId?: string;
  uid?: number;
  token?: string;
  agentId?: string | null;
  agentStarted?: boolean;
  reason?: string;
  error?: string;
  greeting?: string;
};

const STATUS_LABEL: Record<Status, string> = {
  idle: "Not connected",
  connecting: "Connecting",
  listening: "Listening",
  processing: "Thinking",
  speaking: "Speaking",
  ended: "Ended",
  error: "Problem",
};

const STATUS_DOT: Record<Status, string> = {
  idle: "bg-ink-soft/40",
  connecting: "bg-turmeric animate-pulse",
  listening: "bg-leaf animate-pulse",
  processing: "bg-turmeric animate-pulse",
  speaking: "bg-forest animate-pulse",
  ended: "bg-ink-soft/40",
  error: "bg-clay",
};

/**
 * How often the transcript panel asks the server for new turns. The server now
 * writes the farmer's own line before running the advisory, so this interval is
 * what governs how fast "it heard me" appears on screen.
 */
const TRANSCRIPT_POLL_MS = 500;

/** Mic level (0–100) above which we treat the farmer as actively speaking. */
const SPEAKING_LEVEL = 5;

/** Silence after speech before we call the utterance finished. */
const SPEECH_END_MS = 900;

export default function AgoraVoicePanel({
  lang,
  onUnavailable,
}: {
  /** Farmer's selected language code, or "auto". */
  lang: string;
  /** Called when Agora cannot run, so /demo can offer its existing flow. */
  onUnavailable?: (reason: string) => void;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [micLevel, setMicLevel] = useState(0);
  // True while the farmer's voice is actually reaching the channel. This is the
  // "am I being heard?" signal — it comes from Agora's own volume indicator, so
  // it only lights up when audio is genuinely being published.
  const [hearing, setHearing] = useState(false);
  // Set once we have detected a complete utterance, cleared when their line
  // shows up in the transcript. Bridges the gap while Gemini is thinking.
  const [awaitingReply, setAwaitingReply] = useState(false);
  /** Peak level seen this session — proves the mic is wired up at all. */
  const [peakLevel, setPeakLevel] = useState(0);
  const speechEndTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connectionRef = useRef<VoiceConnection | null>(null);
  const channelRef = useRef<string | null>(null);
  const agentIdRef = useRef<string | null>(null);
  const cursorRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Guards against a poll or a volume event landing after the user hung up.
  const activeRef = useRef(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" });
  }, [transcript]);

  const teardown = useCallback(async (next: Status) => {
    activeRef.current = false;
    const connection = connectionRef.current;
    const channel = channelRef.current;
    const agentId = agentIdRef.current;
    connectionRef.current = null;
    channelRef.current = null;
    agentIdRef.current = null;

    if (connection) await connection.leave().catch(() => {});
    if (channel) {
      // Stop the agent so it is not billed while nobody is listening.
      await fetch("/api/agora/session", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, agentId }),
      }).catch(() => {});
    }
    if (speechEndTimer.current) {
      clearTimeout(speechEndTimer.current);
      speechEndTimer.current = null;
    }
    setMicLevel(0);
    setHearing(false);
    setAwaitingReply(false);
    setStatus(next);
  }, []);

  // Always release the mic and stop the agent when the panel goes away.
  useEffect(() => {
    return () => {
      void teardown("ended");
    };
  }, [teardown]);

  // Changing language mid-session would leave the agent on the old ASR locale,
  // so end the session and let the farmer start again in the new language.
  useEffect(() => {
    if (activeRef.current) void teardown("ended");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // Poll the transcript the LLM endpoint records for this channel.
  useEffect(() => {
    if (status !== "listening" && status !== "speaking" && status !== "processing") return;
    const timer = setInterval(async () => {
      const channel = channelRef.current;
      if (!channel || !activeRef.current) return;
      try {
        const res = await fetch(
          `/api/agora/transcript?channel=${encodeURIComponent(channel)}&since=${cursorRef.current}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as { turns?: TranscriptTurn[] };
        const turns = data.turns ?? [];
        if (!turns.length) return;
        cursorRef.current = turns[turns.length - 1].at;
        setTranscript((prev) => [...prev, ...turns]);
        // Their words are on screen — the "did it hear me?" question is answered.
        if (turns.some((t) => t.role === "farmer")) setAwaitingReply(false);
      } catch {
        // A dropped poll is harmless — the next tick catches up.
      }
    }, TRANSCRIPT_POLL_MS);
    return () => clearInterval(timer);
  }, [status]);

  const start = useCallback(async () => {
    setError(null);
    setTranscript([]);
    cursorRef.current = 0;
    setStatus("connecting");

    let session: SessionResponse;
    try {
      const res = await fetch("/api/agora/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang }),
      });
      session = (await res.json()) as SessionResponse;
      if (!res.ok || !session.agentStarted) {
        const reason = session.reason ?? "unavailable";
        setStatus("error");
        setError(
          reason === "agent_not_configured"
            ? "Live voice is not configured on this deployment yet."
            : "The voice agent could not start. Please try again in a moment.",
        );
        onUnavailable?.(reason);
        return;
      }
    } catch {
      setStatus("error");
      setError("Could not reach the voice service. Check your connection and try again.");
      onUnavailable?.("network");
      return;
    }

    if (!session.appId || !session.channel || !session.token || session.uid == null) {
      setStatus("error");
      setError("The voice service returned an incomplete session.");
      onUnavailable?.("incomplete_session");
      return;
    }

    channelRef.current = session.channel;
    agentIdRef.current = session.agentId ?? null;

    try {
      const connection = await joinVoiceChannel(
        {
          appId: session.appId,
          channel: session.channel,
          uid: session.uid,
          token: session.token,
        },
        {
          onAgentAudio: () => {
            if (!activeRef.current) return;
            setAwaitingReply(false);
            setStatus("speaking");
          },
          onAgentGone: () => {
            if (!activeRef.current) return;
            setAwaitingReply(false);
            setStatus("listening");
          },
          onMicLevel: (level) => {
            if (!activeRef.current) return;
            setMicLevel(level);
            setPeakLevel((p) => (level > p ? level : p));

            if (level > SPEAKING_LEVEL) {
              setHearing(true);
              // Talking while the agent has the floor is an interruption — show
              // it immediately so the barge-in feels acknowledged.
              setStatus("listening");
              if (speechEndTimer.current) clearTimeout(speechEndTimer.current);
              speechEndTimer.current = setTimeout(() => {
                if (!activeRef.current) return;
                // They stopped talking: we have a complete utterance and are now
                // waiting on the reply.
                setHearing(false);
                setAwaitingReply(true);
                setStatus("processing");
              }, SPEECH_END_MS);
            }
          },
          onAgentLevel: (level) => {
            if (activeRef.current && level > 3) setStatus("speaking");
          },
          onDisconnected: () => {
            if (activeRef.current) setStatus("processing");
          },
        },
      );
      connectionRef.current = connection;
      activeRef.current = true;
      setMuted(false);
      setStatus("listening");
    } catch (err) {
      await teardown("error");
      if (err instanceof MicrophoneError) {
        setError(
          "Microphone unavailable. Allow microphone access in your browser and start again.",
        );
      } else {
        console.error("agora join failed:", err instanceof Error ? err.message : err);
        setError("Could not join the voice channel. Please try again.");
      }
      setStatus("error");
    }
  }, [lang, onUnavailable, teardown]);

  const toggleMute = useCallback(async () => {
    const connection = connectionRef.current;
    if (!connection) return;
    const next = !muted;
    setMuted(next);
    await connection.setMuted(next).catch(() => setMuted(!next));
  }, [muted]);

  const live = status === "listening" || status === "speaking" || status === "processing";

  return (
    <div className="mt-4 rounded-xl bg-white border border-forest/15 p-4 rise">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs font-semibold text-ink-soft flex items-center gap-1.5">
          <Radio size={14} className="text-turmeric shrink-0" aria-hidden />
          Voice assistant — live on Agora
        </div>
        <div className="flex items-center gap-1.5 text-xs text-ink-soft">
          <span
            className={`inline-block w-2 h-2 rounded-full ${STATUS_DOT[status]}`}
            aria-hidden
          />
          <span aria-live="polite">{STATUS_LABEL[status]}</span>
        </div>
      </div>

      {!live && (
        <button
          onClick={start}
          disabled={status === "connecting"}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-4 font-semibold text-base bg-turmeric text-white hover:bg-turmeric/90 transition disabled:opacity-60"
        >
          {status === "connecting" ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden /> Connecting…
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" aria-hidden />{" "}
              {status === "idle" ? "Start voice session" : "Start again"}
            </>
          )}
        </button>
      )}

      {live && (
        <>
          {/* The "am I being heard?" panel. Everything here is driven by Agora's
              own volume indicator, so it cannot show green unless audio is
              genuinely reaching the channel. */}
          <div
            className={`rounded-xl border px-3 py-2.5 mb-3 transition-colors ${
              muted
                ? "border-clay/40 bg-clay/5"
                : hearing
                  ? "border-leaf bg-leaf-mist/70"
                  : status === "speaking"
                    ? "border-forest/30 bg-forest/5"
                    : "border-forest/15 bg-paper"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                {muted ? (
                  <>
                    <MicOff size={13} className="text-clay shrink-0" aria-hidden />
                    <span className="text-clay">Muted — KisanVaani cannot hear you</span>
                  </>
                ) : hearing ? (
                  <>
                    <Mic size={13} className="text-leaf shrink-0" aria-hidden />
                    <span className="text-forest">Hearing you…</span>
                  </>
                ) : awaitingReply ? (
                  <>
                    <Loader2 size={13} className="text-turmeric shrink-0 animate-spin" aria-hidden />
                    <span className="text-ink">Got that — thinking…</span>
                  </>
                ) : status === "speaking" ? (
                  <>
                    <Radio size={13} className="text-forest shrink-0" aria-hidden />
                    <span className="text-forest">KisanVaani is speaking</span>
                  </>
                ) : (
                  <>
                    <Mic size={13} className="text-ink-soft shrink-0" aria-hidden />
                    <span className="text-ink-soft">Listening — go ahead and speak</span>
                  </>
                )}
              </div>
              {status === "speaking" && !muted && (
                <span className="text-[10px] text-ink-soft whitespace-nowrap">
                  speak to interrupt
                </span>
              )}
            </div>

            {/* Segmented meter — moves visibly with the voice, so silence and
                a dead microphone look different. */}
            <div className="flex items-center gap-[3px]" aria-hidden>
              {Array.from({ length: 16 }).map((_, i) => {
                const lit = !muted && micLevel * 2 >= (i + 1) * (100 / 16);
                return (
                  <span
                    key={i}
                    className={`h-2.5 flex-1 rounded-[2px] transition-colors duration-100 ${
                      lit ? (i > 11 ? "bg-turmeric" : "bg-leaf") : "bg-forest/10"
                    }`}
                  />
                );
              })}
            </div>
            <div
              className="sr-only"
              aria-live="polite"
            >
              {muted
                ? "Microphone muted"
                : hearing
                  ? "Hearing you"
                  : awaitingReply
                    ? "Processing what you said"
                    : status === "speaking"
                      ? "KisanVaani is speaking"
                      : "Listening"}
            </div>
            {peakLevel === 0 && !muted && (
              <div className="text-[10px] text-ink-soft mt-1.5">
                No sound detected yet — speak normally; the bar above should move.
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={toggleMute}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-medium transition ${
                muted ? "bg-clay text-white" : "bg-leaf-mist text-forest hover:bg-leaf/20"
              }`}
            >
              {muted ? (
                <>
                  <MicOff size={15} aria-hidden /> Unmute
                </>
              ) : (
                <>
                  <Mic size={15} aria-hidden /> Mute
                </>
              )}
            </button>
            <button
              onClick={() => void teardown("ended")}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition"
            >
              <PhoneOff size={15} aria-hidden /> End call
            </button>
          </div>
        </>
      )}

      {error && (
        <div className="mt-3 flex items-start gap-1.5 text-xs text-clay">
          <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {(transcript.length > 0 || live) && (
        <div className="mt-4">
          <div className="text-xs font-semibold text-ink-soft mb-2">Transcript</div>
          <div
            ref={scrollRef}
            className="max-h-56 overflow-y-auto space-y-2 rounded-lg bg-paper border border-forest/10 p-3"
          >
            {transcript.length === 0 && (
              <div className="text-xs text-ink-soft text-center py-4">
                Speak your crop problem — you can interrupt KisanVaani at any time.
              </div>
            )}
            {transcript.map((turn) => (
              <div
                key={`${turn.at}-${turn.role}`}
                className={`rise max-w-[92%] rounded-lg px-2.5 py-1.5 text-[13px] leading-snug ${
                  turn.role === "advisor"
                    ? "bg-white text-ink border border-forest/10"
                    : "bg-forest text-paper ml-auto"
                }`}
              >
                <div
                  className={`text-[9px] font-semibold mb-0.5 ${
                    turn.role === "advisor" ? "text-leaf" : "text-paper/70"
                  }`}
                >
                  {turn.role === "advisor" ? "KISANVAANI" : "FARMER"}
                </div>
                {turn.text}
              </div>
            ))}

            {/* Live placeholder for the turn in flight. Appears the moment the
                farmer starts talking, so the transcript reacts immediately
                instead of only after the server round-trip. */}
            {(hearing || awaitingReply) && (
              <div className="rise max-w-[92%] rounded-lg px-2.5 py-1.5 text-[13px] bg-forest/80 text-paper ml-auto">
                <div className="text-[9px] font-semibold mb-0.5 text-paper/70">FARMER</div>
                <span className="inline-flex items-center gap-1.5">
                  {hearing ? "speaking" : "transcribing"}
                  <span className="inline-flex gap-0.5" aria-hidden>
                    <span className="w-1 h-1 rounded-full bg-paper/80 animate-bounce [animation-delay:0ms]" />
                    <span className="w-1 h-1 rounded-full bg-paper/80 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1 h-1 rounded-full bg-paper/80 animate-bounce [animation-delay:300ms]" />
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="text-[11px] text-ink-soft mt-2">
        Real-time audio runs over Agora; the advisory itself comes from the same KisanVaani
        pipeline that answers the phone line and SMS.
      </div>
    </div>
  );
}

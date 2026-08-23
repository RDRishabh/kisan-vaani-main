// Advisory session state.
//
// Two layers over one mechanism:
//
//  * getAdvisorySession / saveAdvisorySession — the original synchronous
//    in-memory store, keyed by sender phone number. Still used by the SMS and
//    WhatsApp webhooks, whose turns are short and tolerate a cold start.
//
//  * loadVoiceSession / saveVoiceSession — the same shape, keyed by
//    "<provider>:<callId>", persisted to Postgres when DATABASE_URL is set so a
//    Vobiz call or Agora conversation survives Vercel moving the request to a
//    different serverless instance mid-session. Falls back to the same in-memory
//    map when there is no database, exactly like the rest of lib/db.ts.

import type { AdvisoryMessage, AdvisoryPhase } from "@/lib/advisory-flow";
import type { MandiContext } from "@/lib/mandi-flow";
import { ensureSchema, getDb } from "@/lib/db";

export type AdvisorySession = {
  history: AdvisoryMessage[];
  options?: string[];
  phase?: AdvisoryPhase;
  lang: string;
  lastAnswer?: string;
  mandi?: MandiContext;
  updatedAt: number;
};

const SESSION_TTL_MS = 30 * 60 * 1000;

// Pinned to globalThis rather than module scope. Next.js gives each route its
// own module instance (always in dev with HMR, and after a bundle split in
// production), so a plain `const map` is not shared between, say, the SMS
// webhook and the WhatsApp webhook — or between /api/agora/llm and
// /api/agora/transcript. globalThis is per process, which is the scope these
// stores actually mean. It is still per instance: DATABASE_URL is what makes a
// session survive Vercel routing the next request elsewhere.
type SessionStores = {
  advisory: Map<string, AdvisorySession>;
  voice: Map<string, VoiceSession>;
};

const globalForSessions = globalThis as typeof globalThis & {
  __kvSessionStores?: SessionStores;
};

const stores: SessionStores = (globalForSessions.__kvSessionStores ??= {
  advisory: new Map(),
  voice: new Map(),
});

const sessions = stores.advisory;

function purgeStale(): void {
  const cutoff = Date.now() - SESSION_TTL_MS;
  for (const [key, session] of sessions) {
    if (session.updatedAt < cutoff) sessions.delete(key);
  }
}

export function getAdvisorySession(phone: string): AdvisorySession | null {
  purgeStale();
  const session = sessions.get(phone);
  if (!session) return null;
  if (Date.now() - session.updatedAt > SESSION_TTL_MS) {
    sessions.delete(phone);
    return null;
  }
  return session;
}

export function saveAdvisorySession(phone: string, session: Omit<AdvisorySession, "updatedAt">): void {
  sessions.set(phone, { ...session, updatedAt: Date.now() });
}

export function clearAdvisorySession(phone: string): void {
  sessions.delete(phone);
}

// ---------------------------------------------------------------------------
// Voice sessions — durable across serverless instances
// ---------------------------------------------------------------------------

export type VoiceProviderId = "vobiz" | "agora" | "twilio" | "web";

/** One line of the live transcript shown in /demo. */
export type TranscriptTurn = {
  role: "farmer" | "advisor";
  text: string;
  /** Epoch ms — the client uses it as a cursor when polling. */
  at: number;
};

/** Keep the transcript bounded; a long session must not grow the session row. */
export const MAX_TRANSCRIPT_TURNS = 40;

export function appendTranscript(
  existing: TranscriptTurn[] | undefined,
  turns: TranscriptTurn[],
): TranscriptTurn[] {
  return [...(existing ?? []), ...turns].slice(-MAX_TRANSCRIPT_TURNS);
}

/** One live voice conversation. `state` carries the advisory machine's context. */
export type VoiceSession = {
  callId: string;
  provider: VoiceProviderId;
  /** E.164 caller for telephony; null for browser RTC sessions. */
  callerPhone: string | null;
  lang: string;
  /** Menu branch the caller is in: advisory | mandi | weather | menu. */
  currentIntent: string;
  /** Advisory state machine phase — doubles as `current_step`. */
  currentStep: AdvisoryPhase | "menu" | null;
  state: {
    history: AdvisoryMessage[];
    options?: string[];
    mandi?: MandiContext;
    lastAnswer?: string;
    /** Turns taken — used to cap runaway calls. */
    turns?: number;
    /**
     * Rolling transcript for the /demo panel. Agora's own transcript toolkit
     * needs RTM plus an extra client module; our LLM endpoint already sees both
     * the recognised utterance and the reply, so the UI reads them from here.
     */
    transcript?: TranscriptTurn[];
  };
  createdAt: number;
  updatedAt: number;
};

export type VoiceSessionPatch = Omit<VoiceSession, "createdAt" | "updatedAt">;

function sessionKey(provider: VoiceProviderId, callId: string): string {
  return `${provider}:${callId}`;
}

let voiceSchemaReady: Promise<void> | null = null;

function ensureVoiceSchema(): Promise<void> {
  const sql = getDb();
  if (!sql) return Promise.resolve();
  if (!voiceSchemaReady) {
    voiceSchemaReady = (async () => {
      await ensureSchema();
      await sql`CREATE TABLE IF NOT EXISTS kv_voice_sessions (
        call_id text PRIMARY KEY,
        provider text NOT NULL,
        caller_phone text,
        language text,
        current_intent text,
        current_step text,
        session_state jsonb NOT NULL DEFAULT '{}'::jsonb,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      )`;
    })().catch((err) => {
      voiceSchemaReady = null; // let the next request retry
      throw err;
    });
  }
  return voiceSchemaReady;
}

// Voice sessions get their own map rather than being squeezed into the legacy
// AdvisorySession shape: that shape has no room for `transcript` or `turns`, and
// silently dropping them would break the /demo transcript and the turn cap on
// every deployment without DATABASE_URL.
const voiceSessions = stores.voice;

function purgeStaleVoice(): void {
  const cutoff = Date.now() - SESSION_TTL_MS;
  for (const [key, session] of voiceSessions) {
    if (session.updatedAt < cutoff) voiceSessions.delete(key);
  }
}

function memoryFallback(provider: VoiceProviderId, callId: string): VoiceSession | null {
  purgeStaleVoice();
  const session = voiceSessions.get(sessionKey(provider, callId));
  if (!session) return null;
  if (Date.now() - session.updatedAt > SESSION_TTL_MS) {
    voiceSessions.delete(sessionKey(provider, callId));
    return null;
  }
  return session;
}

/**
 * Read a voice session. Never throws — a database outage degrades to the
 * in-memory copy so the caller still hears a sensible prompt.
 */
export async function loadVoiceSession(
  provider: VoiceProviderId,
  callId: string,
): Promise<VoiceSession | null> {
  const sql = getDb();
  if (!sql) return memoryFallback(provider, callId);

  try {
    await ensureVoiceSchema();
    const rows = (await sql`
      SELECT * FROM kv_voice_sessions
      WHERE call_id = ${sessionKey(provider, callId)}
        AND updated_at > now() - interval '30 minutes'`) as Record<string, unknown>[];
    const row = rows[0];
    if (!row) return null;
    const state = (row.session_state ?? {}) as VoiceSession["state"];
    return {
      callId,
      provider: String(row.provider) as VoiceProviderId,
      callerPhone: row.caller_phone == null ? null : String(row.caller_phone),
      lang: String(row.language ?? "hi"),
      currentIntent: String(row.current_intent ?? "advisory"),
      currentStep: (row.current_step ?? null) as VoiceSession["currentStep"],
      // A row written before `history` existed would leave it undefined.
      state: { ...state, history: state.history ?? [] },
      createdAt: new Date(String(row.created_at)).getTime(),
      updatedAt: new Date(String(row.updated_at)).getTime(),
    };
  } catch (err) {
    console.error("voice session load error:", err instanceof Error ? err.message : err);
    return memoryFallback(provider, callId);
  }
}

/**
 * Upsert a voice session. Always writes the in-process copy first, so a database
 * outage (or no DATABASE_URL at all) still keeps the call coherent for as long as
 * requests land on this instance.
 */
export async function saveVoiceSession(session: VoiceSessionPatch): Promise<void> {
  const key = sessionKey(session.provider, session.callId);
  const now = Date.now();
  voiceSessions.set(key, {
    ...session,
    createdAt: voiceSessions.get(key)?.createdAt ?? now,
    updatedAt: now,
  });

  const sql = getDb();
  if (!sql) return;
  try {
    await ensureVoiceSchema();
    await sql`
      INSERT INTO kv_voice_sessions
        (call_id, provider, caller_phone, language, current_intent, current_step, session_state, updated_at)
      VALUES
        (${key}, ${session.provider}, ${session.callerPhone}, ${session.lang},
         ${session.currentIntent}, ${session.currentStep},
         ${JSON.stringify(session.state)}::jsonb, now())
      ON CONFLICT (call_id) DO UPDATE SET
        caller_phone = EXCLUDED.caller_phone,
        language = EXCLUDED.language,
        current_intent = EXCLUDED.current_intent,
        current_step = EXCLUDED.current_step,
        session_state = EXCLUDED.session_state,
        updated_at = now()`;
  } catch (err) {
    console.error("voice session save error:", err instanceof Error ? err.message : err);
  }
}

export async function endVoiceSession(provider: VoiceProviderId, callId: string): Promise<void> {
  const key = sessionKey(provider, callId);
  voiceSessions.delete(key);
  const sql = getDb();
  if (!sql) return;
  try {
    await ensureVoiceSchema();
    await sql`DELETE FROM kv_voice_sessions WHERE call_id = ${key}`;
  } catch (err) {
    console.error("voice session end error:", err instanceof Error ? err.message : err);
  }
}

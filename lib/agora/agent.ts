// Agora Conversational AI Engine v2 client.
//
//   start  POST {AGORA_API_BASE}/{appId}/join
//   stop   POST {AGORA_API_BASE}/{appId}/agents/{agentId}/leave
//   auth   Authorization: Basic base64(customer_id:customer_secret)
//
// The agent is configured to speak to KisanVaani's own LLM endpoint
// (/api/agora/llm), which is an OpenAI-compatible facade over the existing
// advisory pipeline. That is deliberate: the agricultural reasoning stays in
// runAdvisoryTurn() and is never duplicated into the RTC layer. Agora supplies
// ASR, TTS, turn detection and interruption; KisanVaani supplies the answers.

import { createHmac } from "node:crypto";
import { getAdvisoryCopy, resolveCatalogLang } from "@/lib/advisory-i18n";
import {
  AGENT_RTC_UID,
  AGORA_API_BASE,
  agoraAppId,
  agoraRestAuthHeader,
  sarvamApiKey,
  sarvamLocale,
  sarvamSpeaker,
} from "@/lib/agora/config";

export type StartAgentParams = {
  channel: string;
  /** RTC token scoped to `channel` and the agent's uid. */
  token: string;
  /** UID of the farmer's browser client — the agent listens to this one. */
  listenerUid: number;
  lang: string;
  /** Absolute origin Agora will call back for LLM completions. */
  baseUrl: string;
};

export type StartAgentResult =
  | { ok: true; agentId: string; status: string }
  | { ok: false; error: string; status?: number };

/**
 * Shared secret Agora presents to /api/agora/llm as its api_key, so our LLM
 * endpoint is not open to the internet. Derived from the App Certificate when
 * AGORA_LLM_SECRET is not set, so there is one less variable to configure.
 */
export function llmSharedSecret(): string {
  const explicit = process.env.AGORA_LLM_SECRET;
  if (explicit) return explicit;
  const certificate = process.env.AGORA_APP_CERTIFICATE ?? "";
  return createHmac("sha256", certificate).update("kisanvaani-agora-llm").digest("base64url");
}

/** Agent name must be unique per running agent; channel is already unique. */
function agentName(channel: string): string {
  return `kisanvaani-${channel}`.slice(0, 64);
}

export async function startAgent(params: StartAgentParams): Promise<StartAgentResult> {
  const appId = agoraAppId();
  const auth = agoraRestAuthHeader();
  const sarvamKey = sarvamApiKey();

  if (!appId || !auth) return { ok: false, error: "agora agent not configured" };
  if (!sarvamKey) return { ok: false, error: "speech vendor not configured" };

  const lang = resolveCatalogLang(params.lang === "auto" ? "hi" : params.lang);
  const copy = getAdvisoryCopy(lang);
  const locale = sarvamLocale(params.lang);

  // The LLM URL carries the channel and language so /api/agora/llm can restore
  // the right session without Agora having to model any of our state.
  const llmQs = new URLSearchParams({ channel: params.channel, lang: params.lang });
  const llmUrl = `${params.baseUrl}/api/agora/llm?${llmQs.toString()}`;

  const body = {
    name: agentName(params.channel),
    properties: {
      channel: params.channel,
      token: params.token,
      agent_rtc_uid: AGENT_RTC_UID,
      remote_rtc_uids: [String(params.listenerUid)],
      idle_timeout: 60,
      advanced_features: { enable_rtm: false },
      asr: {
        vendor: "sarvam",
        language: locale,
        params: { api_key: sarvamKey, language: locale },
      },
      tts: {
        vendor: "sarvam",
        params: {
          api_subscription_key: sarvamKey,
          speaker: sarvamSpeaker(),
          target_language_code: locale,
          pace: 0.95, // slightly unhurried — this line is for farmers on a call
          sample_rate: 24000,
        },
      },
      llm: {
        url: llmUrl,
        api_key: llmSharedSecret(),
        // KisanVaani owns the agronomy prompt inside runAdvisoryTurn(); this
        // system message exists only so the request is well-formed.
        system_messages: [
          {
            role: "system",
            content:
              "You are KisanVaani, an Indian crop advisory helpline. The backend performs all agricultural reasoning.",
          },
        ],
        max_history: 24,
        input_modalities: ["text"],
        output_modalities: ["text"],
        greeting_message: copy.voiceGreeting,
        failure_message: copy.voiceFailure,
        params: { model: "kisanvaani-advisory" },
      },
      // Interruption disabled to prevent ambient background noise from cutting off speech
      // Barge-in. This MUST stay enabled: with it off the engine ignores the
      // farmer until the agent has finished its whole reply, which on a 60-word
      // agronomy answer means talking over them for ~20 seconds.
      interruption: { enable: true, mode: "start_of_speech" },
      turn_detection: {
        mode: "default",
        config: {
          start_of_speech: { mode: "vad" },
          end_of_speech: {
            mode: "semantic",
            // 1800ms felt like the agent had not heard them. 700ms still lets a
            // farmer pause mid-sentence but responds far more promptly.
            silence_duration_ms: 700,
            max_duration_ms: 35000,
          },
        },
      },
      parameters: {
        silence_config: { timeout_ms: 25_000, action: "speak", content: copy.voiceSilenceNudge },
        enable_metrics: true,
        enable_error_message: true,
      },
      labels: { app: "kisanvaani", lang },
    },
  };

  try {
    const res = await fetch(`${AGORA_API_BASE}/${appId}/join`, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      agent_id?: string;
      status?: string;
      message?: string;
    };
    if (!res.ok || !json.agent_id) {
      // Log the status and Agora's own message; never the request body, which
      // carries the RTC token and the speech vendor key.
      console.error(
        JSON.stringify({
          at: "agora.startAgent",
          status: res.status,
          message: json.message ?? null,
        }),
      );
      return { ok: false, error: "could not start voice agent", status: res.status };
    }
    return { ok: true, agentId: json.agent_id, status: json.status ?? "RUNNING" };
  } catch (err) {
    console.error("agora startAgent error:", err instanceof Error ? err.message : err);
    return { ok: false, error: "voice agent unreachable" };
  }
}

export async function stopAgent(agentId: string): Promise<{ ok: boolean; error?: string }> {
  const appId = agoraAppId();
  const auth = agoraRestAuthHeader();
  if (!appId || !auth) return { ok: false, error: "agora agent not configured" };

  try {
    const res = await fetch(
      `${AGORA_API_BASE}/${appId}/agents/${encodeURIComponent(agentId)}/leave`,
      {
        method: "POST",
        headers: { Authorization: auth, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) {
      console.error(`agora stopAgent: HTTP ${res.status}`);
      // An agent that already exited returns non-200; the session is over either
      // way, so the caller should not treat this as a user-facing failure.
      return { ok: false, error: `agora responded ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("agora stopAgent error:", err instanceof Error ? err.message : err);
    return { ok: false, error: "voice agent unreachable" };
  }
}

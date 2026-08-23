// Agora voice session lifecycle.
//
//   POST   /api/agora/session   start a conversation: mint tokens, open a voice
//                               session row, start the Conversational AI agent
//   DELETE /api/agora/session   stop the agent and close the session
//
// The browser gets back only what it needs to join the channel. The agent's own
// token, the App Certificate and the speech vendor key stay on the server.

import { NextRequest, NextResponse } from "next/server";
import { startAgent, stopAgent } from "@/lib/agora/agent";
import {
  AGENT_RTC_UID,
  agentConfigured,
  newChannelName,
  rtcConfigured,
  sanitizeChannel,
} from "@/lib/agora/config";
import { mintRtcToken, newListenerUid } from "@/lib/agora/token";
import { getAdvisoryCopy, resolveCatalogLang } from "@/lib/advisory-i18n";
import { endVoiceSession, loadVoiceSession, saveVoiceSession } from "@/lib/advisory-session";
import { appBaseUrl } from "@/lib/mandi-flow";
import { logQuery } from "@/lib/db";

type StartBody = { lang?: string };
type StopBody = { channel?: string; agentId?: string };

export async function POST(req: NextRequest) {
  if (!rtcConfigured()) {
    return NextResponse.json({ error: "voice service not configured" }, { status: 503 });
  }

  let body: StartBody = {};
  try {
    body = (await req.json()) as StartBody;
  } catch {
    // Default to Hindi when no body is sent.
  }

  // "auto" is preserved for the advisory pipeline (Gemini detects the language),
  // but the speech vendor still needs a concrete recognition locale.
  const requestedLang = body.lang === "auto" ? "auto" : resolveCatalogLang(body.lang);
  const channel = sanitizeChannel(newChannelName());
  const listenerUid = newListenerUid();
  const baseUrl = appBaseUrl(req);

  let listenerToken: ReturnType<typeof mintRtcToken>;
  let agentToken: ReturnType<typeof mintRtcToken>;
  try {
    listenerToken = mintRtcToken({ channel, uid: listenerUid });
    agentToken = mintRtcToken({ channel, uid: Number(AGENT_RTC_UID) });
  } catch (err) {
    console.error("agora session token error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "could not issue voice token" }, { status: 503 });
  }

  // Open the session row before the agent starts, so the very first LLM callback
  // finds state waiting for it.
  await saveVoiceSession({
    callId: channel,
    provider: "agora",
    callerPhone: null,
    lang: requestedLang,
    currentIntent: "advisory",
    currentStep: null,
    state: { history: [], turns: 0 },
  });

  const copy = getAdvisoryCopy(requestedLang === "auto" ? "hi" : requestedLang);

  if (!agentConfigured()) {
    // RTC works but the agent cannot start (no REST credentials or no speech
    // vendor key). Tell the client plainly so /demo can fall back to its
    // existing browser-speech flow instead of showing a dead microphone.
    return NextResponse.json(
      {
        channel,
        appId: listenerToken.appId,
        uid: listenerUid,
        token: listenerToken.token,
        expiresAt: listenerToken.expiresAt,
        agentId: null,
        agentStarted: false,
        reason: "agent_not_configured",
        greeting: copy.voiceGreeting,
        lang: requestedLang,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const started = await startAgent({
    channel,
    token: agentToken.token,
    listenerUid,
    lang: requestedLang,
    baseUrl,
  });

  if (!started.ok) {
    await endVoiceSession("agora", channel);
    return NextResponse.json(
      {
        channel,
        agentStarted: false,
        reason: "agent_start_failed",
        // started.error is our own message, never Agora's raw payload.
        error: started.error,
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }

  logQuery({
    channel: "voice",
    lang: requestedLang,
    query: "[agora session started]",
    responseSource: "agora",
    provider: "agora",
    callId: channel,
  });

  return NextResponse.json(
    {
      channel,
      appId: listenerToken.appId,
      uid: listenerUid,
      token: listenerToken.token,
      expiresAt: listenerToken.expiresAt,
      agentId: started.agentId,
      agentStarted: true,
      agentUid: Number(AGENT_RTC_UID),
      greeting: copy.voiceGreeting,
      lang: requestedLang,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(req: NextRequest) {
  let body: StopBody = {};
  try {
    body = (await req.json()) as StopBody;
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const channel = body.channel ? sanitizeChannel(body.channel) : "";
  if (!channel) {
    return NextResponse.json({ error: "channel required" }, { status: 400 });
  }

  // Record the turn count before the session row goes away.
  const session = await loadVoiceSession("agora", channel);

  if (body.agentId) {
    // A failure here is not the farmer's problem — Agora also reaps idle agents.
    await stopAgent(body.agentId);
  }
  await endVoiceSession("agora", channel);

  logQuery({
    channel: "voice",
    lang: session?.lang,
    query: `[agora session ended after ${session?.state.turns ?? 0} turns]`,
    responseSource: "agora",
    provider: "agora",
    callId: channel,
  });

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}

// POST /api/agora/token — mint a short-lived RTC token for one browser client.
//
// The browser never sees AGORA_APP_CERTIFICATE. It sends a channel name (or asks
// for one) and receives only { appId, channel, uid, token, expiresAt }.

import { NextRequest, NextResponse } from "next/server";
import { mintRtcToken, newListenerUid } from "@/lib/agora/token";
import { newChannelName, rtcConfigured, sanitizeChannel } from "@/lib/agora/config";

type Body = { channel?: string; uid?: number; ttlSeconds?: number };

export async function POST(req: NextRequest) {
  if (!rtcConfigured()) {
    return NextResponse.json(
      { error: "voice service not configured" },
      { status: 503 },
    );
  }

  let body: Body = {};
  try {
    body = (await req.json()) as Body;
  } catch {
    // An empty body is valid — it means "give me a fresh channel".
  }

  const channel = body.channel ? sanitizeChannel(body.channel) : newChannelName();
  if (!channel) {
    return NextResponse.json({ error: "invalid channel name" }, { status: 400 });
  }

  const uid =
    Number.isInteger(body.uid) && (body.uid as number) > 0 ? (body.uid as number) : newListenerUid();

  const ttlSeconds =
    Number.isFinite(body.ttlSeconds) && (body.ttlSeconds as number) > 0
      ? Math.min(body.ttlSeconds as number, 86_400)
      : undefined;

  try {
    const minted = mintRtcToken({ channel, uid, ttlSeconds });
    return NextResponse.json(minted, {
      // A token is per-request and short-lived — never let it be cached.
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("agora token error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "could not issue voice token" }, { status: 503 });
  }
}

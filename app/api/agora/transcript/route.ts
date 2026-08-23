// GET /api/agora/transcript?channel=…&since=… — live transcript for /demo.
//
// Audio is real-time over Agora RTC; this endpoint only feeds the on-screen
// transcript panel. Turns are written by /api/agora/llm as each exchange
// completes, so no extra client module or Signaling channel is needed.
//
// `since` is the `at` cursor of the last turn the client already has.

import { NextRequest, NextResponse } from "next/server";
import { loadVoiceSession } from "@/lib/advisory-session";
import { sanitizeChannel } from "@/lib/agora/config";

export async function GET(req: NextRequest) {
  const channel = sanitizeChannel(req.nextUrl.searchParams.get("channel") ?? "");
  if (!channel) {
    return NextResponse.json({ error: "channel required" }, { status: 400 });
  }

  const sinceRaw = Number(req.nextUrl.searchParams.get("since") ?? 0);
  const since = Number.isFinite(sinceRaw) ? sinceRaw : 0;

  try {
    const session = await loadVoiceSession("agora", channel);
    if (!session) {
      // The session has ended or expired — not an error for a polling client.
      return NextResponse.json(
        { turns: [], ended: true },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    const turns = (session.state.transcript ?? []).filter((t) => t.at > since);
    return NextResponse.json(
      {
        turns,
        ended: false,
        lang: session.lang,
        intent: session.currentIntent,
        turnCount: session.state.turns ?? 0,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("agora transcript error:", err instanceof Error ? err.message : err);
    // Degrade to "nothing new" rather than breaking the panel.
    return NextResponse.json(
      { turns: [], ended: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}

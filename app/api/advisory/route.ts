// POST /api/advisory — one advisory turn for the browser demo and SMS simulator.
//
// The orchestration lives in lib/advisory-engine.ts so the Vobiz IVR webhook and
// the Agora Conversational AI agent run exactly the same pipeline. This route is
// only request parsing plus the JSON shape DemoClient already consumes.

import { NextRequest, NextResponse } from "next/server";
import { runAdvisoryStep } from "@/lib/advisory-engine";
import type { AdvisoryMessage, AdvisoryPhase } from "@/lib/advisory-flow";
import { appBaseUrl, type MandiContext } from "@/lib/mandi-flow";

type Body = {
  query?: string;
  lang?: string;
  channel?: "ivr" | "sms";
  history?: AdvisoryMessage[];
  phase?: AdvisoryPhase | null;
  options?: string[];
  skipFollowup?: boolean;
  mandi?: MandiContext | null;
};

export async function POST(req: NextRequest) {
  let parsed: Body;
  try {
    parsed = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  if (!parsed.query?.trim()) {
    return NextResponse.json({ error: "query required" }, { status: 400 });
  }

  try {
    const result = await runAdvisoryStep({
      query: parsed.query,
      lang: parsed.lang ?? "hi",
      channel: parsed.channel ?? "ivr",
      history: parsed.history ?? [],
      phase: parsed.phase ?? null,
      options: parsed.options,
      skipFollowup: parsed.skipFollowup ?? false,
      mandi: parsed.mandi ?? null,
      baseUrl: appBaseUrl(req),
      provider: "web",
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("advisory route error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "advisory unavailable" }, { status: 502 });
  }
}

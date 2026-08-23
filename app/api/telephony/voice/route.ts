// POST /api/telephony/voice — Twilio voice webhook (form-encoded TwiML IVR).
//
// This route had been overwritten with a copy of /api/voice (the browser audio
// endpoint), which made the Twilio number answer calls with JSON instead of
// TwiML. It is restored here on the shared IVR machine, so Twilio and Vobiz now
// run byte-for-byte the same menu, advisory, mandi and weather behaviour.
//
// ?step= drives the turn, exactly as before: absent = new call, "menu" = keypad
// or speech at a menu, "answer" = free speech.

import { NextResponse, type NextRequest } from "next/server";
import { handleIvrTurn, type IvrStep } from "@/lib/telephony/ivr";
import { formParams, telephonyBaseUrl, safeErrorPrompt } from "@/lib/telephony/provider";
import { twilioProvider } from "@/lib/telephony/twilio";
import { resolveCatalogLang } from "@/lib/advisory-i18n";

export const WEBHOOK_PATH = "/api/telephony/voice";

function stepOf(value: string | null): IvrStep {
  return value === "menu" || value === "answer" ? value : "greeting";
}

export async function POST(req: NextRequest) {
  const baseUrl = telephonyBaseUrl(req);
  const lang = req.nextUrl.searchParams.get("lang");

  let params: Record<string, string>;
  try {
    params = await formParams(req);
  } catch (err) {
    console.error("twilio voice body error:", err instanceof Error ? err.message : err);
    params = {};
  }

  if (!twilioProvider.validateSignature(req, params)) {
    console.error("twilio voice webhook rejected: signature mismatch");
    return twilioProvider.reject();
  }

  const event = twilioProvider.parseEvent(params);

  try {
    const turn = await handleIvrTurn({
      provider: "twilio",
      event,
      step: stepOf(req.nextUrl.searchParams.get("step")),
      baseUrl,
      webhookPath: WEBHOOK_PATH,
      lang,
    });
    return twilioProvider.render(turn, { baseUrl });
  } catch (err) {
    console.error(
      JSON.stringify({
        at: "twilio.voice",
        provider: "twilio",
        callId: event.callId,
        event: event.event,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    const prompt = safeErrorPrompt(resolveCatalogLang(lang));
    return twilioProvider.render({ prompts: [prompt], hangup: true }, { baseUrl });
  }
}

export function HEAD() {
  return new NextResponse(null, { status: 200 });
}

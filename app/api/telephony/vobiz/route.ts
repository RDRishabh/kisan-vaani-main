// POST /api/telephony/vobiz — Vobiz answer_url + Gather action webhook.
//
// Point a Vobiz application's answer_url at this route. Every turn of the call
// comes back here with ?step= telling us where the caller is:
//
//   (no step) → new call: greeting + main menu
//   ?step=menu   → a keypad press or speech at a menu
//   ?step=answer → free speech during advisory / mandi / weather
//
// The behaviour itself lives in lib/telephony/ivr.ts, which is provider-neutral;
// this route only validates the signature, normalizes the payload, and renders
// the resulting turn as VobizXML.

import { NextResponse, type NextRequest } from "next/server";
import { handleIvrTurn, type IvrStep } from "@/lib/telephony/ivr";
import { formParams, telephonyBaseUrl, safeErrorPrompt } from "@/lib/telephony/provider";
import { vobizProvider } from "@/lib/telephony/vobiz";
import { resolveCatalogLang } from "@/lib/advisory-i18n";

export const WEBHOOK_PATH = "/api/telephony/vobiz";

function stepOf(value: string | null): IvrStep {
  return value === "menu" || value === "answer" ? value : "greeting";
}

export async function POST(req: NextRequest) {
  if (!vobizProvider.validateSignature(req, {})) {
    console.error("vobiz webhook rejected: signature mismatch");
    return vobizProvider.reject();
  }

  const baseUrl = telephonyBaseUrl(req);
  const lang = req.nextUrl.searchParams.get("lang");

  let params: Record<string, string>;
  try {
    params = await formParams(req);
  } catch (err) {
    console.error("vobiz webhook body error:", err instanceof Error ? err.message : err);
    params = {};
  }

  const event = vobizProvider.parseEvent(params);
  const step = stepOf(req.nextUrl.searchParams.get("step"));

  console.log(
    `[VOBIZ-INBOUND] CallId=${event.callId} Step=${step} From=${event.from} Digits='${event.digits}' Speech='${event.speech}' Confidence=${event.speechConfidence} RawKeys=${Object.keys(params).join(",")}`,
  );

  try {
    const turn = await handleIvrTurn({
      provider: "vobiz",
      event,
      step,
      baseUrl,
      webhookPath: WEBHOOK_PATH,
      lang,
    });
    console.log(
      `[VOBIZ-OUTBOUND] CallId=${event.callId} Spoken="${turn.prompts[0]?.text?.slice(0, 80)}..." Hangup=${turn.hangup}`,
    );
    return vobizProvider.render(turn, { baseUrl });
  } catch (err) {
    // Structured diagnostics without credentials or caller PII beyond the call id.
    console.error(
      JSON.stringify({
        at: "vobiz.webhook",
        provider: "vobiz",
        callId: event.callId,
        event: event.event,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
    const prompt = safeErrorPrompt(resolveCatalogLang(lang));
    return vobizProvider.render({ prompts: [prompt], hangup: true }, { baseUrl });
  }
}

/**
 * Vobiz issues a GET when an application is configured with answer_method=GET.
 * Answer it identically so a misconfigured number still reaches a farmer.
 */
export async function GET(req: NextRequest) {
  return POST(req);
}

export function HEAD() {
  return new NextResponse(null, { status: 200 });
}

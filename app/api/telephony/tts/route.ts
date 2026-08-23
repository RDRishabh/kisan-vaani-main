// GET /api/telephony/tts — WAV audio for a Vobiz <Play> element.
//
// Vobiz <Speak> has no Indian-language voice, so IVR prompts are rendered here
// and played back as audio. The text is carried base64url-encoded in `t` and
// signed in `sig`; an unsigned or tampered request is rejected so this cannot be
// used as an open text-to-speech proxy.

import { NextRequest, NextResponse } from "next/server";
import { synthesizeWav, verifyTtsSignature } from "@/lib/telephony/tts";
import { resolveCatalogLang } from "@/lib/advisory-i18n";

/** Prompts repeat verbatim (press 0 to repeat), so let the CDN keep them. */
const CACHE_CONTROL = "public, max-age=86400, s-maxage=604800, immutable";

export async function GET(req: NextRequest) {
  const encoded = req.nextUrl.searchParams.get("t") ?? "";
  const signature = req.nextUrl.searchParams.get("sig") ?? "";
  const lang = resolveCatalogLang(req.nextUrl.searchParams.get("lang"));

  if (!encoded || !signature) {
    return NextResponse.json({ error: "missing parameters" }, { status: 400 });
  }
  if (!verifyTtsSignature(`${lang}.${encoded}`, signature)) {
    // Do not say whether it was the signature or the text that was wrong.
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let text: string;
  try {
    text = Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return NextResponse.json({ error: "invalid text encoding" }, { status: 400 });
  }
  if (!text.trim() || text.length > 1000) {
    return NextResponse.json({ error: "invalid text length" }, { status: 400 });
  }

  try {
    const wav = await synthesizeWav(text, lang);
    if (!wav) {
      // 503 rather than 500: the caller's provider treats it as a skippable
      // element and moves to the next verb instead of dropping the call.
      return NextResponse.json({ error: "speech synthesis unavailable" }, { status: 503 });
    }
    return new NextResponse(new Uint8Array(wav), {
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": String(wav.length),
        "Cache-Control": CACHE_CONTROL,
      },
    });
  } catch (err) {
    console.error("telephony tts route error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "speech synthesis failed" }, { status: 503 });
  }
}

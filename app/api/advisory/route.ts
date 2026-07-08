import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { generateContentResilient } from "@/lib/genai";
import { FALLBACK_ADVISORY, type Lang } from "@/lib/data";
import { LANG_NAME_FOR_PROMPT } from "@/lib/i18n-full";
import { logQuery } from "@/lib/db";

// Fallback advisories exist for hi/en/mr/te; every other language code degrades to Hindi.
function fallbackText(lang: string, channel: "ivr" | "sms"): string {
  const known: Lang = lang === "hi" || lang === "en" || lang === "mr" || lang === "te" ? lang : "hi";
  return FALLBACK_ADVISORY[known][channel];
}

export async function POST(req: NextRequest) {
  let parsed: { query?: string; lang?: string; channel?: "ivr" | "sms" };
  try {
    parsed = (await req.json()) as typeof parsed;
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  const { query = "", lang = "hi", channel = "ivr" } = parsed;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    logQuery({ channel: channel === "sms" ? "sms" : "call", lang, query, responseSource: "fallback" });
    return NextResponse.json({ text: fallbackText(lang, channel), source: "fallback" });
  }

  // CREATE Framework prompt for advisory generation
  const channelRules =
    channel === "sms"
      ? `[TYPE OF OUTPUT]
This reply will be delivered as an SMS to a basic feature phone (no internet, no apps).
- Format: Plain text only. No markdown, no bullet points, no emojis except at most one ⚠️.
- Length: Maximum 300 characters total (strict — SMS segment limit for Devanagari/Indic scripts).
- Script: Use the native script of the language (e.g., Devanagari for Hindi, Telugu script for Telugu).
- Structure: Problem identification → 1-2 concrete actions with EXACT dosages → Kisan Call Centre number 1800-180-1551.

[EXAMPLES]
Good SMS: "कपास: लीफ कर्ल वायरस संभव। सफेद मक्खी रोकें: पीला चिपचिपा कार्ड + नीम तेल 5ml/L शाम को छिड़कें। गंभीर: डायफेनथ्यूरॉन 1g/L। रोगी पौधे उखाड़ें। KVK: 1800-180-1551"
Bad SMS: "Your cotton crop may have a disease. Please consult an expert." (too vague, wrong language, no dosage, no helpline)`
      : `[TYPE OF OUTPUT]
This reply will be READ ALOUD over a phone call (IVR) to a farmer who may be illiterate and cannot read or write.
- Style: Spoken, warm, conversational — like a trusted village agriculture officer visiting the farmer's field.
- Length: 60-90 words. Use short, simple sentences. Avoid compound sentences.
- Numbers: Say dosages in words where natural (e.g., "पाँच मिलीलीटर प्रति लीटर" instead of "5ml/L").
- Format: No markdown, no lists, no bullet points, no symbols, no asterisks — pure speakable text only.
- Ending: Always close by reassuring the farmer they can call this number again anytime for more help.

[EXAMPLES]
Good IVR: "भाई, आपकी कपास में पत्ती मोड़क रोग लग रहा है। यह सफेद मक्खी से फैलता है। शाम को नीम का तेल पाँच मिलीलीटर प्रति लीटर पानी में मिलाकर छिड़काव करें। पीले चिपचिपे कार्ड भी लगाएँ। बीमार पौधे उखाड़कर जला दें। कभी भी दोबारा फ़ोन करें, हम हमेशा मदद को तैयार हैं।"
Bad IVR: "* Apply Neem oil 5ml/L\n* Use Diafenthiuron 1g/L\n* Remove infected plants" (uses lists, symbols, English, not conversational)`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const langName = LANG_NAME_FOR_PROMPT[lang] || LANG_NAME_FOR_PROMPT.hi;
    const result = await generateContentResilient(ai, {
      contents: `A farmer contacted the KisanVaani crop advisory line. Their message (may be shorthand SMS code like "KAPAS PILA PATTA" or a spoken sentence in an Indian language): "${query}"`,
      config: {
        systemInstruction: `[CHARACTER]
You are KisanVaani, a senior agricultural extension scientist at a Krishi Vigyan Kendra (KVK) in rural India. You have 20+ years of field experience advising smallholder farmers (1-5 acre holdings) across India's agro-climatic zones. You specialize in Integrated Pest Management (IPM), crop disease identification, and practical low-cost solutions. You speak the farmer's language fluently, using local crop names and familiar terminology. You are empathetic, patient, and never condescending — farmers trust you because you understand their constraints (limited budget, no smartphone, no nearby agri-shop for exotic chemicals).

[REQUEST]
Analyze the farmer's crop problem described below and provide an actionable advisory response. The farmer may describe symptoms in colloquial terms, use shorthand codes (e.g., "KAPAS PILA PATTA" means cotton yellow leaves), or speak in broken sentences. You must:
1. Identify the most likely crop problem (disease, pest, nutrient deficiency, or abiotic stress).
2. Recommend practical treatment — always prioritize IPM/organic solutions FIRST (neem oil, sticky traps, bio-agents), then chemical options with EXACT dosages (e.g., "नीम तेल 5ml/L", "मैंकोज़ेब 2g/L").
3. Include one preventive tip if space permits.

[ADJUSTMENTS]
- Respond ONLY in ${langName}. Never mix languages or switch to English mid-response.
- Never recommend banned or restricted pesticides without explicitly flagging them.
- Always include exact dosages — never say "apply some pesticide" or "spray medicine."
- If the farmer's problem is ambiguous, address the most common disease for that crop in that region and mention it could be something else.
- If the crop is not identifiable from the message, ask the farmer to describe it more clearly.
- Always mention the Kisan Call Centre helpline 1800-180-1551 for further assistance.

[EVALUATE]
Before finalizing your response, verify:
- Is the advice safe and appropriate for a smallholder farmer with limited resources?
- Are all dosages specific and actionable (not vague)?
- Is the language natural and free of technical jargon the farmer would not understand?
- Does it fit the channel constraints (SMS character limit or IVR spoken style)?
- Would a KVK scientist approve this advice as sound and practical?

${channelRules}`,
        temperature: 0.4,
      },
    });
    const text = result.text?.trim();
    if (!text) throw new Error("empty response");
    logQuery({ channel: channel === "sms" ? "sms" : "call", lang, query, responseSource: "gemini" });
    return NextResponse.json({ text, source: "gemini" });
  } catch (err) {
    console.error("advisory gemini error:", err instanceof Error ? err.message : err);
    logQuery({ channel: channel === "sms" ? "sms" : "call", lang, query, responseSource: "fallback" });
    return NextResponse.json({ text: fallbackText(lang, channel), source: "fallback" });
  }
}

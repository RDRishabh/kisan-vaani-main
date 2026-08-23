// Copy specific to the real-time voice agent (Agora Conversational AI).
//
// The IVR catalogue is written for a keypad menu ("press one", "after the beep").
// A live conversation needs different openers, so those three strings live here
// and merge into getAdvisoryCopy() the same way the mandi/weather and escalation
// catalogues do. Same 12 languages, no second language mapping.

import type { AdvisoryLangCode } from "@/lib/advisory-i18n";

/**
 * "After the beep" cues, as written in the IVR catalogue.
 *
 * The mandi and weather prompts are shared with the keypad IVR, where the cue is
 * correct. A live Agora conversation has no beep — the farmer just talks — so the
 * cue is stripped before the text reaches TTS. Listed verbatim per language
 * rather than pattern-matched, because the postposition differs in every script.
 */
const BEEP_CUES: Record<AdvisoryLangCode, string[]> = {
  hi: ["बीप के बाद"],
  en: ["after the beep,", "after the beep"],
  mr: ["बीप नंतर"],
  te: ["బీప్ తర్వాత"],
  ta: ["பீப் ஒலிக்குப் பிறகு"],
  kn: ["ಬೀಪ್ ನಂತರ"],
  ml: ["ബീപ്പിന് ശേഷം"],
  bn: ["বিপের পর"],
  gu: ["બીપ પછી"],
  pa: ["ਬੀਪ ਤੋਂ ਬਾਅਦ"],
  or: ["ବିପ୍ ପରେ"],
  as: ["বিপৰ পিছত"],
};

/** Remove the beep cue from a prompt that is about to be spoken on a live call. */
export function stripBeepCue(text: string, lang: AdvisoryLangCode): string {
  let out = text;
  for (const cue of BEEP_CUES[lang] ?? []) {
    // Case-insensitive for English; Indic scripts are caseless so this is a no-op.
    const escaped = cue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`${escaped}\\s*`, "giu"), "");
  }
  out = out.replace(/[ \t]{2,}/g, " ").trim();
  // English loses its sentence capital when the cue was the opening clause.
  if (lang === "en") {
    out = out.replace(
      /(^|[.!?]\s+)([a-z])/g,
      (_m, lead: string, ch: string) => lead + ch.toUpperCase(),
    );
  }
  return out;
}

export type VoiceAgentCopy = {
  /** Spoken by the agent the moment the farmer joins the channel. */
  voiceGreeting: string;
  /** Spoken when the LLM or a data source is unreachable mid-conversation. */
  voiceFailure: string;
  /** Spoken after a long silence, to check the farmer is still there. */
  voiceSilenceNudge: string;
};

export const VOICE_AGENT_I18N: Record<AdvisoryLangCode, VoiceAgentCopy> = {
  hi: {
    voiceGreeting:
      "नमस्ते, मैं किसानवाणी हूँ। बताइए, आपकी फसल में क्या समस्या है? आप मंडी भाव या मौसम भी पूछ सकते हैं।",
    voiceFailure: "माफ़ कीजिए, अभी जवाब नहीं बन पाया। कृपया अपनी बात दोबारा कहिए।",
    voiceSilenceNudge: "क्या आप सुन रहे हैं? अपनी फसल की समस्या बताइए।",
  },
  en: {
    voiceGreeting:
      "Namaste, this is KisanVaani. Tell me, what is the problem with your crop? You can also ask about mandi prices or the weather.",
    voiceFailure: "Sorry, I could not work that out just now. Please say that again.",
    voiceSilenceNudge: "Are you still there? Please tell me about your crop problem.",
  },
  mr: {
    voiceGreeting:
      "नमस्कार, मी किसानवाणी. सांगा, तुमच्या पिकात काय अडचण आहे? तुम्ही बाजारभाव किंवा हवामानही विचारू शकता.",
    voiceFailure: "माफ करा, आत्ता उत्तर तयार होऊ शकले नाही. कृपया पुन्हा सांगा.",
    voiceSilenceNudge: "तुम्ही ऐकत आहात का? तुमच्या पिकाची अडचण सांगा.",
  },
  te: {
    voiceGreeting:
      "నమస్తే, నేను కిసాన్‌వాణి. చెప్పండి, మీ పంటలో ఏమి సమస్య? మీరు మండి ధరలు లేదా వాతావరణం గురించి కూడా అడగవచ్చు.",
    voiceFailure: "క్షమించండి, ఇప్పుడు సమాధానం రాలేదు. దయచేసి మళ్లీ చెప్పండి.",
    voiceSilenceNudge: "మీరు వింటున్నారా? మీ పంట సమస్యను చెప్పండి.",
  },
  ta: {
    voiceGreeting:
      "வணக்கம், நான் கிசான்வாணி. சொல்லுங்கள், உங்கள் பயிரில் என்ன பிரச்சினை? சந்தை விலை அல்லது வானிலை பற்றியும் கேட்கலாம்.",
    voiceFailure: "மன்னிக்கவும், இப்போது பதில் கிடைக்கவில்லை. தயவுசெய்து மீண்டும் சொல்லுங்கள்.",
    voiceSilenceNudge: "நீங்கள் கேட்கிறீர்களா? உங்கள் பயிர் பிரச்சினையைச் சொல்லுங்கள்.",
  },
  kn: {
    voiceGreeting:
      "ನಮಸ್ಕಾರ, ನಾನು ಕಿಸಾನ್‌ವಾಣಿ. ಹೇಳಿ, ನಿಮ್ಮ ಬೆಳೆಯಲ್ಲಿ ಏನು ಸಮಸ್ಯೆ? ನೀವು ಮಂಡಿ ದರ ಅಥವಾ ಹವಾಮಾನವನ್ನೂ ಕೇಳಬಹುದು.",
    voiceFailure: "ಕ್ಷಮಿಸಿ, ಈಗ ಉತ್ತರ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ.",
    voiceSilenceNudge: "ನೀವು ಕೇಳುತ್ತಿದ್ದೀರಾ? ನಿಮ್ಮ ಬೆಳೆ ಸಮಸ್ಯೆಯನ್ನು ಹೇಳಿ.",
  },
  ml: {
    voiceGreeting:
      "നമസ്കാരം, ഞാൻ കിസാൻവാണി. പറയൂ, നിങ്ങളുടെ വിളയിൽ എന്താണ് പ്രശ്നം? മണ്ഡി വിലയോ കാലാവസ്ഥയോ ചോദിക്കാം.",
    voiceFailure: "ക്ഷമിക്കണം, ഇപ്പോൾ ഉത്തരം കിട്ടിയില്ല. ദയവായി ഒന്നുകൂടി പറയൂ.",
    voiceSilenceNudge: "നിങ്ങൾ കേൾക്കുന്നുണ്ടോ? നിങ്ങളുടെ വിളയുടെ പ്രശ്നം പറയൂ.",
  },
  bn: {
    voiceGreeting:
      "নমস্কার, আমি কিষানবাণী। বলুন, আপনার ফসলে কী সমস্যা? আপনি মান্ডির দাম বা আবহাওয়ার কথাও জিজ্ঞাসা করতে পারেন।",
    voiceFailure: "দুঃখিত, এখন উত্তর তৈরি হল না। অনুগ্রহ করে আবার বলুন।",
    voiceSilenceNudge: "আপনি কি শুনছেন? আপনার ফসলের সমস্যা বলুন।",
  },
  gu: {
    voiceGreeting:
      "નમસ્તે, હું કિસાનવાણી છું. કહો, તમારા પાકમાં શું સમસ્યા છે? તમે મંડી ભાવ કે હવામાન વિશે પણ પૂછી શકો છો.",
    voiceFailure: "માફ કરશો, અત્યારે જવાબ મળી શક્યો નહીં. કૃપા કરીને ફરી કહો.",
    voiceSilenceNudge: "તમે સાંભળી રહ્યા છો? તમારા પાકની સમસ્યા કહો.",
  },
  pa: {
    voiceGreeting:
      "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਕਿਸਾਨਵਾਣੀ ਹਾਂ। ਦੱਸੋ, ਤੁਹਾਡੀ ਫ਼ਸਲ ਵਿੱਚ ਕੀ ਸਮੱਸਿਆ ਹੈ? ਤੁਸੀਂ ਮੰਡੀ ਭਾਅ ਜਾਂ ਮੌਸਮ ਬਾਰੇ ਵੀ ਪੁੱਛ ਸਕਦੇ ਹੋ।",
    voiceFailure: "ਮਾਫ਼ ਕਰਨਾ, ਹੁਣੇ ਜਵਾਬ ਨਹੀਂ ਬਣ ਸਕਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਦੱਸੋ।",
    voiceSilenceNudge: "ਕੀ ਤੁਸੀਂ ਸੁਣ ਰਹੇ ਹੋ? ਆਪਣੀ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਦੱਸੋ।",
  },
  or: {
    voiceGreeting:
      "ନମସ୍କାର, ମୁଁ କିଷାନବାଣୀ। କୁହନ୍ତୁ, ଆପଣଙ୍କ ଫସଲରେ କ'ଣ ସମସ୍ୟା? ଆପଣ ମଣ୍ଡି ଦର କିମ୍ବା ପାଗ ବିଷୟରେ ମଧ୍ୟ ପଚାରି ପାରିବେ।",
    voiceFailure: "କ୍ଷମା କରନ୍ତୁ, ବର୍ତ୍ତମାନ ଉତ୍ତର ମିଳିଲା ନାହିଁ। ଦୟାକରି ପୁନର୍ବାର କୁହନ୍ତୁ।",
    voiceSilenceNudge: "ଆପଣ ଶୁଣୁଛନ୍ତି କି? ଆପଣଙ୍କ ଫସଲର ସମସ୍ୟା କୁହନ୍ତୁ।",
  },
  as: {
    voiceGreeting:
      "নমস্কাৰ, মই কিষাণবাণী। কওক, আপোনাৰ শস্যত কি সমস্যা? আপুনি মাণ্ডীৰ দাম বা বতৰৰ বিষয়েও সুধিব পাৰে।",
    voiceFailure: "ক্ষমা কৰিব, এতিয়া উত্তৰ ওলোৱা নাই। অনুগ্ৰহ কৰি পুনৰ কওক।",
    voiceSilenceNudge: "আপুনি শুনি আছেনে? আপোনাৰ শস্যৰ সমস্যা কওক।",
  },
};

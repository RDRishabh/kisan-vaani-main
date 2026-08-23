// Detect mandi-bhav / weather intents from free SMS or spoken text (pan-India helpline).

import { getAdvisoryCopy } from "@/lib/advisory-i18n";

const WEATHER_RE =
  /(?:weather|mausam|मौसम|tapmaan|तापमान|temperature|forecast|बारिश|barish|\brain\b|humidity|नमी|हवा\s*का\s*मूड)/iu;

const MANDI_RE =
  /(?:mandi|मंडी|bhav|भाव|market\s*price|mandibhav|मंडीभाव|आज\s*का\s*भाव|दर\s*क्या|price\s*of|भाव\s*बता)/iu;

// "Put me through to a person" — across the 12 supported languages plus the
// Latin shorthand farmers type on SMS. Deliberately narrow: it must not fire on
// "expert advice" style phrasing that Gemini can answer perfectly well.
// English: a "hand me over" verb within a short span of a "human" noun. Written
// as proximity rather than fixed phrases so "talk to an expert", "connect me
// with someone", and "put me through to a person" all match.
const ESCALATION_EN =
  /\b(?:talk|speak|connect|transfer|put\s+me|call\s+me\s+back)\b[^.?!।]{0,24}?\b(?:human|person|expert|officer|someone|agent|scientist|advisor|adviser|kvk)\b/iu;

// Indic phrasings, one clause per language, plus the Latin shorthand farmers
// type on SMS.
const ESCALATION_INDIC =
  /(?:baat\s*kar(?:a|wa|ni|na)|kisi\s*se\s*baat|insaan\s*se|expert\s*se|adhikari\s*se|बात\s*कर(?:ा|वा|नी|ना)|विशेषज्ञ\s*से|अधिकारी\s*से|वैज्ञानिक\s*से|कृषि\s*अधिकारी|तज्ज्ञा(?:शी|कडे)|నిపుణుడితో|అధికారితో|நிபுணரிடம்|அதிகாரியிடம்|ತಜ್ಞರೊಂದಿಗೆ|ಅಧಿಕಾರಿ(?:ಯೊಂದಿಗೆ|ಗೆ)|വിദഗ്ധനോട്|ഉദ്യോഗസ്ഥനോട്|বিশেষজ্ঞ(?:ের|ৰ)\s*(?:সঙ্গে|সৈতে)|નિષ્ણાત\s*સાથે|ਮਾਹਰ\s*ਨਾਲ|ବିଶେଷଜ୍ଞଙ୍କ\s*ସହ|kvk\s*(?:se|officer)|krishi\s*vigyan\s*kendra\s*se)/iu;

export function isWeatherIntent(text: string): boolean {
  return WEATHER_RE.test(text.trim());
}

/** True when the farmer is asking to be handed to a human, not for more advice. */
export function isEscalationIntent(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  return ESCALATION_EN.test(t) || ESCALATION_INDIC.test(t);
}

export function isMandiIntent(text: string): boolean {
  return MANDI_RE.test(text.trim());
}

/** Pull place name from messages like "Weather in Noida Nalgadha region". */
export function extractPlaceFromWeatherQuery(text: string): string | null {
  let t = text.trim();
  if (!t) return null;

  t = t.replace(
    /^(please|pls|kripaya|कृपया|tell\s+me|what(?:'s|\s+is)|mujhe|मुझे)\s+/iu,
    "",
  );
  t = t.replace(WEATHER_RE, " ");
  t = t.replace(
    /\b(in|at|for|of|about|around|near|ka|ki|ke|mein|में|का|की|के|region|area|jila|जिला|district|wether)\b/giu,
    " ",
  );
  t = t.replace(/[?!.]+/g, " ");
  t = t.replace(/\s+/g, " ").trim();

  if (t.length < 2) return null;
  // Drop trailing filler words
  t = t.replace(/\b(region|area|please|pls)$/iu, "").trim();
  return t.length >= 2 ? t : null;
}

export const SMS_ASK_WEATHER_DISTRICT =
  "मौसम जानने के लिए अपने जिले या शहर का नाम लिखकर भेजें (भारत का कोई भी स्थान)।";

export const IVR_ASK_WEATHER_DISTRICT =
  "मौसम सलाह — बीप के बाद अपने जिले या शहर का नाम बोलें। भारत का कोई भी स्थान चलता है।";

export function weatherAsk(channel: "sms" | "ivr", lang = "hi"): string {
  const copy = getAdvisoryCopy(lang);
  return channel === "sms" ? copy.smsAskWeather : copy.ivrAskWeather;
}

const DONE_RE =
  /(?:धन्यवाद|थैंक\s*यू|थैंक्यू|शुक्रिया|बस|बस\s*इतना\s*ही|कुछ\s*नहीं|हो\s*गया|कॉल\s*काट|bye|thank\s*you|thanks|done|exit|quit|stop|no\s*more|that(?:'s|\s+is)\s+all|nothing|theek\s*hai|theek\s*he|theek\s*dhanyavad|ok\s*thanks|dhanyavaad|shukriya|bas\s*itna)/iu;

export function isDoneIntent(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  return DONE_RE.test(t) || /^(?:3|done|bye|exit|stop)$/i.test(t);
}
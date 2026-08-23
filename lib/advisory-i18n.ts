// Localized IVR/SMS menus and canned strings for multi-turn crop advisory.
// Hindi is source of truth (must match lib/advisory-flow.ts until Task 2 migration).

import { LANGS_FULL } from "@/lib/i18n-full";
import { MANDI_WEATHER_I18N, type MandiWeatherCopy } from "@/lib/advisory-mandi-weather-i18n";
import { ESCALATION_I18N, type EscalationCopy } from "@/lib/advisory-escalation-i18n";
import { VOICE_AGENT_I18N, type VoiceAgentCopy } from "@/lib/advisory-voice-i18n";

export type AdvisoryLangCode =
  | "hi"
  | "en"
  | "mr"
  | "te"
  | "ta"
  | "kn"
  | "ml"
  | "bn"
  | "gu"
  | "pa"
  | "or"
  | "as";

export const ADVISORY_LANG_CODES = LANGS_FULL.map((l) => l.code) as AdvisoryLangCode[];

export function resolveCatalogLang(lang: string | undefined | null): AdvisoryLangCode {
  if (lang && (ADVISORY_LANG_CODES as string[]).includes(lang)) return lang as AdvisoryLangCode;
  return "hi";
}

/** Resolve session/catalog language from request lang + optional Auto detection. */
export function resolveEffectiveLang(
  requestLang: string,
  detected?: string | null,
): AdvisoryLangCode {
  if (requestLang === "auto" && detected) return resolveCatalogLang(detected);
  if (requestLang === "auto") return "hi";
  return resolveCatalogLang(requestLang);
}

export type AdvisoryCopy = {
  smsFollowupMenu: string;
  ivrFollowupMenu: string;
  offTopicRefusal: string;
  ivrRepeatHint: string;
  smsOtherOptionHint: string;
  ivrOtherOptionHint: string;
  smsAskFreeform: string;
  ivrAskFreeform: string;
  clarifyPrefix: string;
  smsAskWeather: string;
  ivrAskWeather: string;
  smsMandiAskDistrict: string;
  ivrMandiAskDistrict: string;
  askNextProblem: string;
  smsEmptyBody: string;
  thanksDone: string;
  askCropProblem: string;
  followupOptions: [string, string, string];
  digitWords: [string, string, string];
  smsClauseTemplate: string;
  ivrClauseTemplates: [string, string, string];
  clauseJoin: string;
} & MandiWeatherCopy &
  EscalationCopy &
  VoiceAgentCopy;

type AdvisoryCopyBase = Omit<
  AdvisoryCopy,
  keyof MandiWeatherCopy | keyof EscalationCopy | keyof VoiceAgentCopy
>;

const ADVISORY_CATALOG: Record<AdvisoryLangCode, AdvisoryCopyBase> = {
  hi: {
    smsFollowupMenu:
      "यदि और फसल की समस्या है, तो 1। मंडी भाव के लिए 2 या मंडी लिखें। मौसम के लिए मौसम और जगह लिखें। अभी के लिए बस, तो 3।",
    ivrFollowupMenu:
      "यदि आपके पास किसी और फसल की समस्या है, या कृषि से जुड़ा कुछ और जानना चाहते हैं, तो एक दबाएँ। मंडी भाव जानने के लिए दो दबाएँ। यदि अभी के लिए बस इतना ही, तो तीन दबाएँ। धन्यवाद।",
    offTopicRefusal:
      "यह हेल्पलाइन केवल खेती और फसलों से जुड़ी समस्याओं के लिए है। कृपया अपनी फसल, मिट्टी या खाद से संबंधित प्रश्न पूछें।",
    ivrRepeatHint: "दोहराने के लिए शून्य दबाएँ।",
    smsOtherOptionHint: "विकल्प मेल न खाएँ तो समस्या लिखकर भेजें।",
    ivrOtherOptionHint:
      "यदि इनमें से कोई विकल्प मेल नहीं खाता, तो नौ दबाएँ और अपनी समस्या बोलें।",
    smsAskFreeform: "ठीक है। अपनी फसल की समस्या लिखकर भेजें।",
    ivrAskFreeform: "ठीक है। बीप के बाद अपनी समस्या अपने शब्दों में बताएँ।",
    clarifyPrefix: "थोड़ा और समझने के लिए —",
    smsAskWeather:
      "मौसम जानने के लिए अपने जिले या शहर का नाम लिखकर भेजें (भारत का कोई भी स्थान)।",
    ivrAskWeather:
      "मौसम सलाह — बीप के बाद अपने जिले या शहर का नाम बोलें। भारत का कोई भी स्थान चलता है।",
    smsMandiAskDistrict:
      "मंडी भाव — पहले अपने जिले का नाम लिखकर भेजें (भारत का कोई भी जिला)।",
    ivrMandiAskDistrict: "मंडी भाव — पहले अपने जिले का नाम बताएँ। बीप के बाद जिला बोलें।",
    askNextProblem: "अपनी अगली फसल की समस्या बताएँ। बीप के बाद बोलें।",
    smsEmptyBody: "किसानवाणी: फसल का नाम और समस्या लिखकर भेजें। उदाहरण: KAPAS PILA PATTA",
    thanksDone: "किसानवाणी: धन्यवाद। कभी भी 1800-180-1551 पर कॉल करें।",
    askCropProblem: "अपनी फसल की समस्या या कृषि से जुड़ा प्रश्न लिखकर भेजें।",
    followupOptions: ["और फसल की समस्या या कृषि प्रश्न", "मंडी भाव", "अभी के लिए बस, धन्यवाद"],
    digitWords: ["एक", "दो", "तीन"],
    smsClauseTemplate: "यदि {label} है, तो {n}",
    ivrClauseTemplates: [
      "यदि {label} है, तो एक दबाएँ",
      "यदि {label} है, तो दो दबाएँ",
      "यदि {label} है, तो तीन दबाएँ",
    ],
    clauseJoin: "। ",
  },
  en: {
    smsFollowupMenu:
      "If you have another crop problem, reply 1. For mandi prices, reply 2 or type mandi. For weather, type weather and your place. If that is all for now, reply 3.",
    ivrFollowupMenu:
      "If you have another crop problem or farming question, press one. For mandi prices, press two. If that is all for now, press three. Thank you.",
    offTopicRefusal:
      "This helpline is only for farming and crops. Please ask about your crop, soil, or fertilizer.",
    ivrRepeatHint: "Press zero to repeat.",
    smsOtherOptionHint: "If the options don't match, write your problem and send.",
    ivrOtherOptionHint:
      "If none of these options match, press nine and describe your problem.",
    smsAskFreeform: "OK. Write and send your crop problem.",
    ivrAskFreeform: "OK. After the beep, describe your problem in your own words.",
    clarifyPrefix: "To understand a bit more —",
    smsAskWeather:
      "To know the weather, write and send your district or city name (any place in India).",
    ivrAskWeather:
      "Weather advisory — after the beep, say your district or city name. Any place in India works.",
    smsMandiAskDistrict:
      "Mandi prices — first write and send your district name (any district in India).",
    ivrMandiAskDistrict:
      "Mandi prices — first say your district name. After the beep, say the district.",
    askNextProblem: "Describe your next crop problem. Speak after the beep.",
    smsEmptyBody: "KisanVaani: Write the crop name and problem. Example: COTTON YELLOW LEAF",
    thanksDone: "KisanVaani: Thank you. Call 1800-180-1551 anytime.",
    askCropProblem: "Write and send your crop problem or a farming-related question.",
    followupOptions: [
      "Another crop problem or farming question",
      "Mandi prices",
      "That is all for now, thank you",
    ],
    digitWords: ["one", "two", "three"],
    smsClauseTemplate: "If {label}, reply {n}",
    ivrClauseTemplates: [
      "If {label}, press one",
      "If {label}, press two",
      "If {label}, press three",
    ],
    clauseJoin: ". ",
  },
  mr: {
    smsFollowupMenu:
      "आणखी पिकाची समस्या असेल तर 1। बाजारभावासाठी 2 किंवा mandi लिहा। हवामानासाठी weather आणि ठिकाण लिहा। आत्तासाठी फक्त, तर 3।",
    ivrFollowupMenu:
      "आणखी पिकाची समस्या किंवा शेतीशी संबंधित प्रश्न असेल तर एक दाबा। बाजारभावासाठी दोन दाबा। आत्तासाठी फक्त इतकेच, तर तीन दाबा। धन्यवाद।",
    offTopicRefusal:
      "ही हेल्पलाइन फक्त शेती आणि पिकांशी संबंधित समस्यांसाठी आहे। कृपया पिक, माती किंवा खताशी संबंधित प्रश्न विचारा।",
    ivrRepeatHint: "पुन्हा ऐकण्यासाठी शून्य दाबा।",
    smsOtherOptionHint: "पर्याय जुळले नाहीत तर समस्या लिहून पाठवा।",
    ivrOtherOptionHint:
      "यापैकी कोणताही पर्याय जुळत नसेल तर नऊ दाबा आणि तुमची समस्या सांगा।",
    smsAskFreeform: "ठीक आहे। तुमच्या पिकाची समस्या लिहून पाठवा।",
    ivrAskFreeform: "ठीक आहे। बीप नंतर तुमची समस्या तुमच्या शब्दांत सांगा।",
    clarifyPrefix: "थोडे अधिक समजण्यासाठी —",
    smsAskWeather:
      "हवामान जाणून घेण्यासाठी तुमच्या जिल्हा किंवा शहराचे नाव लिहून पाठवा (भारतातील कोणतेही ठिकाण)।",
    ivrAskWeather:
      "हवामान सल्ला — बीप नंतर तुमच्या जिल्हा किंवा शहराचे नाव सांगा। भारतातील कोणतेही ठिकाण चालेल।",
    smsMandiAskDistrict:
      "बाजारभाव — प्रथम तुमच्या जिल्ह्याचे नाव लिहून पाठवा (भारतातील कोणताही जिल्हा)।",
    ivrMandiAskDistrict:
      "बाजारभाव — प्रथम तुमच्या जिल्ह्याचे नाव सांगा। बीप नंतर जिल्हा सांगा।",
    askNextProblem: "तुमच्या पुढच्या पिकाची समस्या सांगा। बीप नंतर बोला।",
    smsEmptyBody: "किसानवाणी: पिकाचे नाव आणि समस्या लिहून पाठवा। उदाहरण: KAPUS PIVLA PANA",
    thanksDone: "किसानवाणी: धन्यवाद। कधीही 1800-180-1551 वर कॉल करा।",
    askCropProblem: "तुमच्या पिकाची समस्या किंवा शेतीशी संबंधित प्रश्न लिहून पाठवा।",
    followupOptions: ["आणखी पिकाची समस्या किंवा शेती प्रश्न", "बाजारभाव", "आत्तासाठी फक्त, धन्यवाद"],
    digitWords: ["एक", "दोन", "तीन"],
    smsClauseTemplate: "जर {label} असेल, तर {n}",
    ivrClauseTemplates: [
      "जर {label} असेल, तर एक दाबा",
      "जर {label} असेल, तर दोन दाबा",
      "जर {label} असेल, तर तीन दाबा",
    ],
    clauseJoin: "। ",
  },
  te: {
    smsFollowupMenu:
      "మరో పంట సమస్య ఉంటే 1। మండి ధరల కోసం 2 లేదా mandi అని రాయండి। వాతావరణం కోసం weather మరియు ప్రదేశం రాయండి। ఇప్పటికి సరిపోతే 3।",
    ivrFollowupMenu:
      "మరో పంట సమస్య లేదా వ్యవసాయ ప్రశ్న ఉంటే ఒకటి నొక్కండి। మండి ధరల కోసం రెండు నొక్కండి। ఇప్పటికి సరిపోతే మూడు నొక్కండి। ధన్యవాదాలు।",
    offTopicRefusal:
      "ఈ హెల్ప్‌లైన్ వ్యవసాయం మరియు పంటలకు మాత్రమే। దయచేసి మీ పంట, మట్టి లేదా ఎరువు గురించి అడగండి।",
    ivrRepeatHint: "మళ్లీ వినడానికి సున్నా నొక్కండి।",
    smsOtherOptionHint: "ఎంపికలు సరిపోకపోతే సమస్య రాసి పంపండి।",
    ivrOtherOptionHint:
      "ఈ ఎంపికలలో ఏదీ సరిపోకపోతే తొమ్మిది నొక్కి మీ సమస్య చెప్పండి।",
    smsAskFreeform: "సరే। మీ పంట సమస్య రాసి పంపండి।",
    ivrAskFreeform: "సరే। బీప్ తర్వాత మీ సమస్య మీ మాటల్లో చెప్పండి।",
    clarifyPrefix: "కొంచెం మరింత అర్థం చేసుకోవడానికి —",
    smsAskWeather:
      "వాతావరణం తెలుసుకోవడానికి మీ జిల్లా లేదా నగరం పేరు రాసి పంపండి (భారతదేశంలో ఏ ప్రదేశమైనా)।",
    ivrAskWeather:
      "వాతావరణ సలహా — బీప్ తర్వాత మీ జిల్లా లేదా నగరం పేరు చెప్పండి। భారతదేశంలో ఏ ప్రదేశమైనా సరిపోతుంది।",
    smsMandiAskDistrict:
      "మండి ధరలు — ముందుగా మీ జిల్లా పేరు రాసి పంపండి (భారతదేశంలో ఏ జిల్లా అయినా)।",
    ivrMandiAskDistrict:
      "మండి ధరలు — ముందుగా మీ జిల్లా పేరు చెప్పండి। బీప్ తర్వాత జిల్లా చెప్పండి।",
    askNextProblem: "మీ తదుపరి పంట సమస్య చెప్పండి। బీప్ తర్వాత మాట్లాడండి।",
    smsEmptyBody: "కిసాన్‌వాణి: పంట పేరు మరియు సమస్య రాయండి। ఉదాహరణ: PATTI PASUPU AKU",
    thanksDone: "కిసాన్‌వాణి: ధన్యవాదాలు। ఎప్పుడైనా 1800-180-1551 కు కాల్ చేయండి।",
    askCropProblem: "మీ పంట సమస్య లేదా వ్యవసాయ సంబంధిత ప్రశ్న రాసి పంపండి।",
    followupOptions: ["మరో పంట సమస్య లేదా వ్యవసాయ ప్రశ్న", "మండి ధరలు", "ఇప్పటికి సరిపోతుంది, ధన్యవాదాలు"],
    digitWords: ["ఒకటి", "రెండు", "మూడు"],
    smsClauseTemplate: "{label} అయితే, {n}",
    ivrClauseTemplates: [
      "{label} అయితే, ఒకటి నొక్కండి",
      "{label} అయితే, రెండు నొక్కండి",
      "{label} అయితే, మూడు నొక్కండి",
    ],
    clauseJoin: "। ",
  },
  ta: {
    smsFollowupMenu:
      "வேறு பயிர் பிரச்சனை இருந்தால் 1। மண்டி விலைக்கு 2 அல்லது mandi என்று எழுதுங்கள்। வானிலைக்கு weather மற்றும் இடம் எழுதுங்கள்। இப்போதைக்கு போதும் என்றால் 3।",
    ivrFollowupMenu:
      "வேறு பயிர் பிரச்சனை அல்லது விவசாய கேள்வி இருந்தால் ஒன்றை அழுத்தவும்। மண்டி விலைக்கு இரண்டை அழுத்தவும்। இப்போதைக்கு போதும் என்றால் மூன்றை அழுத்தவும்। நன்றி।",
    offTopicRefusal:
      "இந்த ஹெல்ப்லைன் விவசாயம் மற்றும் பயிர்களுக்கு மட்டுமே। உங்கள் பயிர், மண் அல்லது உரம் பற்றி கேளுங்கள்।",
    ivrRepeatHint: "மீண்டும் கேட்க பூஜ்ஜியத்தை அழுத்தவும்।",
    smsOtherOptionHint: "விருப்பங்கள் பொருந்தவில்லை என்றால் பிரச்சனையை எழுதி அனுப்புங்கள்।",
    ivrOtherOptionHint:
      "இந்த விருப்பங்களில் எதுவும் பொருந்தவில்லை என்றால் ஒன்பதை அழுத்தி உங்கள் பிரச்சனையை சொல்லுங்கள்।",
    smsAskFreeform: "சரி। உங்கள் பயிர் பிரச்சனையை எழுதி அனுப்புங்கள்।",
    ivrAskFreeform: "சரி। பீப் ஒலிக்குப் பிறகு உங்கள் பிரச்சனையை உங்கள் வார்த்தைகளில் சொல்லுங்கள்।",
    clarifyPrefix: "சற்று மேலும் புரிந்துகொள்ள —",
    smsAskWeather:
      "வானிலை அறிய உங்கள் மாவட்டம் அல்லது நகரப் பெயரை எழுதி அனுப்புங்கள் (இந்தியாவில் எந்த இடமும்)।",
    ivrAskWeather:
      "வானிலை ஆலோசனை — பீப் ஒலிக்குப் பிறகு உங்கள் மாவட்டம் அல்லது நகரப் பெயரை சொல்லுங்கள்। இந்தியாவில் எந்த இடமும் சரி।",
    smsMandiAskDistrict:
      "மண்டி விலை — முதலில் உங்கள் மாவட்டப் பெயரை எழுதி அனுப்புங்கள் (இந்தியாவில் எந்த மாவட்டமும்)।",
    ivrMandiAskDistrict:
      "மண்டி விலை — முதலில் உங்கள் மாவட்டப் பெயரை சொல்லுங்கள்। பீப் ஒலிக்குப் பிறகு மாவட்டம் சொல்லுங்கள்।",
    askNextProblem: "உங்கள் அடுத்த பயிர் பிரச்சனையை சொல்லுங்கள்। பீப் ஒலிக்குப் பிறகு பேசுங்கள்।",
    smsEmptyBody: "கிசான்வாணி: பயிர் பெயர் மற்றும் பிரச்சனை எழுதுங்கள்। உதாரணம்: NEL PALUPPU PULLI",
    thanksDone: "கிசான்வாணி: நன்றி। எப்போதும் 1800-180-1551 அழைக்கலாம்।",
    askCropProblem: "உங்கள் பயிர் பிரச்சனை அல்லது விவசாயம் தொடர்பான கேள்வியை எழுதி அனுப்புங்கள்।",
    followupOptions: ["வேறு பயிர் பிரச்சனை அல்லது விவசாய கேள்வி", "மண்டி விலை", "இப்போதைக்கு போதும், நன்றி"],
    digitWords: ["ஒன்று", "இரண்டு", "மூன்று"],
    smsClauseTemplate: "{label} என்றால், {n}",
    ivrClauseTemplates: [
      "{label} என்றால், ஒன்றை அழுத்தவும்",
      "{label} என்றால், இரண்டை அழுத்தவும்",
      "{label} என்றால், மூன்றை அழுத்தவும்",
    ],
    clauseJoin: "। ",
  },
  kn: {
    smsFollowupMenu:
      "ಮತ್ತೊಂದು ಬೆಳೆ ಸಮಸ್ಯೆ ಇದ್ದರೆ 1। ಮಂಡಿ ದರಗಳಿಗೆ 2 ಅಥವಾ mandi ಎಂದು ಬರೆಯಿರಿ। ಹವಾಮಾನಕ್ಕೆ weather ಮತ್ತು ಸ್ಥಳ ಬರೆಯಿರಿ। ಇದೀಗ ಸಾಕು ಎಂದರೆ 3।",
    ivrFollowupMenu:
      "ಮತ್ತೊಂದು ಬೆಳೆ ಸಮಸ್ಯೆ ಅಥವಾ ಕೃಷಿ ಪ್ರಶ್ನೆ ಇದ್ದರೆ ಒಂದು ಒತ್ತಿ। ಮಂಡಿ ದರಗಳಿಗೆ ಎರಡು ಒತ್ತಿ। ಇದೀಗ ಸಾಕು ಎಂದರೆ ಮೂರು ಒತ್ತಿ। ಧನ್ಯವಾದಗಳು।",
    offTopicRefusal:
      "ಈ ಹೆಲ್ಪ್‌ಲೈನ್ ಕೇವಲ ಕೃಷಿ ಮತ್ತು ಬೆಳೆಗಳಿಗೆ ಮಾತ್ರ। ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬೆಳೆ, ಮಣ್ಣು ಅಥವಾ ರಸಗೊಬ್ಬರ ಬಗ್ಗೆ ಕೇಳಿ।",
    ivrRepeatHint: "ಮತ್ತೆ ಕೇಳಲು ಶೂನ್ಯ ಒತ್ತಿ।",
    smsOtherOptionHint: "ಆಯ್ಕೆಗಳು ಹೊಂದಿಕೆಯಾಗದಿದ್ದರೆ ಸಮಸ್ಯೆ ಬರೆದು ಕಳುಹಿಸಿ।",
    ivrOtherOptionHint:
      "ಈ ಆಯ್ಕೆಗಳಲ್ಲಿ ಯಾವುದೂ ಹೊಂದಿಕೆಯಾಗದಿದ್ದರೆ ಒಂಬತ್ತು ಒತ್ತಿ ನಿಮ್ಮ ಸಮಸ್ಯೆ ಹೇಳಿ।",
    smsAskFreeform: "ಸರಿ। ನಿಮ್ಮ ಬೆಳೆ ಸಮಸ್ಯೆ ಬರೆದು ಕಳುಹಿಸಿ।",
    ivrAskFreeform: "ಸರಿ। ಬೀಪ್ ನಂತರ ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ನಿಮ್ಮ ಶಬ್ದಗಳಲ್ಲಿ ಹೇಳಿ।",
    clarifyPrefix: "ಸ್ವಲ್ಪ ಹೆಚ್ಚು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು —",
    smsAskWeather:
      "ಹವಾಮಾನ ತಿಳಿಯಲು ನಿಮ್ಮ ಜಿಲ್ಲೆ ಅಥವಾ ನಗರದ ಹೆಸರು ಬರೆದು ಕಳುಹಿಸಿ (ಭಾರತದಲ್ಲಿ ಯಾವುದೇ ಸ್ಥಳ)।",
    ivrAskWeather:
      "ಹವಾಮಾನ ಸಲಹೆ — ಬೀಪ್ ನಂತರ ನಿಮ್ಮ ಜಿಲ್ಲೆ ಅಥವಾ ನಗರದ ಹೆಸರು ಹೇಳಿ। ಭಾರತದಲ್ಲಿ ಯಾವುದೇ ಸ್ಥಳ ಸರಿ।",
    smsMandiAskDistrict:
      "ಮಂಡಿ ದರಗಳು — ಮೊದಲು ನಿಮ್ಮ ಜಿಲ್ಲೆಯ ಹೆಸರು ಬರೆದು ಕಳುಹಿಸಿ (ಭಾರತದಲ್ಲಿ ಯಾವುದೇ ಜಿಲ್ಲೆ)।",
    ivrMandiAskDistrict:
      "ಮಂಡಿ ದರಗಳು — ಮೊದಲು ನಿಮ್ಮ ಜಿಲ್ಲೆಯ ಹೆಸರು ಹೇಳಿ। ಬೀಪ್ ನಂತರ ಜಿಲ್ಲೆ ಹೇಳಿ।",
    askNextProblem: "ನಿಮ್ಮ ಮುಂದಿನ ಬೆಳೆ ಸಮಸ್ಯೆ ಹೇಳಿ। ಬೀಪ್ ನಂತರ ಮಾತನಾಡಿ।",
    smsEmptyBody: "ಕಿಸಾನ್‌ವಾಣಿ: ಬೆಳೆ ಹೆಸರು ಮತ್ತು ಸಮಸ್ಯೆ ಬರೆಯಿರಿ। ಉದಾಹರಣೆ: RAGI KANDU CHUKKE",
    thanksDone: "ಕಿಸಾನ್‌ವಾಣಿ: ಧನ್ಯವಾದಗಳು। ಯಾವಾಗ ಬೇಕಾದರೂ 1800-180-1551 ಗೆ ಕರೆ ಮಾಡಿ।",
    askCropProblem: "ನಿಮ್ಮ ಬೆಳೆ ಸಮಸ್ಯೆ ಅಥವಾ ಕೃಷಿ ಸಂಬಂಧಿತ ಪ್ರಶ್ನೆ ಬರೆದು ಕಳುಹಿಸಿ।",
    followupOptions: ["ಮತ್ತೊಂದು ಬೆಳೆ ಸಮಸ್ಯೆ ಅಥವಾ ಕೃಷಿ ಪ್ರಶ್ನೆ", "ಮಂಡಿ ದರಗಳು", "ಇದೀಗ ಸಾಕು, ಧನ್ಯವಾದಗಳು"],
    digitWords: ["ಒಂದು", "ಎರಡು", "ಮೂರು"],
    smsClauseTemplate: "{label} ಆದರೆ, {n}",
    ivrClauseTemplates: [
      "{label} ಆದರೆ, ಒಂದು ಒತ್ತಿ",
      "{label} ಆದರೆ, ಎರಡು ಒತ್ತಿ",
      "{label} ಆದರೆ, ಮೂರು ಒತ್ತಿ",
    ],
    clauseJoin: "। ",
  },
  ml: {
    smsFollowupMenu:
      "മറ്റൊരു വിളയുടെ പ്രശ്നം ഉണ്ടെങ്കിൽ 1। മണ്ടി വിലയ്ക്ക് 2 അല്ലെങ്കിൽ mandi എന്ന് എഴുതുക। കാലാവസ്ഥയ്ക്ക് weather ഉം സ്ഥലവും എഴുതുക। ഇപ്പോൾ മതി എന്നാൽ 3।",
    ivrFollowupMenu:
      "മറ്റൊരു വിളയുടെ പ്രശ്നമോ കൃഷി ചോദ്യമോ ഉണ്ടെങ്കിൽ ഒന്ന് അമർത്തുക। മണ്ടി വിലയ്ക്ക് രണ്ട് അമർത്തുക। ഇപ്പോൾ മതി എന്നാൽ മൂന്ന് അമർത്തുക। നന്ദി।",
    offTopicRefusal:
      "ഈ ഹെൽപ്പ്‌ലൈൻ കൃഷിയ്ക്കും വിളകൾക്കും മാത്രമാണ്। ദയവായി നിങ്ങളുടെ വിള, മണ്ണ്, അല്ലെങ്കിൽ വളം സംബന്ധിച്ച് ചോദിക്കുക।",
    ivrRepeatHint: "വീണ്ടും കേൾക്കാൻ പൂജ്യം അമർത്തുക।",
    smsOtherOptionHint: "ഓപ്ഷനുകൾ പൊരുത്തപ്പെടുന്നില്ലെങ്കിൽ പ്രശ്നം എഴുതി അയയ്ക്കുക।",
    ivrOtherOptionHint:
      "ഈ ഓപ്ഷനുകളിൽ ഒന്നും പൊരുത്തപ്പെടുന്നില്ലെങ്കിൽ ഒമ്പത് അമർത്തി നിങ്ങളുടെ പ്രശ്നം പറയുക।",
    smsAskFreeform: "ശരി। നിങ്ങളുടെ വിളയുടെ പ്രശ്നം എഴുതി അയയ്ക്കുക।",
    ivrAskFreeform: "ശരി। ബീപ്പിന് ശേഷം നിങ്ങളുടെ പ്രശ്നം നിങ്ങളുടെ വാക്കുകളിൽ പറയുക।",
    clarifyPrefix: "കുറച്ചുകൂടി മനസ്സിലാക്കാൻ —",
    smsAskWeather:
      "കാലാവസ്ഥ അറിയാൻ നിങ്ങളുടെ ജില്ലയുടെയോ നഗരത്തിന്റെയോ പേര് എഴുതി അയയ്ക്കുക (ഇന്ത്യയിലെ ഏത് സ്ഥലവും)।",
    ivrAskWeather:
      "കാലാവസ്ഥാ ഉപദേശം — ബീപ്പിന് ശേഷം നിങ്ങളുടെ ജില്ലയുടെയോ നഗരത്തിന്റെയോ പേര് പറയുക। ഇന്ത്യയിലെ ഏത് സ്ഥലവും സരി।",
    smsMandiAskDistrict:
      "മണ്ടി വില — ആദ്യം നിങ്ങളുടെ ജില്ലയുടെ പേര് എഴുതി അയയ്ക്കുക (ഇന്ത്യയിലെ ഏത് ജില്ലയും)।",
    ivrMandiAskDistrict:
      "മണ്ടി വില — ആദ്യം നിങ്ങളുടെ ജില്ലയുടെ പേര് പറയുക। ബീപ്പിന് ശേഷം ജില്ല പറയുക।",
    askNextProblem: "നിങ്ങളുടെ അടുത്ത വിളയുടെ പ്രശ്നം പറയുക। ബീപ്പിന് ശേഷം സംസാരിക്കുക।",
    smsEmptyBody: "കിസാൻവാണി: വിളയുടെ പേരും പ്രശ്നവും എഴുതുക। ഉദാഹരണം: THENGU MANJA OLA",
    thanksDone: "കിസാൻവാണി: നന്ദി। എപ്പോൾ വേണമെങ്കിലും 1800-180-1551-ൽ വിളിക്കുക।",
    askCropProblem: "നിങ്ങളുടെ വിളയുടെ പ്രശ്നമോ കൃഷി സംബന്ധിച്ച ചോദ്യമോ എഴുതി അയയ്ക്കുക।",
    followupOptions: ["മറ്റൊരു വിള പ്രശ്നമോ കൃഷി ചോദ്യമോ", "മണ്ടി വില", "ഇപ്പോൾ മതി, നന്ദി"],
    digitWords: ["ഒന്ന്", "രണ്ട്", "മൂന്ന്"],
    smsClauseTemplate: "{label} ആണെങ്കിൽ, {n}",
    ivrClauseTemplates: [
      "{label} ആണെങ്കിൽ, ഒന്ന് അമർത്തുക",
      "{label} ആണെങ്കിൽ, രണ്ട് അമർത്തുക",
      "{label} ആണെങ്കിൽ, മൂന്ന് അമർത്തുക",
    ],
    clauseJoin: "। ",
  },
  bn: {
    smsFollowupMenu:
      "আরেকটি ফসলের সমস্যা থাকলে 1। মান্ডির দরের জন্য 2 বা mandi লিখুন। আবহাওয়ার জন্য weather ও জায়গা লিখুন। এখনই শেষ হলে 3।",
    ivrFollowupMenu:
      "আরেকটি ফসলের সমস্যা বা কৃষি প্রশ্ন থাকলে এক চাপুন। মান্ডির দরের জন্য দুই চাপুন। এখনই শেষ হলে তিন চাপুন। ধন্যবাদ।",
    offTopicRefusal:
      "এই হেল্পলাইন শুধু চাষাবাদ ও ফসলের জন্য। অনুগ্রহ করে ফসল, মাটি বা সার সম্পর্কে জিজ্ঞাসা করুন।",
    ivrRepeatHint: "আবার শুনতে শূন্য চাপুন।",
    smsOtherOptionHint: "বিকল্প মিল না হলে সমস্যা লিখে পাঠান।",
    ivrOtherOptionHint:
      "এই বিকল্পগুলোর কোনোটাই মিল না হলে নয় চাপুন এবং আপনার সমস্যা বলুন।",
    smsAskFreeform: "ঠিক আছে। আপনার ফসলের সমস্যা লিখে পাঠান।",
    ivrAskFreeform: "ঠিক আছে। বিপের পর আপনার সমস্যা নিজের কথায় বলুন।",
    clarifyPrefix: "আরেকটু বুঝতে —",
    smsAskWeather:
      "আবহাওয়া জানতে আপনার জেলা বা শহরের নাম লিখে পাঠান (ভারতের যেকোনো স্থান)।",
    ivrAskWeather:
      "আবহাওয়া পরামর্শ — বিপের পর আপনার জেলা বা শহরের নাম বলুন। ভারতের যেকোনো স্থান চলবে।",
    smsMandiAskDistrict:
      "মান্ডির দর — প্রথমে আপনার জেলার নাম লিখে পাঠান (ভারতের যেকোনো জেলা)।",
    ivrMandiAskDistrict:
      "মান্ডির দর — প্রথমে আপনার জেলার নাম বলুন। বিপের পর জেলা বলুন।",
    askNextProblem: "আপনার পরের ফসলের সমস্যা বলুন। বিপের পর বলুন।",
    smsEmptyBody: "কিসানবাণী: ফসলের নাম ও সমস্যা লিখুন। উদাহরণ: DHAN BADAMI DAG",
    thanksDone: "কিসানবাণী: ধন্যবাদ। যেকোনো সময় 1800-180-1551-এ কল করুন।",
    askCropProblem: "আপনার ফসলের সমস্যা বা কৃষি সংক্রান্ত প্রশ্ন লিখে পাঠান।",
    followupOptions: ["আরেকটি ফসলের সমস্যা বা কৃষি প্রশ্ন", "মান্ডির দর", "এখনই শেষ, ধন্যবাদ"],
    digitWords: ["এক", "দুই", "তিন"],
    smsClauseTemplate: "{label} হলে, {n}",
    ivrClauseTemplates: [
      "{label} হলে, এক চাপুন",
      "{label} হলে, দুই চাপুন",
      "{label} হলে, তিন চাপুন",
    ],
    clauseJoin: "। ",
  },
  gu: {
    smsFollowupMenu:
      "બીજી પાકની સમસ્યા હોય તો 1। મંડીના ભાવ માટે 2 અથવા mandi લખો। હવામાન માટે weather અને જગ્યા લખો। હમણાં માટે બસ, તો 3।",
    ivrFollowupMenu:
      "બીજી પાકની સમસ્યા અથવા કૃષિ પ્રશ્ન હોય તો એક દબાવો। મંડીના ભાવ માટે બે દબાવો। હમણાં માટે બસ, તો ત્રણ દબાવો। આભાર।",
    offTopicRefusal:
      "આ હેલ્પલાઇન ફક્ત ખેતી અને પાક માટે છે। કૃપા કરીને પાક, માટી અથવા ખાતર વિશે પૂછો।",
    ivrRepeatHint: "ફરી સાંભળવા શૂન્ય દબાવો।",
    smsOtherOptionHint: "વિકલ્પ મેળ ખાતા ન હોય તો સમસ્યા લખી મોકલો।",
    ivrOtherOptionHint:
      "આ વિકલ્પોમાંથી કોઈ મેળ ખાતો ન હોય તો નવ દબાવો અને તમારી સમસ્યા કહો।",
    smsAskFreeform: "ઠીક છે। તમારા પાકની સમસ્યા લખી મોકલો।",
    ivrAskFreeform: "ઠીક છે। બીપ પછી તમારી સમસ્યા તમારા શબ્દોમાં કહો।",
    clarifyPrefix: "થોડું વધુ સમજવા માટે —",
    smsAskWeather:
      "હવામાન જાણવા તમારા જિલ્લા અથવા શહેરનું નામ લખી મોકલો (ભારતનું કોઈપણ સ્થાન)।",
    ivrAskWeather:
      "હવામાન સલાહ — બીપ પછી તમારા જિલ્લા અથવા શહેરનું નામ કહો। ભારતનું કોઈપણ સ્થાન ચાલશે।",
    smsMandiAskDistrict:
      "મંડી ભાવ — પહેલા તમારા જિલ્લાનું નામ લખી મોકલો (ભારતનો કોઈપણ જિલ્લો)।",
    ivrMandiAskDistrict:
      "મંડી ભાવ — પહેલા તમારા જિલ્લાનું નામ કહો। બીપ પછી જિલ્લો કહો।",
    askNextProblem: "તમારી આગળની પાકની સમસ્યા કહો। બીપ પછી બોલો।",
    smsEmptyBody: "કિસાનવાણી: પાકનું નામ અને સમસ્યા લખો। ઉદાહરણ: MAGFALI PILA DHABBA",
    thanksDone: "કિસાનવાણી: આભાર। ક્યારેય 1800-180-1551 પર કૉલ કરો।",
    askCropProblem: "તમારા પાકની સમસ્યા અથવા કૃષિ સંબંધિત પ્રશ્ન લખી મોકલો।",
    followupOptions: ["બીજી પાકની સમસ્યા અથવા કૃષિ પ્રશ્ન", "મંડી ભાવ", "હમણાં માટે બસ, આભાર"],
    digitWords: ["એક", "બે", "ત્રણ"],
    smsClauseTemplate: "{label} હોય તો, {n}",
    ivrClauseTemplates: [
      "{label} હોય તો, એક દબાવો",
      "{label} હોય તો, બે દબાવો",
      "{label} હોય તો, ત્રણ દબાવો",
    ],
    clauseJoin: "। ",
  },
  pa: {
    smsFollowupMenu:
      "ਹੋਰ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਹੈ ਤਾਂ 1। ਮੰਡੀ ਭਾਅ ਲਈ 2 ਜਾਂ mandi ਲਿਖੋ। ਮੌਸਮ ਲਈ weather ਅਤੇ ਥਾਂ ਲਿਖੋ। ਹੁਣ ਲਈ ਬਸ, ਤਾਂ 3।",
    ivrFollowupMenu:
      "ਹੋਰ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਜਾਂ ਖੇਤੀ ਸਵਾਲ ਹੈ ਤਾਂ ਇੱਕ ਦਬਾਓ। ਮੰਡੀ ਭਾਅ ਲਈ ਦੋ ਦਬਾਓ। ਹੁਣ ਲਈ ਬਸ, ਤਾਂ ਤਿੰਨ ਦਬਾਓ। ਧੰਨਵਾਦ।",
    offTopicRefusal:
      "ਇਹ ਹੈਲਪਲਾਈਨ ਸਿਰਫ਼ ਖੇਤੀ ਅਤੇ ਫ਼ਸਲਾਂ ਲਈ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਫ਼ਸਲ, ਮਿੱਟੀ ਜਾਂ ਖਾਦ ਬਾਰੇ ਪੁੱਛੋ।",
    ivrRepeatHint: "ਦੁਹਰਾਉਣ ਲਈ ਸਿਫ਼ਰ ਦਬਾਓ।",
    smsOtherOptionHint: "ਵਿਕਲਪ ਨਾ ਮਿਲਣ ਤਾਂ ਸਮੱਸਿਆ ਲਿਖ ਕੇ ਭੇਜੋ।",
    ivrOtherOptionHint:
      "ਇਨ੍ਹਾਂ ਵਿਕਲਪਾਂ ਵਿੱਚੋਂ ਕੋਈ ਨਾ ਮਿਲੇ ਤਾਂ ਨੌਂ ਦਬਾਓ ਅਤੇ ਆਪਣੀ ਸਮੱਸਿਆ ਦੱਸੋ।",
    smsAskFreeform: "ਠੀਕ ਹੈ। ਆਪਣੀ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਲਿਖ ਕੇ ਭੇਜੋ।",
    ivrAskFreeform: "ਠੀਕ ਹੈ। ਬੀਪ ਤੋਂ ਬਾਅਦ ਆਪਣੀ ਸਮੱਸਿਆ ਆਪਣੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਦੱਸੋ।",
    clarifyPrefix: "ਥੋੜ੍ਹਾ ਹੋਰ ਸਮਝਣ ਲਈ —",
    smsAskWeather:
      "ਮੌਸਮ ਜਾਣਨ ਲਈ ਆਪਣੇ ਜ਼ਿਲ੍ਹੇ ਜਾਂ ਸ਼ਹਿਰ ਦਾ ਨਾਮ ਲਿਖ ਕੇ ਭੇਜੋ (ਭਾਰਤ ਦਾ ਕੋਈ ਵੀ ਥਾਂ)।",
    ivrAskWeather:
      "ਮੌਸਮ ਸਲਾਹ — ਬੀਪ ਤੋਂ ਬਾਅਦ ਆਪਣੇ ਜ਼ਿਲ੍ਹੇ ਜਾਂ ਸ਼ਹਿਰ ਦਾ ਨਾਮ ਦੱਸੋ। ਭਾਰਤ ਦੀ ਕੋਈ ਵੀ ਥਾਂ ਚੱਲੇਗੀ।",
    smsMandiAskDistrict:
      "ਮੰਡੀ ਭਾਅ — ਪਹਿਲਾਂ ਆਪਣੇ ਜ਼ਿਲ੍ਹੇ ਦਾ ਨਾਮ ਲਿਖ ਕੇ ਭੇਜੋ (ਭਾਰਤ ਦਾ ਕੋਈ ਵੀ ਜ਼ਿਲ੍ਹਾ)।",
    ivrMandiAskDistrict:
      "ਮੰਡੀ ਭਾਅ — ਪਹਿਲਾਂ ਆਪਣੇ ਜ਼ਿਲ੍ਹੇ ਦਾ ਨਾਮ ਦੱਸੋ। ਬੀਪ ਤੋਂ ਬਾਅਦ ਜ਼ਿਲ੍ਹਾ ਦੱਸੋ।",
    askNextProblem: "ਆਪਣੀ ਅਗਲੀ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਦੱਸੋ। ਬੀਪ ਤੋਂ ਬਾਅਦ ਬੋਲੋ।",
    smsEmptyBody: "ਕਿਸਾਨਵਾਣੀ: ਫ਼ਸਲ ਦਾ ਨਾਮ ਅਤੇ ਸਮੱਸਿਆ ਲਿਖੋ। ਉਦਾਹਰਨ: KANAK PILI KUNGI",
    thanksDone: "ਕਿਸਾਨਵਾਣੀ: ਧੰਨਵਾਦ। ਕਦੇ ਵੀ 1800-180-1551 'ਤੇ ਕਾਲ ਕਰੋ।",
    askCropProblem: "ਆਪਣੀ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਜਾਂ ਖੇਤੀ ਸੰਬੰਧੀ ਸਵਾਲ ਲਿਖ ਕੇ ਭੇਜੋ।",
    followupOptions: ["ਹੋਰ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਜਾਂ ਖੇਤੀ ਸਵਾਲ", "ਮੰਡੀ ਭਾਅ", "ਹੁਣ ਲਈ ਬਸ, ਧੰਨਵਾਦ"],
    digitWords: ["ਇੱਕ", "ਦੋ", "ਤਿੰਨ"],
    smsClauseTemplate: "{label} ਹੈ ਤਾਂ, {n}",
    ivrClauseTemplates: [
      "{label} ਹੈ ਤਾਂ, ਇੱਕ ਦਬਾਓ",
      "{label} ਹੈ ਤਾਂ, ਦੋ ਦਬਾਓ",
      "{label} ਹੈ ਤਾਂ, ਤਿੰਨ ਦਬਾਓ",
    ],
    clauseJoin: "। ",
  },
  or: {
    smsFollowupMenu:
      "ଅନ୍ୟ ଫସଲର ସମସ୍ୟା ଥିଲେ 1। ମଣ୍ଡି ଦର ପାଇଁ 2 କିମ୍ବା mandi ଲେଖନ୍ତୁ। ପାଣିପାଗ ପାଇଁ weather ଏବଂ ସ୍ଥାନ ଲେଖନ୍ତୁ। ଏବେ ପାଇଁ ଯଥେଷ୍ଟ, ତେବେ 3।",
    ivrFollowupMenu:
      "ଅନ୍ୟ ଫସଲର ସମସ୍ୟା କିମ୍ବା କୃଷି ପ୍ରଶ୍ନ ଥିଲେ ଏକ ଦବାନ୍ତୁ। ମଣ୍ଡି ଦର ପାଇଁ ଦୁଇ ଦବାନ୍ତୁ। ଏବେ ପାଇଁ ଯଥେଷ୍ଟ ହେଲେ ତିନି ଦବାନ୍ତୁ। ଧନ୍ୟବାଦ।",
    offTopicRefusal:
      "ଏହି ହେଲ୍ପଲାଇନ୍ କେବଳ ଚାଷ ଏବଂ ଫସଲ ପାଇଁ। ଦୟାକରି ଫସଲ, ମାଟି କିମ୍ବା ସାର ସମ୍ବନ୍ଧୀୟ ପ୍ରଶ୍ନ ପଚାରନ୍ତୁ।",
    ivrRepeatHint: "ପୁନରାବୃତ୍ତି ପାଇଁ ଶୂନ୍ୟ ଦବାନ୍ତୁ।",
    smsOtherOptionHint: "ବିକଳ୍ପ ମେଳ ନ ଖାଲେ ସମସ୍ୟା ଲେଖି ପଠାନ୍ତୁ।",
    ivrOtherOptionHint:
      "ଏହି ବିକଳ୍ପଗୁଡ଼ିକ ମଧ୍ୟରୁ କୌଣସି ମେଳ ନ ଖାଲେ ନଅ ଦବାନ୍ତୁ ଏବଂ ଆପଣଙ୍କ ସମସ୍ୟା କୁହନ୍ତୁ।",
    smsAskFreeform: "ଠିକ୍ ଅଛି। ଆପଣଙ୍କ ଫସଲର ସମସ୍ୟା ଲେଖି ପଠାନ୍ତୁ।",
    ivrAskFreeform: "ଠିକ୍ ଅଛି। ବିପ୍ ପରେ ଆପଣଙ୍କ ସମସ୍ୟା ନିଜ ଶବ୍ଦରେ କୁହନ୍ତୁ।",
    clarifyPrefix: "ଅଳପ ଅଧିକ ବୁଝିବା ପାଇଁ —",
    smsAskWeather:
      "ପାଣିପାଗ ଜାଣିବା ପାଇଁ ଆପଣଙ୍କ ଜିଲ୍ଲା କିମ୍ବା ସହରର ନାମ ଲେଖି ପଠାନ୍ତୁ (ଭାରତର ଯେକୌଣସି ସ୍ଥାନ)।",
    ivrAskWeather:
      "ପାଣିପାଗ ପରାମର୍ଶ — ବିପ୍ ପରେ ଆପଣଙ୍କ ଜିଲ୍ଲା କିମ୍ବା ସହରର ନାମ କୁହନ୍ତୁ। ଭାରତର ଯେକୌଣସି ସ୍ଥାନ ଚାଲିବ।",
    smsMandiAskDistrict:
      "ମଣ୍ଡି ଦର — ପ୍ରଥମେ ଆପଣଙ୍କ ଜିଲ୍ଲାର ନାମ ଲେଖି ପଠାନ୍ତୁ (ଭାରତର ଯେକୌଣସି ଜିଲ୍ଲା)।",
    ivrMandiAskDistrict:
      "ମଣ୍ଡି ଦର — ପ୍ରଥମେ ଆପଣଙ୍କ ଜିଲ୍ଲାର ନାମ କୁହନ୍ତୁ। ବିପ୍ ପରେ ଜିଲ୍ଲା କୁହନ୍ତୁ।",
    askNextProblem: "ଆପଣଙ୍କ ପରବର୍ତ୍ତୀ ଫସଲର ସମସ୍ୟା କୁହନ୍ତୁ। ବିପ୍ ପରେ କୁହନ୍ତୁ।",
    smsEmptyBody: "କିସାନବାଣୀ: ଫସଲର ନାମ ଏବଂ ସମସ୍ୟା ଲେଖନ୍ତୁ। ଉଦାହରଣ: DHANA MATIA DAGA",
    thanksDone: "କିସାନବାଣୀ: ଧନ୍ୟବାଦ। ଯେକୌଣସି ସମୟରେ 1800-180-1551 କୁ କଲ୍ କରନ୍ତୁ।",
    askCropProblem: "ଆପଣଙ୍କ ଫସଲର ସମସ୍ୟା କିମ୍ବା କୃଷି ସମ୍ବନ୍ଧୀୟ ପ୍ରଶ୍ନ ଲେଖି ପଠାନ୍ତୁ।",
    followupOptions: ["ଅନ୍ୟ ଫସଲର ସମସ୍ୟା କିମ୍ବା କୃଷି ପ୍ରଶ୍ନ", "ମଣ୍ଡି ଦର", "ଏବେ ପାଇଁ ଯଥେଷ୍ଟ, ଧନ୍ୟବାଦ"],
    digitWords: ["ଏକ", "ଦୁଇ", "ତିନି"],
    smsClauseTemplate: "{label} ହେଲେ, {n}",
    ivrClauseTemplates: [
      "{label} ହେଲେ, ଏକ ଦବାନ୍ତୁ",
      "{label} ହେଲେ, ଦୁଇ ଦବାନ୍ତୁ",
      "{label} ହେଲେ, ତିନି ଦବାନ୍ତୁ",
    ],
    clauseJoin: "। ",
  },
  as: {
    smsFollowupMenu:
      "আন শস্যৰ সমস্যা থাকিলে 1। মাণ্ডিৰ দৰৰ বাবে 2 বা mandi লিখক। বতৰৰ বাবে weather আৰু ঠাই লিখক। এতিয়াৰ বাবে যথেষ্ট, তেন্তে 3।",
    ivrFollowupMenu:
      "আন শস্যৰ সমস্যা বা কৃষি প্ৰশ্ন থাকিলে এক টিপক। মাণ্ডিৰ দৰৰ বাবে দুই টিপক। এতিয়াৰ বাবে যথেষ্ট হ’লে তিনি টিপক। ধন্যবাদ।",
    offTopicRefusal:
      "এই হেল্পলাইন কেৱল খেতি আৰু শস্যৰ বাবে। অনুগ্ৰহ কৰি শস্য, মাটি বা সাৰ সম্পৰ্কে সোধক।",
    ivrRepeatHint: "পুনৰ শুনিবলৈ শূন্য টিপক।",
    smsOtherOptionHint: "বিকল্প মিল নাথাকিলে সমস্যা লিখি পঠিয়াওক।",
    ivrOtherOptionHint:
      "এই বিকল্পসমূহৰ কোনোটো মিল নাথাকিলে ন টিপক আৰু আপোনাৰ সমস্যা কওক।",
    smsAskFreeform: "ঠিক আছে। আপোনাৰ শস্যৰ সমস্যা লিখি পঠিয়াওক।",
    ivrAskFreeform: "ঠিক আছে। বিপৰ পিছত আপোনাৰ সমস্যা নিজৰ শব্দত কওক।",
    clarifyPrefix: "অলপ অধিক বুজিবলৈ —",
    smsAskWeather:
      "বতৰ জানিবলৈ আপোনাৰ জিলা বা চহৰৰ নাম লিখি পঠিয়াওক (ভাৰতৰ যিকোনো ঠাই)।",
    ivrAskWeather:
      "বতৰৰ পৰামৰ্শ — বিপৰ পিছত আপোনাৰ জিলা বা চহৰৰ নাম কওক। ভাৰতৰ যিকোনো ঠাই চলিব।",
    smsMandiAskDistrict:
      "মাণ্ডিৰ দৰ — প্ৰথমে আপোনাৰ জিলাৰ নাম লিখি পঠিয়াওক (ভাৰতৰ যিকোনো জিলা)।",
    ivrMandiAskDistrict:
      "মাণ্ডিৰ দৰ — প্ৰথমে আপোনাৰ জিলাৰ নাম কওক। বিপৰ পিছত জিলা কওক।",
    askNextProblem: "আপোনাৰ পৰৱৰ্তী শস্যৰ সমস্যা কওক। বিপৰ পিছত কওক।",
    smsEmptyBody: "কিষাণবাণী: শস্যৰ নাম আৰু সমস্যা লিখক। উদাহৰণ: SAH RONGA MOKORA",
    thanksDone: "কিষাণবাণী: ধন্যবাদ। যিকোনো সময়তে 1800-180-1551-ত কল কৰক।",
    askCropProblem: "আপোনাৰ শস্যৰ সমস্যা বা কৃষি সম্পৰ্কীয় প্ৰশ্ন লিখি পঠিয়াওক।",
    followupOptions: ["আন শস্যৰ সমস্যা বা কৃষি প্ৰশ্ন", "মাণ্ডিৰ দৰ", "এতিয়াৰ বাবে যথেষ্ট, ধন্যবাদ"],
    digitWords: ["এক", "দুই", "তিনি"],
    smsClauseTemplate: "{label} হ’লে, {n}",
    ivrClauseTemplates: [
      "{label} হ’লে, এক টিপক",
      "{label} হ’লে, দুই টিপক",
      "{label} হ’লে, তিনি টিপক",
    ],
    clauseJoin: "। ",
  },
};

export function getAdvisoryCopy(lang: string): AdvisoryCopy {
  const code = resolveCatalogLang(lang);
  const base = ADVISORY_CATALOG[code] ?? ADVISORY_CATALOG.hi;
  return {
    ...base,
    ...MANDI_WEATHER_I18N[code],
    ...ESCALATION_I18N[code],
    ...VOICE_AGENT_I18N[code],
  };
}

export { fillAdvisoryTemplate, formatMandiPriceUnavailable } from "@/lib/advisory-mandi-weather-i18n";

function sentenceStop(copy: AdvisoryCopy): string {
  return copy.clauseJoin.trim() || "।";
}

/** Strip clarify intro if the model (or a caller) already included it. */
export function stripClarifyPrefix(question: string, lang?: string): string {
  let q = question.trim();
  const prefixes = lang
    ? [getAdvisoryCopy(lang).clarifyPrefix]
    : Object.values(ADVISORY_CATALOG).map((c) => c.clarifyPrefix);

  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of prefixes) {
      const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`^${escaped}\\s*`, "u");
      if (re.test(q)) {
        q = q.replace(re, "").trim();
        changed = true;
      }
    }
  }
  return q;
}

function ivrClarifyPrefix(copy: AdvisoryCopy, question: string): string {
  const q = question.trim();
  const stop = sentenceStop(copy);
  // A clarifying question usually already ends in "?" — appending the danda too
  // produced "…रही हैं?।", which a TTS voice reads as a stumble.
  if (q) return /[?!।.]$/u.test(q) ? `${copy.clarifyPrefix} ${q} ` : `${copy.clarifyPrefix} ${q}${stop} `;
  const base = copy.clarifyPrefix.replace(/\s*[—–-]\s*$/u, "").trim();
  return `${base}${stop} `;
}

export function formatClarifySmsLocalized(question: string, options: string[], lang: string): string {
  const copy = getAdvisoryCopy(lang);
  const q = stripClarifyPrefix(question, lang);
  const parts = options.slice(0, 3).map((opt, i) =>
    lang === "en" || resolveCatalogLang(lang) === "en"
      ? `If ${opt}, reply ${i + 1}`
      : copy.smsClauseTemplate.replace("{label}", opt).replace("{n}", String(i + 1)),
  );
  return `${q} ${parts.join(copy.clauseJoin)}. ${copy.smsOtherOptionHint}`.slice(0, 300);
}

export function formatClarifyIvrLocalized(question: string, options: string[], lang: string): string {
  const copy = getAdvisoryCopy(lang);
  const q = stripClarifyPrefix(question, lang);
  const prefix = ivrClarifyPrefix(copy, q);
  const opts = options.slice(0, 3);
  const parts = opts.map((opt, i) => {
    const template = copy.ivrClauseTemplates[i];
    if (template) return template.replace("{label}", opt);
    return copy.smsClauseTemplate
      .replace("{label}", opt)
      .replace("{n}", copy.digitWords[i] ?? String(i + 1));
  });
  const stop = sentenceStop(copy);
  return `${prefix}${parts.join(copy.clauseJoin)}${stop} ${copy.ivrOtherOptionHint} ${copy.ivrRepeatHint}`;
}

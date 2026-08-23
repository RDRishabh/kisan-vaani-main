import type { Lang } from "./data";

// UI strings for the farmer-facing simulator. Landing & command center stay English (judge-facing).
export const T: Record<Lang, Record<string, string>> = {
  hi: {
    welcome: "किसानवाणी में आपका स्वागत है",
    ivrGreeting:
      "नमस्ते! किसानवाणी में आपका स्वागत है। अपनी फसल की समस्या या सवाल पूछने के लिए एक दबाएँ या सीधे बोलें। मौसम सलाह के लिए दो दबाएँ।",
    ivrAskProblem: "बीप के बाद अपनी फसल की समस्या बताएँ।",
    ivrThinking: "आपकी समस्या समझी जा रही है, कृपया प्रतीक्षा करें...",
    callEnded: "किसानवाणी से जुड़ने के लिए धन्यवाद। अच्छी फसल की शुभकामनाएँ!",
    dialing: "डायल हो रहा है...",
    connected: "कनेक्टेड — किसानवाणी IVR",
    speakNow: "अब बोलिए...",
    sendSms: "भेजें",
    smsPlaceholder: "फसल + समस्या लिखें",
    listen: "🔊 सुनें",
    stop: "⏹ रोकें",
  },
  en: {
    welcome: "Welcome to KisanVaani",
    ivrGreeting:
      "Namaste! Welcome to KisanVaani. Press 1 or speak directly to describe your crop problem. Press 2 for weather advisory.",
    ivrAskProblem: "After the beep, describe your crop problem.",
    ivrThinking: "Understanding your problem, please wait...",
    callEnded: "Thank you for contacting KisanVaani. Happy farming!",
    dialing: "Dialling...",
    connected: "Connected — KisanVaani IVR",
    speakNow: "Speak now...",
    sendSms: "Send",
    smsPlaceholder: "Type crop + problem",
    listen: "🔊 Listen",
    stop: "⏹ Stop",
  },
  mr: {
    welcome: "किसानवाणी मध्ये आपले स्वागत आहे",
    ivrGreeting:
      "नमस्कार! किसानवाणी मध्ये आपले स्वागत आहे. पिकाची समस्या सांगण्यासाठी 1 दाबा किंवा थेट बोला. हवामान सल्ल्यासाठी 2 दाबा.",
    ivrAskProblem: "बीप नंतर तुमच्या पिकाची समस्या सांगा.",
    ivrThinking: "तुमची समस्या समजून घेतली जात आहे, कृपया थांबा...",
    callEnded: "किसानवाणीशी जोडल्याबद्दल धन्यवाद. चांगल्या पिकासाठी शुभेच्छा!",
    dialing: "डायल होत आहे...",
    connected: "कनेक्टेड — किसानवाणी IVR",
    speakNow: "आता बोला...",
    sendSms: "पाठवा",
    smsPlaceholder: "पीक + समस्या लिहा",
    listen: "🔊 ऐका",
    stop: "⏹ थांबवा",
  },
  te: {
    welcome: "కిసాన్‌వాణికి స్వాగతం",
    ivrGreeting:
      "నమస్తే! కిసాన్‌వాణికి స్వాగతం. పంట సమస్య చెప్పడానికి 1 నొక్కండి లేదా నేరుగా మాట్లాడండి. వాతావరణ సలహా కోసం 2 నొక్కండి.",
    ivrAskProblem: "బీప్ తర్వాత మీ పంట సమస్యను చెప్పండి.",
    ivrThinking: "మీ సమస్యను అర్థం చేసుకుంటున్నాం, దయచేసి వేచి ఉండండి...",
    callEnded: "కిసాన్‌వాణికి కాల్ చేసినందుకు ధన్యవాదాలు. శుభాకాంక్షలు!",
    dialing: "డయల్ అవుతోంది...",
    connected: "కనెక్ట్ అయింది — కిసాన్‌వాణి IVR",
    speakNow: "ఇప్పుడు మాట్లాడండి...",
    sendSms: "పంపండి",
    smsPlaceholder: "పంట + సమస్య రాయండి",
    listen: "🔊 వినండి",
    stop: "⏹ ఆపండి",
  },
};

import type { Lang } from "./data";

// UI strings for the farmer-facing simulator. Landing & command center stay English (judge-facing).
export const T: Record<Lang, Record<string, string>> = {
  hi: {
    welcome: "किसानवाणी में आपका स्वागत है",
    ivrGreeting:
      "नमस्ते! किसानवाणी में आपका स्वागत है। आप अपनी फसल की समस्या, खाद, कीट या मौसम के बारे में सीधे बोलकर पूछ सकते हैं। बताइए, मैं आपकी क्या सहायता करूँ?",
    ivrAskProblem: "कृपया अपनी फसल की समस्या या सवाल बताइए।",
    ivrThinking: "आपकी समस्या समझी जा रही है, कृपया प्रतीक्षा करें...",
    callEnded: "किसानवाणी से जुड़ने के लिए धन्यवाद। अच्छी फसल और खुशहाल खेती की शुभकामनाएँ! कभी भी दोबारा कॉल करें।",
    dialing: "डायल हो रहा है...",
    connected: "कनेक्टेड — किसानवाणी AI",
    speakNow: "अब बोलिए...",
    sendSms: "भेजें",
    smsPlaceholder: "फसल + समस्या लिखें",
    listen: "🔊 सुनें",
    stop: "⏹ रोकें",
  },
  en: {
    welcome: "Welcome to KisanVaani",
    ivrGreeting:
      "Namaste! Welcome to KisanVaani. You can ask about your crops, pests, diseases, fertilizers, or weather directly by speaking. How can I help you today?",
    ivrAskProblem: "Please describe your crop problem or question.",
    ivrThinking: "Understanding your problem, please wait...",
    callEnded: "Thank you for connecting with KisanVaani. Wishing you a great harvest! Call back anytime.",
    dialing: "Dialling...",
    connected: "Connected — KisanVaani AI",
    speakNow: "Speak now...",
    sendSms: "Send",
    smsPlaceholder: "Type crop + problem",
    listen: "🔊 Listen",
    stop: "⏹ Stop",
  },
  mr: {
    welcome: "किसानवाणी मध्ये आपले स्वागत आहे",
    ivrGreeting:
      "नमस्कार! किसानवाणी मध्ये आपले स्वागत आहे. आपण आपल्या पिकाची समस्या, खत, कीड किंवा हवामानाबद्दल थेट बोलून विचारू शकता. सांगा, मी कशी मदत करू?",
    ivrAskProblem: "कृपया तुमच्या पिकाची समस्या किंवा प्रश्न सांगा.",
    ivrThinking: "तुमची समस्या समजून घेतली जात आहे, कृपया थांबा...",
    callEnded: "किसानवाणीशी जोडल्याबद्दल धन्यवाद. चांगल्या पिकासाठी शुभेच्छा! कधीही पुन्हा कॉल करा.",
    dialing: "डायल होत आहे...",
    connected: "कनेक्टेड — किसानवाणी AI",
    speakNow: "आता बोला...",
    sendSms: "पाठवा",
    smsPlaceholder: "पीक + समस्या लिहा",
    listen: "🔊 ऐका",
    stop: "⏹ थांबवा",
  },
  te: {
    welcome: "కిసాన్‌వాణికి స్వాగతం",
    ivrGreeting:
      "నమస్తే! కిసాన్‌వాణికి స్వాగతం. మీరు మీ పంట సమస్య, ఎరువులు, తెగుళ్ళు లేదా వాతావరణం గురించి నేరుగా మాట్లాడి అడగవచ్చు. చెప్పండి, నేను మీకు ఎలా సహాయపడగలను?",
    ivrAskProblem: "దయచేసి మీ పంట సమస్యను లేదా ప్రశ్నను చెప్పండి.",
    ivrThinking: "మీ సమస్యను అర్థం చేసుకుంటున్నాం, దయచేసి వేచి ఉండండి...",
    callEnded: "కిసాన్‌వాణికి కాల్ చేసినందుకు ధన్యవాదాలు. మంచి దిగుబడి రావాలని ఆశిస్తున్నాం! ఎప్పుడైనా మళ్లీ కాల్ చేయండి.",
    dialing: "డయల్ అవుతోంది...",
    connected: "కనెక్ట్ అయింది — కిసాన్‌వాణి IVR",
    speakNow: "ఇప్పుడు మాట్లాడండి...",
    sendSms: "పంపండి",
    smsPlaceholder: "పంట + సమస్య రాయండి",
    listen: "🔊 వినండి",
    stop: "⏹ ఆపండి",
  },
};

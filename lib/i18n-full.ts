// All-India language pack: 12 scheduled languages for the farmer-facing simulator.
// Superset of lib/i18n.ts (which keeps hi/en/mr/te for legacy imports until step-2 migration).
// Sources: research/languages-voice.json (native names, bcp47, browser-TTS availability).

export type LangFull = {
  code: string;
  label: string;
  native: string;
  bcp47: string;
  ttsLikely: boolean;
};

export const LANGS_FULL: LangFull[] = [
  { code: "hi", label: "Hindi", native: "हिन्दी", bcp47: "hi-IN", ttsLikely: true },
  { code: "en", label: "English", native: "English", bcp47: "en-IN", ttsLikely: true },
  { code: "mr", label: "Marathi", native: "मराठी", bcp47: "mr-IN", ttsLikely: true },
  { code: "te", label: "Telugu", native: "తెలుగు", bcp47: "te-IN", ttsLikely: true },
  { code: "ta", label: "Tamil", native: "தமிழ்", bcp47: "ta-IN", ttsLikely: true },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ", bcp47: "kn-IN", ttsLikely: true },
  { code: "ml", label: "Malayalam", native: "മലയാളം", bcp47: "ml-IN", ttsLikely: true },
  { code: "bn", label: "Bengali", native: "বাংলা", bcp47: "bn-IN", ttsLikely: true },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી", bcp47: "gu-IN", ttsLikely: true },
  { code: "pa", label: "Punjabi", native: "ਪੰਜਾਬੀ", bcp47: "pa-IN", ttsLikely: true },
  { code: "or", label: "Odia", native: "ଓଡ଼ିଆ", bcp47: "or-IN", ttsLikely: false },
  { code: "as", label: "Assamese", native: "অসমীয়া", bcp47: "as-IN", ttsLikely: false },
];
// UI strings for the farmer-facing simulator, all 12 languages.
// Keys: everything in lib/i18n.ts T + autoDetect, detected, mandiPrices, recordHint.
export const T_FULL: Record<string, Record<string, string>> = {
  hi: {
    welcome: "किसानवाणी में आपका स्वागत है",
    ivrGreeting: "नमस्ते! किसानवाणी में आपका स्वागत है। आप अपनी फसल की समस्या, खाद, कीट या मौसम के बारे में सीधे बोलकर पूछ सकते हैं। बताइए, मैं आपकी क्या सहायता करूँ?",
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
    autoDetect: "ऑटो — कोई भी भाषा बोलें",
    detected: "भाषा पहचानी गई:",
    mandiPrices: "मंडी भाव",
    recordHint: "माइक दबाएँ और अपनी भाषा में बोलें",
  },
  en: {
    welcome: "Welcome to KisanVaani",
    ivrGreeting: "Namaste! Welcome to KisanVaani. You can ask about your crops, pests, diseases, fertilizers, or weather directly by speaking. How can I help you today?",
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
    autoDetect: "Auto — speak any language",
    detected: "Language detected:",
    mandiPrices: "Mandi Prices",
    recordHint: "Press the mic and speak in your language",
  },
  mr: {
    welcome: "किसानवाणी मध्ये आपले स्वागत आहे",
    ivrGreeting: "नमस्कार! किसानवाणी मध्ये आपले स्वागत आहे. आपण आपल्या पिकाची समस्या, खत, कीड किंवा हवामानाबद्दल थेट बोलून विचारू शकता. सांगा, मी कशी मदत करू?",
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
    autoDetect: "ऑटो — कोणतीही भाषा बोला",
    detected: "भाषा ओळखली:",
    mandiPrices: "बाजारभाव",
    recordHint: "माइक दाबा आणि तुमच्या भाषेत बोला",
  },
  te: {
    welcome: "కిసాన్‌వాణికి స్వాగతం",
    ivrGreeting: "నమస్తే! కిసాన్‌వాణికి స్వాగతం. మీరు మీ పంట సమస్య, ఎరువులు, తెగుళ్ళు లేదా వాతావరణం గురించి నేరుగా మాట్లాడి అడగవచ్చు. చెప్పండి, నేను మీకు ఎలా సహాయపడగలను?",
    ivrAskProblem: "దయచేసి మీ పంట సమస్యను లేదా ప్రశ్నను చెప్పండి.",
    ivrThinking: "మీ సమస్యను అర్థం చేసుకుంటున్నాం, దయచేసి వేచి ఉండండి...",
    callEnded: "కిసాన్‌వాణికి కాల్ చేసినందుకు ధన్యవాదాలు. మంచి దిగుబడి రావాలని ఆశిస్తున్నాం! ఎప్పుడైనా మళ్లీ కాల్ చేయండి.",
    dialing: "డయల్ అవుతోంది...",
    connected: "కనెక్ట్ అయింది — కిసాన్‌వాణి AI",
    speakNow: "ఇప్పుడు మాట్లాడండి...",
    sendSms: "పంపండి",
    smsPlaceholder: "పంట + సమస్య రాయండి",
    listen: "🔊 వినండి",
    stop: "⏹ ఆపండి",
    autoDetect: "ఆటో — ఏ భాషలోనైనా మాట్లాడండి",
    detected: "భాష గుర్తించబడింది:",
    mandiPrices: "మండి ధరలు",
    recordHint: "మైక్ నొక్కి మీ భాషలో మాట్లాడండి",
  },
  ta: {
    welcome: "கிசான்வாணிக்கு வரவேற்கிறோம்",
    ivrGreeting: "வணக்கம்! கிசான்வாணிக்கு வரவேற்கிறோம். உங்கள் பயிர் பிரச்சனைகள், பூச்சிகள், உரம் அல்லது வானிலை பற்றி நேரடியாக பேசி கேட்கலாம். நான் உங்களுக்கு எவ்வாறு உதவ முடியும்?",
    ivrAskProblem: "தயவுசெய்து உங்கள் பயிர் பிரச்சனை அல்லது கேள்வியைக் கூறுங்கள்.",
    ivrThinking: "உங்கள் பிரச்சனையைப் புரிந்துகொள்கிறோம், சிறிது காத்திருங்கள்...",
    callEnded: "கிசான்வாணியைத் தொடர்புகொண்டதற்கு நன்றி. நல்ல விளைச்சலுக்கு வாழ்த்துகள்! எப்போது வேண்டுமானாலும் மீண்டும் அழைக்கவும்.",
    dialing: "டயல் ஆகிறது...",
    connected: "இணைக்கப்பட்டது — கிசான்வாணி AI",
    speakNow: "இப்போது பேசுங்கள்...",
    sendSms: "அனுப்பு",
    smsPlaceholder: "பயிர் + பிரச்சனை எழுதுங்கள்",
    listen: "🔊 கேளுங்கள்",
    stop: "⏹ நிறுத்து",
    autoDetect: "ஆட்டோ — எந்த மொழியிலும் பேசலாம்",
    detected: "மொழி கண்டறியப்பட்டது:",
    mandiPrices: "மண்டி விலை",
    recordHint: "மைக்கை அழுத்தி உங்கள் மொழியில் பேசுங்கள்",
  },
  kn: {
    welcome: "ಕಿಸಾನ್‌ವಾಣಿಗೆ ಸುಸ್ವಾಗತ",
    ivrGreeting: "ನಮಸ್ಕಾರ! ಕಿಸಾನ್‌ವಾಣಿಗೆ ಸುಸ್ವಾಗತ. ನಿಮ್ಮ ಬೆಳೆ ಸಮಸ್ಯೆಗಳು, ಕೀಟಗಳು, ಗೊಬ್ಬರ ಅಥವಾ ಹವಾಮಾನದ ಬಗ್ಗೆ ನೇರವಾಗಿ ಮಾತನಾಡಿ ಕೇಳಬಹುದು. ಹೇಳಿ, ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    ivrAskProblem: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬೆಳೆ ಸಮಸ್ಯೆ ಅಥವಾ ಪ್ರಶ್ನೆಯನ್ನು ಹೇಳಿ.",
    ivrThinking: "ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದ್ದೇವೆ, ದಯವಿಟ್ಟು ಕಾಯಿರಿ...",
    callEnded: "ಕಿಸಾನ್‌ವಾಣಿಗೆ ಕರೆ ಮಾಡಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು. ಉತ್ತಮ ಬೆಳೆಗೆ ಶುಭವಾಗಲಿ! ಯಾವಾಗ ಬೇಕಾದರೂ ಕರೆ ಮಾಡಿ.",
    dialing: "ಡಯಲ್ ಆಗುತ್ತಿದೆ...",
    connected: "ಸಂಪರ್ಕಗೊಂಡಿದೆ — ಕಿಸಾನ್‌ವಾಣಿ AI",
    speakNow: "ಈಗ ಮಾತನಾಡಿ...",
    sendSms: "ಕಳುಹಿಸಿ",
    smsPlaceholder: "ಬೆಳೆ + ಸಮಸ್ಯೆ ಬರೆಯಿರಿ",
    listen: "🔊 ಕೇಳಿ",
    stop: "⏹ ನಿಲ್ಲಿಸಿ",
    autoDetect: "ಆಟೋ — ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ",
    detected: "ಭಾಷೆ ಗುರುತಿಸಲಾಗಿದೆ:",
    mandiPrices: "ಮಂಡಿ ದರಗಳು",
    recordHint: "ಮೈಕ್ ಒತ್ತಿ ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ",
  },
  ml: {
    welcome: "കിസാൻവാണിയിലേക്ക് സ്വാഗതം",
    ivrGreeting: "നമസ്കാരം! കിസാൻവാണിയിലേക്ക് സ്വാഗതം. നിങ്ങളുടെ വിളയുടെ പ്രശ്നങ്ങൾ, കീടങ്ങൾ, വളം അല്ലെങ്കിൽ കാലാവസ്ഥയെക്കുറിച്ച് നേരിട്ട് സംസാരിച്ച് ചോദിക്കാം. പറയൂ, ഞാൻ എങ്ങനെ സഹായിക്കണം?",
    ivrAskProblem: "ദയവായി നിങ്ങളുടെ വിളയുടെ പ്രശ്നം അല്ലെങ്കിൽ ചോദ്യം പറയുക.",
    ivrThinking: "നിങ്ങളുടെ പ്രശ്നം മനസ്സിലാക്കുകയാണ്, ദയവായി കാത്തിരിക്കുക...",
    callEnded: "കിസാൻവാണിയിലേക്ക് വിളിച്ചതിന് നന്ദി. നല്ല വിളവെടുപ്പിന് ആശംസകൾ! എപ്പോൾ വേണമെങ്കിലും വീണ്ടും വിളിക്കാം.",
    dialing: "ഡയൽ ചെയ്യുന്നു...",
    connected: "കണക്റ്റായി — കിസാൻവാണി AI",
    speakNow: "ഇപ്പോൾ സംസാരിക്കൂ...",
    sendSms: "അയയ്ക്കുക",
    smsPlaceholder: "വിള + പ്രശ്നം എഴുതുക",
    listen: "🔊 കേൾക്കുക",
    stop: "⏹ നിർത്തുക",
    autoDetect: "ഓട്ടോ — ഏത് ഭാഷയിലും സംസാരിക്കാം",
    detected: "ഭാഷ തിരിച്ചറിഞ്ഞു:",
    mandiPrices: "മണ്ടി വില",
    recordHint: "മൈക്ക് അമർത്തി നിങ്ങളുടെ ഭാഷയിൽ സംസാരിക്കുക",
  },
  bn: {
    welcome: "কিসানবাণীতে আপনাকে স্বাগতম",
    ivrGreeting: "নমস্কার! কিসানবাণীতে আপনাকে স্বাগতম। আপনি আপনার ফসলের সমস্যা, কীট, সার বা আবহাওয়া সম্পর্কে সরাসরি কথা বলে জানতে পারেন। বলুন, আমি আপনাকে কীভাবে সাহায্য করতে পারি?",
    ivrAskProblem: "অনুগ্রহ করে আপনার ফসলের সমস্যা বা প্রশ্নটি বলুন।",
    ivrThinking: "আপনার সমস্যা বোঝা হচ্ছে, একটু অপেক্ষা করুন...",
    callEnded: "কিসানবাণীতে যুক্ত হওয়ার জন্য ধন্যবাদ। ভালো ফসলের শুভেচ্ছা! যেকোনো সময় আবার কল করুন।",
    dialing: "ডায়াল হচ্ছে...",
    connected: "সংযুক্ত — কিসানবাণী AI",
    speakNow: "এখন বলুন...",
    sendSms: "পাঠান",
    smsPlaceholder: "ফসল + সমস্যা লিখুন",
    listen: "🔊 শুনুন",
    stop: "⏹ থামান",
    autoDetect: "অটো — যেকোনো ভাষায় বলুন",
    detected: "ভাষা শনাক্ত হয়েছে:",
    mandiPrices: "মান্ডির দর",
    recordHint: "মাইক টিপে আপনার ভাষায় বলুন",
  },
  gu: {
    welcome: "કિસાનવાણીમાં આપનું સ્વાગત છે",
    ivrGreeting: "નમસ્તે! કિસાનવાણીમાં આપનું સ્વાગત છે. તમે તમારા પાકની સમસ્યા, ખાતર, જીવાત અથવા હવામાન વિશે સીધા બોલીને પૂછી શકો છો. કહો, હું તમારી શું મદદ કરી શકું?",
    ivrAskProblem: "કૃપા કરીને તમારા પાકની સમસ્યા અથવા પ્રશ્ન જણાવો.",
    ivrThinking: "તમારી સમસ્યા સમજવામાં આવી રહી છે, કૃપા કરી રાહ જુઓ...",
    callEnded: "કિસાનવાણી સાથે જોડાવા બદલ આભાર. સારા પાક માટે શુભેચ્છાઓ! ગમે ત્યારે ફરીથી કૉલ કરો.",
    dialing: "ડાયલ થઈ રહ્યું છે...",
    connected: "કનેક્ટેડ — કિસાનવાણી AI",
    speakNow: "હવે બોલો...",
    sendSms: "મોકલો",
    smsPlaceholder: "પાક + સમસ્યા લખો",
    listen: "🔊 સાંભળો",
    stop: "⏹ રોકો",
    autoDetect: "ઑટો — કોઈપણ ભાષામાં બોલો",
    detected: "ભાષા ઓળખાઈ:",
    mandiPrices: "મંડી ભાવ",
    recordHint: "માઇક દબાવી તમારી ભાષામાં બોલો",
  },
  pa: {
    welcome: "ਕਿਸਾਨਵਾਣੀ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ",
    ivrGreeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਕਿਸਾਨਵਾਣੀ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ। ਤੁਸੀਂ ਆਪਣੀ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ, ਖਾਦ, ਕੀੜੇ ਜਾਂ ਮੌਸਮ ਬਾਰੇ ਸਿੱਧਾ ਬੋਲ ਕੇ ਪੁੱਛ ਸਕਦੇ ਹੋ। ਦੱਸੋ, ਮੈਂ ਤੁਹਾਡੀ ਕੀ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
    ivrAskProblem: "ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਜਾਂ ਸਵਾਲ ਦੱਸੋ।",
    ivrThinking: "ਤੁਹਾਡੀ ਸਮੱਸਿਆ ਸਮਝੀ ਜਾ ਰਹੀ ਹੈ, ਕਿਰਪਾ ਕਰਕੇ ਉਡੀਕ ਕਰੋ...",
    callEnded: "ਕਿਸਾਨਵਾਣੀ ਨਾਲ ਜੁੜਨ ਲਈ ਧੰਨਵਾਦ। ਚੰਗੀ ਫ਼ਸਲ ਦੀਆਂ ਸ਼ੁਭਕਾਮਨਾਵਾਂ! ਕਦੇ ਵੀ ਦੁਬਾਰਾ ਕਾਲ ਕਰੋ।",
    dialing: "ਡਾਇਲ ਹੋ ਰਿਹਾ ਹੈ...",
    connected: "ਕਨੈਕਟਡ — ਕਿਸਾਨਵਾਣੀ AI",
    speakNow: "ਹੁਣ ਬੋਲੋ...",
    sendSms: "ਭੇਜੋ",
    smsPlaceholder: "ਫ਼ਸਲ + ਸਮੱਸਿਆ ਲਿਖੋ",
    listen: "🔊 ਸੁਣੋ",
    stop: "⏹ ਰੋਕੋ",
    autoDetect: "ਆਟੋ — ਕੋਈ ਵੀ ਭਾਸ਼ਾ ਬੋਲੋ",
    detected: "ਭਾਸ਼ਾ ਪਛਾਣੀ ਗਈ:",
    mandiPrices: "ਮੰਡੀ ਭਾਅ",
    recordHint: "ਮਾਈਕ ਦਬਾ ਕੇ ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਬੋਲੋ",
  },
  or: {
    welcome: "କିସାନବାଣୀକୁ ସ୍ୱାଗତ",
    ivrGreeting: "ନମସ୍କାର! କିସାନବାଣୀକୁ ସ୍ୱାଗତ। ଆପଣ ନିଜ ଫସଲ ସମସ୍ୟା, ସାର, କୀଟ କିମ୍ବା ପାଣିପାଗ ବିଷୟରେ ସିଧାସଳଖ କହି ପଚାରିପାରିବେ। କୁହନ୍ତୁ, ମୁଁ ଆପଣଙ୍କୁ କିପରି ସାହାଯ୍ୟ କରିବି?",
    ivrAskProblem: "ଦୟାକରି ଆପଣଙ୍କ ଫସଲର ସମସ୍ୟା କିମ୍ବା ପ୍ରଶ୍ନ କୁହନ୍ତୁ।",
    ivrThinking: "ଆପଣଙ୍କ ସମସ୍ୟା ବୁଝାଯାଉଛି, ଦୟାକରି ଅପେକ୍ଷା କରନ୍ତୁ...",
    callEnded: "କିସାନବାଣୀ ସହିତ ଯୋଡ଼ି ହୋଇଥିବାରୁ ଧନ୍ୟବାଦ। ଭଲ ଫସଲ ପାଇଁ ଶୁଭକାମନା! ଯେକୌଣସି ସମୟରେ ପୁଣି କଲ୍ କରନ୍ତୁ।",
    dialing: "ଡାୟଲ୍ ହେଉଛି...",
    connected: "ସଂଯୁକ୍ତ — କିସାନବାଣୀ AI",
    speakNow: "ବର୍ତ୍ତମାନ କୁହନ୍ତୁ...",
    sendSms: "ପଠାନ୍ତୁ",
    smsPlaceholder: "ଫସଲ + ସମସ୍ୟା ଲେଖନ୍ତୁ",
    listen: "🔊 ଶୁଣନ୍ତୁ",
    stop: "⏹ ବନ୍ଦ କରନ୍ତୁ",
    autoDetect: "ଅଟୋ — ଯେକୌଣସି ଭାଷାରେ କୁହନ୍ତୁ",
    detected: "ଭାଷା ଚିହ୍ନଟ ହେଲା:",
    mandiPrices: "ମଣ୍ଡି ଦର",
    recordHint: "ମାଇକ୍ ଦବାଇ ନିଜ ଭାଷାରେ କୁହନ୍ତୁ",
  },
  as: {
    welcome: "কিষাণবাণীলৈ আপোনাক স্বাগতম",
    ivrGreeting: "নমস্কাৰ! কিষাণবাণীলৈ আপোনাক স্বাগতম। আপুনি আপোনাৰ শস্যৰ সমস্যা, সাৰ, পোক-পৰুৱা বা বতৰৰ বিষয়ে পোনপটীয়াকৈ কৈ সুধিব পাৰে। কওক, মই আপোনাক কেনেকৈ সহায় কৰিব পাৰোঁ?",
    ivrAskProblem: "অনুগ্ৰহ কৰি আপোনাৰ শস্যৰ সমস্যা বা প্ৰশ্নটো কওক।",
    ivrThinking: "আপোনাৰ সমস্যা বুজি লোৱা হৈছে, অনুগ্ৰহ কৰি অপেক্ষা কৰক...",
    callEnded: "কিষাণবাণীৰ সৈতে সংযোগ স্থাপন কৰাৰ বাবে ধন্যবাদ। ভাল শস্যৰ বাবে শুভকামনা! যিকোনো সময়তে পুনৰ কল কৰক।",
    dialing: "ডায়েল হৈ আছে...",
    connected: "সংযোগ হ'ল — কিষাণবাণী AI",
    speakNow: "এতিয়া কওক...",
    sendSms: "পঠিয়াওক",
    smsPlaceholder: "শস্য + সমস্যা লিখক",
    listen: "🔊 শুনক",
    stop: "⏹ ৰখক",
    autoDetect: "অট' — যিকোনো ভাষাত কওক",
    detected: "ভাষা চিনাক্ত হ'ল:",
    mandiPrices: "মাণ্ডিৰ দৰ",
    recordHint: "মাইক টিপি নিজৰ ভাষাত কওক",
  },
};

// Sample spoken/SMS queries per language — crop-realistic for each language's region.
export const SAMPLE_QUERIES_FULL: Record<string, { ivr: string[]; sms: string[] }> = {
  hi: {
    // Cotton + paddy (MP / north-central belt)
    ivr: [
      "मेरी कपास की पत्तियाँ पीली पड़ रही हैं और मुड़ रही हैं, क्या करूँ?",
      "धान में भूरे धब्बे दिख रहे हैं, कौन सी दवा डालूँ?",
    ],
    sms: ["KAPAS PILA PATTA", "DHAN BHURA DHABBA"],
  },
  en: {
    ivr: [
      "My cotton leaves are turning yellow and curling, what should I do?",
      "Brown spots are appearing on my paddy crop, which medicine to spray?",
    ],
    sms: ["COTTON YELLOW LEAF", "PADDY BROWN SPOT"],
  },
  mr: {
    // Cotton + paddy (Vidarbha / Konkan)
    ivr: [
      "माझ्या कापसाची पाने पिवळी पडत आहेत आणि वळत आहेत, काय करू?",
      "भातावर तपकिरी डाग दिसत आहेत, कोणते औषध फवारू?",
    ],
    sms: ["KAPUS PIVLA PANA", "BHAT TAPKIRI DAG"],
  },
  te: {
    // Cotton + paddy (Telangana / coastal Andhra)
    ivr: [
      "నా పత్తి ఆకులు పసుపు రంగులోకి మారి ముడుచుకుంటున్నాయి, ఏమి చేయాలి?",
      "వరిలో గోధుమ రంగు మచ్చలు కనిపిస్తున్నాయి, ఏ మందు వాడాలి?",
    ],
    sms: ["PATTI PASUPU AKU", "VARI GODHUMA MACHA"],
  },
  ta: {
    // Paddy + banana (Thanjavur delta)
    ivr: [
      "என் நெல் பயிரின் இலைகளில் பழுப்பு நிறப் புள்ளிகள் வந்துள்ளன, என்ன மருந்து அடிக்கலாம்?",
      "வாழை இலைகள் மஞ்சளாகி வாடுகின்றன, என்ன செய்வது?",
    ],
    sms: ["NEL PALUPPU PULLI", "VAZHAI MANJAL ILAI"],
  },
  kn: {
    // Ragi + sugarcane (south Karnataka / Mandya belt)
    ivr: [
      "ನನ್ನ ರಾಗಿ ಎಲೆಗಳ ಮೇಲೆ ಕಂದು ಚುಕ್ಕೆಗಳು ಕಾಣಿಸುತ್ತಿವೆ, ಯಾವ ಔಷಧಿ ಸಿಂಪಡಿಸಬೇಕು?",
      "ಕಬ್ಬಿನ ಎಲೆಗಳು ಹಳದಿಯಾಗಿ ಒಣಗುತ್ತಿವೆ, ಏನು ಮಾಡಬೇಕು?",
    ],
    sms: ["RAGI KANDU CHUKKE", "KABBU HALADI ELE"],
  },
  ml: {
    // Coconut + banana (Kerala)
    ivr: [
      "എന്റെ തെങ്ങിന്റെ ഓലകൾ മഞ്ഞളിച്ച് ഉണങ്ങുന്നു, എന്ത് ചെയ്യണം?",
      "വാഴയിലയിൽ കറുത്ത പാടുകൾ കാണുന്നു, ഏത് മരുന്ന് തളിക്കണം?",
    ],
    sms: ["THENGU MANJA OLA", "VAZHA KARUTHA PADU"],
  },
  bn: {
    // Paddy + jute (West Bengal)
    ivr: [
      "আমার ধানের পাতায় বাদামি দাগ দেখা দিচ্ছে, কোন ওষুধ দেব?",
      "পাট গাছের গোড়া পচে যাচ্ছে, কী করব?",
    ],
    sms: ["DHAN BADAMI DAG", "PAT GORA POCHA"],
  },
  gu: {
    // Groundnut + cotton (Saurashtra)
    ivr: [
      "મારી મગફળીના પાન પર પીળા ધબ્બા દેખાય છે, કઈ દવા છાંટું?",
      "કપાસના પાન પીળા પડીને વળી રહ્યા છે, શું કરું?",
    ],
    sms: ["MAGFALI PILA DHABBA", "KAPAS PILA PAN"],
  },
  pa: {
    // Wheat + paddy (Punjab)
    ivr: [
      "ਮੇਰੀ ਕਣਕ ਦੇ ਪੱਤੇ ਪੀਲੇ ਪੈ ਰਹੇ ਹਨ, ਪੀਲੀ ਕੁੰਗੀ ਲੱਗਦੀ ਹੈ, ਕੀ ਕਰਾਂ?",
      "ਝੋਨੇ ਦੇ ਪੱਤਿਆਂ ਉੱਤੇ ਭੂਰੇ ਧੱਬੇ ਪੈ ਗਏ ਹਨ, ਕਿਹੜੀ ਦਵਾਈ ਛਿੜਕਾਂ?",
    ],
    sms: ["KANAK PILI KUNGI", "JHONA BHURA DHABBA"],
  },
  or: {
    // Paddy (Odisha)
    ivr: [
      "ମୋ ଧାନ ଗଛର ପତ୍ରରେ ମାଟିଆ ଦାଗ ଦେଖାଯାଉଛି, କେଉଁ ଔଷଧ ପକାଇବି?",
      "ଧାନରେ ପୋକ ଲାଗିଛି, ଗଛ ଶୁଖିଯାଉଛି, କ'ଣ କରିବି?",
    ],
    sms: ["DHANA MATIA DAGA", "DHANA POKA SUKHA"],
  },
  as: {
    // Tea + paddy (Assam)
    ivr: [
      "মোৰ চাহ গছৰ পাতত ৰঙা মকৰা লাগিছে, কি দৰব দিম?",
      "ধানৰ পাতত মুগা ৰঙৰ দাগ ওলাইছে, কি কৰিম?",
    ],
    sms: ["SAH RONGA MOKORA", "DHAN MUGA DAG"],
  },
};

// Language name + script hints for Gemini prompts (used by API routes).
export const LANG_NAME_FOR_PROMPT: Record<string, string> = {
  hi: "Hindi (Devanagari script)",
  en: "simple Indian English",
  mr: "Marathi (Devanagari script)",
  te: "Telugu (Telugu script)",
  ta: "Tamil (Tamil script)",
  kn: "Kannada (Kannada script)",
  ml: "Malayalam (Malayalam script)",
  bn: "Bengali (Bengali script)",
  gu: "Gujarati (Gujarati script)",
  pa: "Punjabi (Gurmukhi script)",
  or: "Odia (Odia script)",
  as: "Assamese (Bengali-Assamese script)",
};

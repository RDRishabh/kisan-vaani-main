// Mandi step prompts, weather/mandi errors — merged into getAdvisoryCopy() by language.

export type MandiWeatherLangCode =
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

export type MandiWeatherCopy = {
  weatherUnavailable: string;
  weatherServiceUnavailable: string;
  mandiUnavailable: string;
  mandiPriceUnavailable: string;
  ivrMandiAskState: string;
  smsMandiAskState: string;
  ivrMandiAskCrop: string;
  smsMandiAskCrop: string;
  ivrMandiDistrictRetry: string;
  smsMandiDistrictRetry: string;
  mandiPriceLine: string;
  mandiLocationWithDistrict: string;
  mandiLocationMarketOnly: string;
  mandiPriceRange: string;
  ivrClarifyReprompt: string;
  smsClarifyReprompt: string;
  ivrRepromptProblem: string;
};

export const MANDI_WEATHER_I18N: Record<MandiWeatherLangCode, MandiWeatherCopy> = {
  hi: {
    weatherUnavailable: "मौसम अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    weatherServiceUnavailable: "मौसम सेवा अभी उपलब्ध नहीं है।",
    mandiUnavailable: "मंडी भाव सेवा अभी रखरखाव में है। आप अपनी फसल की बीमारी, खाद, कीट नियंत्रण या मौसम के बारे में पूछ सकते हैं।",
    mandiPriceUnavailable:
      "{crop} का भाव {district} के लिए अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    ivrMandiAskState:
      "इस जिले का नाम एक से अधिक राज्यों में है। बीप के बाद अपने राज्य का नाम बोलें।",
    smsMandiAskState: "इस जिले का नाम एक से अधिक राज्यों में है। अपना राज्य लिखकर भेजें।",
    ivrMandiAskCrop:
      "ठीक है। अब फसल का नाम बताएँ। बीप के बाद फसल बोलें, जैसे टमाटर, गेहूँ या धान।",
    smsMandiAskCrop: "ठीक है। अब फसल का नाम लिखकर भेजें, जैसे टमाटर, गेहूँ या धान।",
    ivrMandiDistrictRetry: "माफ़ कीजिए, जिला समझ नहीं आया। बीप के बाद फिर से जिले का नाम बोलें।",
    smsMandiDistrictRetry: "जिला समझ नहीं आया। कृपया जिले का नाम फिर से लिखकर भेजें।",
    mandiPriceLine: "{crop} का ताज़ा भाव: {location} {price} रुपये प्रति क्विंटल।",
    mandiLocationWithDistrict: "{market} मंडी, {district} जिले में",
    mandiLocationMarketOnly: "{market} मंडी में",
    mandiPriceRange: " न्यूनतम {min}, अधिकतम {max} रुपये।",
    ivrClarifyReprompt:
      "कृपया सबसे पास का विकल्प बताने के लिए 1, 2 या 3 दबाएँ, या 9 दबाकर बीप के बाद अपनी समस्या बोलें।",
    smsClarifyReprompt:
      "कृपया सबसे पास का नंबर (1, 2 या 3) भेजें, या 9 भेजकर अपनी समस्या लिखें।",
    ivrRepromptProblem: "कृपया बीप के बाद अपनी फसल की समस्या बोलें।",
  },
  en: {
    weatherUnavailable: "Weather is temporarily unavailable. Please try again shortly.",
    weatherServiceUnavailable: "Weather service is temporarily unavailable.",
    mandiUnavailable: "Mandi price service is currently under maintenance. You can ask about crop diseases, pest control, fertilizers, or weather.",
    mandiPriceUnavailable:
      "{crop} price for {district} is not available yet. Please try again shortly.",
    ivrMandiAskState:
      "This district name exists in more than one state. After the beep, say your state name.",
    smsMandiAskState:
      "This district name exists in more than one state. Write and send your state.",
    ivrMandiAskCrop:
      "OK. Now say the crop name. After the beep, say the crop, e.g. tomato, wheat or paddy.",
    smsMandiAskCrop: "OK. Now write and send the crop name, e.g. tomato, wheat or paddy.",
    ivrMandiDistrictRetry:
      "Sorry, I did not catch the district. After the beep, say the district name again.",
    smsMandiDistrictRetry: "District not recognized. Please write and send the district name again.",
    mandiPriceLine: "Fresh price for {crop}: {location}, {price} rupees per quintal.",
    mandiLocationWithDistrict: "{market} mandi, {district} district",
    mandiLocationMarketOnly: "at {market} mandi",
    mandiPriceRange: " Minimum {min}, maximum {max} rupees.",
    ivrClarifyReprompt:
      "Please press 1, 2, or 3 for the closest option, or press 9 and describe your problem after the beep.",
    smsClarifyReprompt: "Please reply 1, 2, or 3 for the closest option, or send 9 and write your problem.",
    ivrRepromptProblem: "Please speak after the beep and describe your crop problem.",
  },
  mr: {
    weatherUnavailable: "हवामान सध्या उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.",
    weatherServiceUnavailable: "हवामान सेवा सध्या उपलब्ध नाही.",
    mandiUnavailable: "बाजारभाव सेवा सध्या देखभालीखाली आहे. आपण पिकांचे आजार, खते, कीड नियंत्रण किंवा हवामानाबद्दल विचारू शकता.",
    mandiPriceUnavailable:
      "{district} साठी {crop} चा भाव सध्या उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.",
    ivrMandiAskState:
      "हे जिल्ह्याचे नाव अनेक राज्यांमध्ये आहे. बीप नंतर तुमच्या राज्याचे नाव सांगा.",
    smsMandiAskState: "हे जिल्ह्याचे नाव अनेक राज्यांमध्ये आहे. तुमचे राज्य लिहून पाठवा.",
    ivrMandiAskCrop:
      "ठीक आहे. आता पिकाचे नाव सांगा. बीप नंतर पिक सांगा, जसे टोमॅटो, गहू किंवा भात.",
    smsMandiAskCrop: "ठीक आहे. आता पिकाचे नाव लिहून पाठवा, जसे टोमॅटो, गहू किंवा भात.",
    ivrMandiDistrictRetry: "माफ करा, जिल्हा समजला नाही. बीप नंतर पुन्हा जिल्ह्याचे नाव सांगा.",
    smsMandiDistrictRetry: "जिल्हा समजला नाही. कृपया जिल्ह्याचे नाव पुन्हा लिहून पाठवा.",
    mandiPriceLine: "{crop} चा ताजा भाव: {location} {price} रुपये प्रति क्विंटल.",
    mandiLocationWithDistrict: "{market} मंडी, {district} जिल्ह्यात",
    mandiLocationMarketOnly: "{market} मंडीत",
    mandiPriceRange: " किमान {min}, कमाल {max} रुपये.",
    ivrClarifyReprompt:
      "कृपया जवळचा पर्याय सांगण्यासाठी 1, 2 किंवा 3 दाबा, किंवा 9 दाबून बीप नंतर तुमची समस्या सांगा.",
    smsClarifyReprompt: "कृपया जवळचा पर्याय 1, 2 किंवा 3 पाठवा, किंवा 9 पाठवून समस्या लिहा.",
    ivrRepromptProblem: "कृपया बीप नंतर तुमच्या पिकाची समस्या सांगा.",
  },
  te: {
    weatherUnavailable: "వాతావరణం ప్రస్తుతం అందుబాటులో లేదు. కొంత సమయం తర్వాత మళ్లీ ప్రయత్నించండి.",
    weatherServiceUnavailable: "వాతావరణ సేవ ప్రస్తుతం అందుబాటులో లేదు.",
    mandiUnavailable: "మండి ధరల సేవ ప్రస్తుతం నిర్వహణలో ఉంది. మీరు పంట వ్యాధులు, ఎరువులు, పురుగుల నివారణ లేదా వాతావరణం గురించి అడగవచ్చు.",
    mandiPriceUnavailable:
      "{district} కోసం {crop} ధర ఇంకా అందుబాటులో లేదు. కొంత సమయం తర్వాత మళ్లీ ప్రయత్నించండి.",
    ivrMandiAskState:
      "ఈ జిల్లా పేరు ఒకటి కంటే ఎక్కువ రాష్ట్రాల్లో ఉంది. బీప్ తర్వాత మీ రాష్ట్రం పేరు చెప్పండి.",
    smsMandiAskState: "ఈ జిల్లా పేరు ఒకటి కంటే ఎక్కువ రాష్ట్రాల్లో ఉంది. మీ రాష్ట్రం రాసి పంపండి.",
    ivrMandiAskCrop:
      "సరే. ఇప్పుడు పంట పేరు చెప్పండి. బీప్ తర్వాత పంట చెప్పండి, ఉదా. టమాట, గోధుమ లేదా వరి.",
    smsMandiAskCrop: "సరే. ఇప్పుడు పంట పేరు రాసి పంపండి, ఉదా. టమాట, గోధుమ లేదా వరి.",
    ivrMandiDistrictRetry: "క్షమించండి, జిల్లా అర్థం కాలేదు. బీప్ తర్వాత మళ్లీ జిల్లా పేరు చెప్పండి.",
    smsMandiDistrictRetry: "జిల్లా గుర్తించబడలేదు. దయచేసి జిల్లా పేరు మళ్లీ రాసి పంపండి.",
    mandiPriceLine: "{crop} తాజా ధర: {location} {price} రూపాయలు ప్రతి క్వింటాల్.",
    mandiLocationWithDistrict: "{market} మండి, {district} జిల్లాలో",
    mandiLocationMarketOnly: "{market} మండిలో",
    mandiPriceRange: " కనీసం {min}, గరిష్ట {max} రూపాయలు.",
    ivrClarifyReprompt:
      "దయచేసి సమీప ఎంపిక కోసం 1, 2 లేదా 3 నొక్కండి, లేదా 9 నొక్కి బీప్ తర్వాత మీ సమస్య చెప్పండి.",
    smsClarifyReprompt: "దయచేసి 1, 2 లేదా 3 పంపండి, లేదా 9 పంపి మీ సమస్య రాయండి.",
    ivrRepromptProblem: "దయచేసి బీప్ తర్వాత మీ పంట సమస్య చెప్పండి.",
  },
  ta: {
    weatherUnavailable: "வானிலை தற்போது கிடைக்கவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
    weatherServiceUnavailable: "வானிலை சேவை தற்போது கிடைக்கவில்லை.",
    mandiUnavailable: "மண்டி விலை சேவை தற்போது பராமரிப்பில் உள்ளது. நீங்கள் பயிர் நோய்கள், பூச்சி கட்டுப்பாடு, உரங்கள் அல்லது வானிலை பற்றி கேட்கலாம்.",
    mandiPriceUnavailable:
      "{district}க்கான {crop} விலை இன்னும் கிடைக்கவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
    ivrMandiAskState:
      "இந்த மாவட்டப் பெயர் பல மாநிலங்களில் உள்ளது. பீப் ஒலிக்குப் பிறகு உங்கள் மாநிலத்தின் பெயரை சொல்லுங்கள்.",
    smsMandiAskState: "இந்த மாவட்டப் பெயர் பல மாநிலங்களில் உள்ளது. உங்கள் மாநிலத்தை எழுதி அனுப்புங்கள்.",
    ivrMandiAskCrop:
      "சரி. இப்போது பயிரின் பெயரை சொல்லுங்கள். பீப் ஒலிக்குப் பிறகு பயிரை சொல்லுங்கள்.",
    smsMandiAskCrop: "சரி. இப்போது பயிரின் பெயரை எழுதி அனுப்புங்கள்.",
    ivrMandiDistrictRetry: "மன்னிக்கவும், மாவட்டம் புரியவில்லை. பீப் ஒலிக்குப் பிறகு மீண்டும் மாவட்டம் சொல்லுங்கள்.",
    smsMandiDistrictRetry: "மாவட்டம் அடையாளம் காணப்படவில்லை. மாவட்டப் பெயரை மீண்டும் எழுதி அனுப்புங்கள்.",
    mandiPriceLine: "{crop} புதிய விலை: {location} {price} ரூபாய் ஒரு குவிண்டாலுக்கு.",
    mandiLocationWithDistrict: "{market} மண்டி, {district} மாவட்டத்தில்",
    mandiLocationMarketOnly: "{market} மண்டியில்",
    mandiPriceRange: " குறைந்தபட்சம் {min}, அதிகபட்சம் {max} ரூபாய்.",
    ivrClarifyReprompt:
      "அருகிலுள்ள விருப்பத்திற்கு 1, 2 அல்லது 3 அழுத்தவும், அல்லது 9 அழுத்தி பீப் ஒலிக்குப் பிறகு உங்கள் பிரச்சனையை சொல்லுங்கள்.",
    smsClarifyReprompt: "1, 2 அல்லது 3 அனுப்பவும், அல்லது 9 அனுப்பி உங்கள் பிரச்சனையை எழுதுங்கள்.",
    ivrRepromptProblem: "பீப் ஒலிக்குப் பிறகு உங்கள் பயிர் பிரச்சனையை சொல்லுங்கள்.",
  },
  kn: {
    weatherUnavailable: "ಹವಾಮಾನ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    weatherServiceUnavailable: "ಹವಾಮಾನ ಸೇವೆ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ.",
    mandiUnavailable: "ಮಂಡಿ ದರ ಸೇವೆ ಪ್ರಸ್ತುತ ನಿರ್ವಹಣೆಯಲ್ಲಿದೆ. ನೀವು ಬೆಳೆ ರೋಗಗಳು, ಕೀಟ ನಿಯಂತ್ರಣ, ಗೊಬ್ಬರಗಳು ಅಥವಾ ಹವಾಮಾನದ ಬಗ್ಗೆ ಕೇಳಬಹುದು.",
    mandiPriceUnavailable:
      "{district}ಗಾಗಿ {crop} ದರ ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    ivrMandiAskState:
      "ಈ ಜಿಲ್ಲೆಯ ಹೆಸರು ಹಲವು ರಾಜ್ಯಗಳಲ್ಲಿ ಇದೆ. ಬೀಪ್ ನಂತರ ನಿಮ್ಮ ರಾಜ್ಯದ ಹೆಸರು ಹೇಳಿ.",
    smsMandiAskState: "ಈ ಜಿಲ್ಲೆಯ ಹೆಸರು ಹಲವು ರಾಜ್ಯಗಳಲ್ಲಿ ಇದೆ. ನಿಮ್ಮ ರಾಜ್ಯವನ್ನು ಬರೆದು ಕಳುಹಿಸಿ.",
    ivrMandiAskCrop: "ಸರಿ. ಈಗ ಬೆಳೆಯ ಹೆಸರು ಹೇಳಿ. ಬೀಪ್ ನಂತರ ಬೆಳೆ ಹೇಳಿ.",
    smsMandiAskCrop: "ಸರಿ. ಈಗ ಬೆಳೆಯ ಹೆಸರು ಬರೆದು ಕಳುಹಿಸಿ.",
    ivrMandiDistrictRetry: "ಕ್ಷಮಿಸಿ, ಜಿಲ್ಲೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ಬೀಪ್ ನಂತರ ಮತ್ತೆ ಜಿಲ್ಲೆ ಹೇಳಿ.",
    smsMandiDistrictRetry: "ಜಿಲ್ಲೆ ಗುರುತಿಸಲಾಗಲಿಲ್ಲ. ಜಿಲ್ಲೆಯ ಹೆಸರು ಮತ್ತೆ ಬರೆದು ಕಳುಹಿಸಿ.",
    mandiPriceLine: "{crop} ತಾಜಾ ದರ: {location} {price} ರೂಪಾಯಿ ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್.",
    mandiLocationWithDistrict: "{market} ಮಂಡಿ, {district} ಜಿಲ್ಲೆಯಲ್ಲಿ",
    mandiLocationMarketOnly: "{market} ಮಂಡಿಯಲ್ಲಿ",
    mandiPriceRange: " ಕನಿಷ್ಠ {min}, ಗರಿಷ್ಠ {max} ರೂಪಾಯಿ.",
    ivrClarifyReprompt:
      "ಹತ್ತಿರದ ಆಯ್ಕೆಗಾಗಿ 1, 2 ಅಥವಾ 3 ಒತ್ತಿ, ಅಥವಾ 9 ಒತ್ತಿ ಬೀಪ್ ನಂತರ ನಿಮ್ಮ ಸಮಸ್ಯೆ ಹೇಳಿ.",
    smsClarifyReprompt: "1, 2 ಅಥವಾ 3 ಕಳುಹಿಸಿ, ಅಥವಾ 9 ಕಳುಹಿಸಿ ನಿಮ್ಮ ಸಮಸ್ಯೆ ಬರೆಯಿರಿ.",
    ivrRepromptProblem: "ದಯವಿಟ್ಟು ಬೀಪ್ ನಂತರ ನಿಮ್ಮ ಬೆಳೆ ಸಮಸ್ಯೆ ಹೇಳಿ.",
  },
  ml: {
    weatherUnavailable: "കാലാവസ്ഥ ഇപ്പോൾ ലഭ്യമല്ല. കുറച്ച് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.",
    weatherServiceUnavailable: "കാലാവസ്ഥാ സേവനം ഇപ്പോൾ ലഭ്യമല്ല.",
    mandiUnavailable: "മണ്ടി വില സേവനം ഇപ്പോൾ അറ്റകുറ്റപ്പണിയിലാണ്. വിള രോഗങ്ങൾ, കീട നിയന്ത്രണം, വളം അല്ലെങ്കിൽ കാലാവസ്ഥ എന്നിവയെക്കുറിച്ച് നിങ്ങൾക്ക് ചോദിക്കാം.",
    mandiPriceUnavailable:
      "{district} ന് {crop} വില ഇനിയും ലഭ്യമല്ല. കുറച്ച് കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.",
    ivrMandiAskState:
      "ഈ ജില്ലയുടെ പേര് ഒന്നിൽ കൂടുതൽ സംസ്ഥാനങ്ങളിൽ ഉണ്ട്. ബീപ്പിന് ശേഷം നിങ്ങളുടെ സംസ്ഥാനം പറയുക.",
    smsMandiAskState: "ഈ ജില്ലയുടെ പേര് ഒന്നിൽ കൂടുതൽ സംസ്ഥാനങ്ങളിൽ ഉണ്ട്. നിങ്ങളുടെ സംസ്ഥാനം എഴുതി അയയ്ക്കുക.",
    ivrMandiAskCrop: "ശരി. ഇപ്പോൾ വിളയുടെ പേര് പറയുക. ബീപ്പിന് ശേഷം വിള പറയുക.",
    smsMandiAskCrop: "ശരി. ഇപ്പോൾ വിളയുടെ പേര് എഴുതി അയയ്ക്കുക.",
    ivrMandiDistrictRetry: "ക്ഷമിക്കുക, ജില്ല മനസ്സിലായില്ല. ബീപ്പിന് ശേഷം വീണ്ടും ജില്ല പറയുക.",
    smsMandiDistrictRetry: "ജില്ല തിരിച്ചറിഞ്ഞില്ല. ജില്ലയുടെ പേര് വീണ്ടും എഴുതി അയയ്ക്കുക.",
    mandiPriceLine: "{crop} പുതിയ വില: {location} {price} രൂപ ഓരോ ക്വിന്റലിന്.",
    mandiLocationWithDistrict: "{market} മണ്ടി, {district} ജില്ലയിൽ",
    mandiLocationMarketOnly: "{market} മണ്ടിയിൽ",
    mandiPriceRange: " കുറഞ്ഞത് {min}, കൂടുതൽ {max} രൂപ.",
    ivrClarifyReprompt:
      "അടുത്ത ഓപ്ഷനായി 1, 2 അല്ലെങ്കിൽ 3 അമർത്തുക, അല്ലെങ്കിൽ 9 അമർത്തി ബീപ്പിന് ശേഷം നിങ്ങളുടെ പ്രശ്നം പറയുക.",
    smsClarifyReprompt: "1, 2 അല്ലെങ്കിൽ 3 അയയ്ക്കുക, അല്ലെങ്കിൽ 9 അയച്ച് പ്രശ്നം എഴുതുക.",
    ivrRepromptProblem: "ദയവായി ബീപ്പിന് ശേഷം നിങ്ങളുടെ വിളയുടെ പ്രശ്നം പറയുക.",
  },
  bn: {
    weatherUnavailable: "আবহাওয়া এখন উপলব্ধ নয়। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    weatherServiceUnavailable: "আবহাওয়া সেবা এখন উপলব্ধ নয়।",
    mandiUnavailable: "মান্ডির দর পরিষেবা বর্তমানে রক্ষণাবেক্ষণে রয়েছে। আপনি ফসলের রোগ, কীট নিয়ন্ত্রণ, সার বা আবহাওয়া সম্পর্কে জিজ্ঞাসা করতে পারেন।",
    mandiPriceUnavailable:
      "{district} এর জন্য {crop} এর দর এখনও উপলব্ধ নয়। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    ivrMandiAskState:
      "এই জেলার নাম একাধিক রাজ্যে আছে। বিপের পর আপনার রাজ্যের নাম বলুন।",
    smsMandiAskState: "এই জেলার নাম একাধিক রাজ্যে আছে। আপনার রাজ্য লিখে পাঠান।",
    ivrMandiAskCrop: "ঠিক আছে। এখন ফসলের নাম বলুন। বিপের পর ফসল বলুন।",
    smsMandiAskCrop: "ঠিক আছে। এখন ফসলের নাম লিখে পাঠান।",
    ivrMandiDistrictRetry: "দুঃখিত, জেলা বোঝা যায়নি। বিপের পর আবার জেলার নাম বলুন।",
    smsMandiDistrictRetry: "জেলা চিহ্নিত হয়নি। জেলার নাম আবার লিখে পাঠান।",
    mandiPriceLine: "{crop} এর তাজা দর: {location} {price} টাকা প্রতি কুইন্টাল।",
    mandiLocationWithDistrict: "{market} মান্ডি, {district} জেলায়",
    mandiLocationMarketOnly: "{market} মান্ডিতে",
    mandiPriceRange: " সর্বনিম্ন {min}, সর্বোচ্চ {max} টাকা।",
    ivrClarifyReprompt:
      "কাছাকাছি বিকল্পের জন্য 1, 2 বা 3 চাপুন, অথবা 9 চেপে বিপের পর আপনার সমস্যা বলুন।",
    smsClarifyReprompt: "1, 2 বা 3 পাঠান, অথবা 9 পাঠিয়ে সমস্যা লিখুন।",
    ivrRepromptProblem: "দয়া করে বিপের পর আপনার ফসলের সমস্যা বলুন।",
  },
  gu: {
    weatherUnavailable: "હવામાન હાલમાં ઉપલબ્ધ નથી. થોડી વાર પછી ફરી પ્રયાસ કરો.",
    weatherServiceUnavailable: "હવામાન સેવા હાલમાં ઉપલબ્ધ નથી.",
    mandiUnavailable: "મંડી ભાવ સેવા હાલમાં જાળવણી હેઠળ છે. તમે પાકના રોગો, જીવાત નિયંત્રણ, ખાતર અથવા હવામાન વિશે પૂછી શકો છો.",
    mandiPriceUnavailable:
      "{district} માટે {crop} નો ભાવ હજુ ઉપલબ્ધ નથી. થોડી વાર પછી ફરી પ્રયાસ કરો.",
    ivrMandiAskState:
      "આ જિલ્લાનું નામ એકથી વધુ રાજ્યોમાં છે. બીપ પછી તમારા રાજ્યનું નામ કહો.",
    smsMandiAskState: "આ જિલ્લાનું નામ એકથી વધુ રાજ્યોમાં છે. તમારું રાજ્ય લખી મોકલો.",
    ivrMandiAskCrop: "ઠીક છે. હવે પાકનું નામ કહો. બીપ પછી પાક કહો.",
    smsMandiAskCrop: "ઠીક છે. હવે પાકનું નામ લખી મોકલો.",
    ivrMandiDistrictRetry: "માફ કરશો, જિલ્લો સમજાયો નહીં. બીપ પછી ફરી જિલ્લો કહો.",
    smsMandiDistrictRetry: "જિલ્લો ઓળખાયો નહીં. જિલ્લાનું નામ ફરી લખી મોકલો.",
    mandiPriceLine: "{crop} નો તાજો ભાવ: {location} {price} રૂપિયા પ્રતિ ક્વિન્ટલ.",
    mandiLocationWithDistrict: "{market} મંડી, {district} જિલ્લામાં",
    mandiLocationMarketOnly: "{market} મંડીમાં",
    mandiPriceRange: " લઘુત્તમ {min}, મહત્તમ {max} રૂપિયા.",
    ivrClarifyReprompt:
      "નજીકનો વિકલ્પ માટે 1, 2 અથવા 3 દબાવો, અથવા 9 દબાવી બીપ પછી તમારી સમસ્યા કહો.",
    smsClarifyReprompt: "1, 2 અથવા 3 મોકલો, અથવા 9 મોકલીને સમસ્યા લખો.",
    ivrRepromptProblem: "કૃપા કરીને બીપ પછી તમારા પાકની સમસ્યા કહો.",
  },
  pa: {
    weatherUnavailable: "ਮੌਸਮ ਇਸ ਵੇਲੇ ਉਪਲਬਧ ਨਹੀਂ। ਥੋੜ੍ਹੀ ਦੇਰ ਬਾਅਦ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
    weatherServiceUnavailable: "ਮੌਸਮ ਸੇਵਾ ਇਸ ਵੇਲੇ ਉਪਲਬਧ ਨਹੀਂ।",
    mandiUnavailable: "ਮੰਡੀ ਭਾਅ ਸੇਵਾ ਹਾਲੇ ਰੱਖ-ਰਖਾਅ ਅਧੀਨ ਹੈ। ਤੁਸੀਂ ਫ਼ਸਲ ਦੀਆਂ ਬਿਮਾਰੀਆਂ, ਕੀੜੇ-ਮਕੌੜੇ, ਖਾਦਾਂ ਜਾਂ ਮੌਸਮ ਬਾਰੇ ਪੁੱਛ ਸਕਦੇ ਹੋ।",
    mandiPriceUnavailable:
      "{district} ਲਈ {crop} ਦਾ ਭਾਅ ਅਜੇ ਉਪਲਬਧ ਨਹੀਂ। ਥੋੜ੍ਹੀ ਦੇਰ ਬਾਅਦ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
    ivrMandiAskState:
      "ਇਸ ਜ਼ਿਲ੍ਹੇ ਦਾ ਨਾਮ ਕਈ ਰਾਜਾਂ ਵਿੱਚ ਹੈ। ਬੀਪ ਤੋਂ ਬਾਅਦ ਆਪਣੇ ਰਾਜ ਦਾ ਨਾਮ ਦੱਸੋ।",
    smsMandiAskState: "ਇਸ ਜ਼ਿਲ੍ਹੇ ਦਾ ਨਾਮ ਕਈ ਰਾਜਾਂ ਵਿੱਚ ਹੈ। ਆਪਣਾ ਰਾਜ ਲਿਖ ਕੇ ਭੇਜੋ।",
    ivrMandiAskCrop: "ਠੀਕ ਹੈ। ਹੁਣ ਫ਼ਸਲ ਦਾ ਨਾਮ ਦੱਸੋ। ਬੀਪ ਤੋਂ ਬਾਅਦ ਫ਼ਸਲ ਦੱਸੋ।",
    smsMandiAskCrop: "ਠੀਕ ਹੈ। ਹੁਣ ਫ਼ਸਲ ਦਾ ਨਾਮ ਲਿਖ ਕੇ ਭੇਜੋ।",
    ivrMandiDistrictRetry: "ਮਾਫ਼ ਕਰਨਾ, ਜ਼ਿਲ੍ਹਾ ਸਮਝ ਨਹੀਂ ਆਇਆ। ਬੀਪ ਤੋਂ ਬਾਅਦ ਦੁਬਾਰਾ ਜ਼ਿਲ੍ਹਾ ਦੱਸੋ।",
    smsMandiDistrictRetry: "ਜ਼ਿਲ੍ਹਾ ਪਛਾਣਿਆ ਨਹੀਂ ਗਿਆ। ਜ਼ਿਲ੍ਹੇ ਦਾ ਨਾਮ ਦੁਬਾਰਾ ਲਿਖ ਕੇ ਭੇਜੋ।",
    mandiPriceLine: "{crop} ਦਾ ਤਾਜ਼ਾ ਭਾਅ: {location} {price} ਰੁਪਏ ਪ੍ਰਤੀ ਕੁਇੰਟਲ।",
    mandiLocationWithDistrict: "{market} ਮੰਡੀ, {district} ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ",
    mandiLocationMarketOnly: "{market} ਮੰਡੀ ਵਿੱਚ",
    mandiPriceRange: " ਘੱਟੋ-ਘੱਟ {min}, ਵੱਧ ਤੋਂ ਵੱਧ {max} ਰੁਪਏ।",
    ivrClarifyReprompt:
      "ਨਜ਼ਦੀਕੀ ਵਿਕਲਪ ਲਈ 1, 2 ਜਾਂ 3 ਦਬਾਓ, ਜਾਂ 9 ਦਬਾਕੇ ਬੀਪ ਤੋਂ ਬਾਅਦ ਆਪਣੀ ਸਮੱਸਿਆ ਦੱਸੋ।",
    smsClarifyReprompt: "1, 2 ਜਾਂ 3 ਭੇਜੋ, ਜਾਂ 9 ਭੇਜ ਕੇ ਸਮੱਸਿਆ ਲਿਖੋ।",
    ivrRepromptProblem: "ਕਿਰਪਾ ਕਰਕੇ ਬੀਪ ਤੋਂ ਬਾਅਦ ਆਪਣੀ ਫ਼ਸਲ ਦੀ ਸਮੱਸਿਆ ਦੱਸੋ।",
  },
  or: {
    weatherUnavailable: "ପାଣିପାଗ ବର୍ତ୍ତମାନ ଉପलब्ध ନାହିଁ। କିଛି ସମୟ ପରେ ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ।",
    weatherServiceUnavailable: "ପାଣିପାଗ ସେବା ବର୍ତ୍ତମାନ ଉପलब्ध ନାହିଁ।",
    mandiUnavailable: "ମଣ୍ଡି ଦର ସେବା ବର୍ତ୍ତମାନ ରକ୍ଷଣାବେକ୍ଷଣରେ ଅଛି। ଆପଣ ଫସଲ ରୋଗ, କୀଟ ନିୟନ୍ତ୍ରଣ, ସାର କିମ୍ବା ପାଣିପାଗ ବିଷୟରେ ପଚାରିପାରିବେ।",
    mandiPriceUnavailable:
      "{district} ପାଇଁ {crop} ର ଦର ଏପର୍ଯ୍ୟନ୍ତ ଉପलब्ध ନାହିଁ। କିଛି ସମୟ ପରେ ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ।",
    ivrMandiAskState:
      "ଏହି ଜିଲ୍ଲାର ନାମ ଏକାଧିକ ରାଜ୍ୟରେ ଅଛି। ବିପ୍ ପରେ ଆପଣଙ୍କ ରାଜ୍ୟର ନାମ କୁହନ୍ତୁ।",
    smsMandiAskState: "ଏହି ଜିଲ୍ଲାର ନାମ ଏକାଧିକ ରାଜ୍ୟରେ ଅଛି। ଆପଣଙ୍କ ରାଜ୍ୟ ଲେଖି ପଠାନ୍ତୁ।",
    ivrMandiAskCrop: "ଠିକ୍ ଅଛି। ଏବେ ଫସଲର ନାମ କୁହନ୍ତୁ। ବିପ୍ ପରେ ଫସଲ କୁହନ୍ତୁ।",
    smsMandiAskCrop: "ଠିକ୍ ଅଛି। ଏବେ ଫସଲର ନାମ ଲେଖି ପଠାନ୍ତୁ।",
    ivrMandiDistrictRetry: "କ୍ଷମା କରନ୍ତୁ, ଜିଲ୍ଲା ବୁଝିପାରିଲୁ ନାହିଁ। ବିପ୍ ପରେ ପୁନର୍ବାର ଜିଲ୍ଲା କୁହନ୍ତୁ।",
    smsMandiDistrictRetry: "ଜିଲ୍ଲା ଚିହ୍ନଟ ହେଲା ନାହିଁ। ଜିଲ୍ଲାର ନାମ ପୁନର୍ବାର ଲେଖି ପଠାନ୍ତୁ।",
    mandiPriceLine: "{crop} ର ତାଜା ଦର: {location} {price} ଟଙ୍କା ପ୍ରତି କ୍ୱିଣ୍ଟାଲ।",
    mandiLocationWithDistrict: "{market} ମଣ୍ଡି, {district} ଜିଲ୍ଲାରେ",
    mandiLocationMarketOnly: "{market} ମଣ୍ଡିରେ",
    mandiPriceRange: " ସର୍ବନିମ୍ନ {min}, ସର୍ବାଧିକ {max} ଟଙ୍କା।",
    ivrClarifyReprompt:
      "ନିକଟତମ ବିକଳ୍ପ ପାଇଁ 1, 2 କିମ୍ବା 3 ଦବାନ୍ତୁ, କିମ୍ବା 9 ଦବାଇ ବିପ୍ ପରେ ଆପଣଙ୍କ ସମସ୍ୟା କୁହନ୍ତୁ।",
    smsClarifyReprompt: "1, 2 କିମ୍ବା 3 ପଠାନ୍ତୁ, କିମ୍ବା 9 ପଠାଇ ସମସ୍ୟା ଲେଖନ୍ତୁ।",
    ivrRepromptProblem: "ଦୟାକରି ବିପ୍ ପରେ ଆପଣଙ୍କ ଫସଲର ସମସ୍ୟା କୁହନ୍ତୁ।",
  },
  as: {
    weatherUnavailable: "বতৰ সদ্যয়ে উপলব্ধ নহয়। কিছু সময়ৰ পাছত পুনৰ চেষ্টা কৰক।",
    weatherServiceUnavailable: "বতৰ সেৱা সদ্যয়ে উপলব্ধ নহয়।",
    mandiUnavailable: "মাণ্ডিৰ দৰ সেৱা বৰ্তমান ৰক্ষণাবেক্ষণত আছে। আপুনি শস্যৰ বেমাৰ, কীট নিয়ন্ত্ৰণ, সাৰ বা বতৰ সম্পৰ্কে সুধিব পাৰে।",
    mandiPriceUnavailable:
      "{district}ৰ বাবে {crop}ৰ দৰ এতিয়াও উপলব্ধ নহয়। কিছু সময়ৰ পাছত পুনৰ চেষ্টা কৰক।",
    ivrMandiAskState:
      "এই জিলাৰ নাম একাধিক ৰাজ্যত আছে। বিপৰ পিছত আপোনাৰ ৰাজ্যৰ নাম কওক।",
    smsMandiAskState: "এই জিলাৰ নাম একাধিক ৰাজ্যত আছে। আপোনাৰ ৰাজ্য লিখি পঠিয়াওক।",
    ivrMandiAskCrop: "ঠিক আছে। এতিয়া শস্যৰ নাম কওক। বিপৰ পিছত শস্য কওক।",
    smsMandiAskCrop: "ঠিক আছে। এতিয়া শস্যৰ নাম লিখি পঠিয়াওক।",
    ivrMandiDistrictRetry: "ক্ষমা কৰিব, জিলা বুজি পোৱা নগ'ল। বিপৰ পিছত পুনৰ জিলা কওক।",
    smsMandiDistrictRetry: "জিলা চিনাক্ত হ'ল নহয়। জিলাৰ নাম পুনৰ লিখি পঠিয়াওক।",
    mandiPriceLine: "{crop}ৰ সতেজ দৰ: {location} {price} টকা প্ৰতি কুইন্টাল।",
    mandiLocationWithDistrict: "{market} মাণ্ডি, {district} জিলাত",
    mandiLocationMarketOnly: "{market} মাণ্ডিত",
    mandiPriceRange: " সৰ্বনিম্ন {min}, সৰ্বোচ্চ {max} টকা।",
    ivrClarifyReprompt:
      "নিকটতম বিকল্পৰ বাবে 1, 2 বা 3 টিপক, বা 9 টিপি বিপৰ পিছত আপোনাৰ সমস্যা কওক।",
    smsClarifyReprompt: "1, 2 বা 3 পঠিয়াওক, বা 9 পঠিয়াই সমস্যা লিখক।",
    ivrRepromptProblem: "অনুগ্ৰহ কৰি বিপৰ পিছত আপোনাৰ শস্যৰ সমস্যা কওক।",
  },
};

export function fillAdvisoryTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (text, [key, value]) => text.replace(new RegExp(`\\{${key}\\}`, "g"), value),
    template,
  );
}

export function formatMandiPriceUnavailable(crop: string, district: string, lang: string): string {
  const code = (lang in MANDI_WEATHER_I18N ? lang : "hi") as MandiWeatherLangCode;
  const copy = MANDI_WEATHER_I18N[code] ?? MANDI_WEATHER_I18N.hi;
  return fillAdvisoryTemplate(copy.mandiPriceUnavailable, { crop, district });
}

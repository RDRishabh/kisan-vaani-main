// Human-escalation copy, split out of the main catalogue the same way
// MANDI_WEATHER_I18N is — one file per concern, merged in getAdvisoryCopy().
//
// Spoken over IVR and Agora TTS, so numbers stay in words and there is no
// markdown. {{ticket}} and {{kendra}} are filled from the real kv_tickets row.

import type { AdvisoryLangCode } from "@/lib/advisory-i18n";

export type EscalationCopy = {
  /** Ticket created — spoken back with the id so the farmer can quote it. */
  escalationCreated: string;
  /** Ticket store unreachable — always give the human helpline number instead. */
  escalationFailed: string;
  /** Offered when the advisory is uncertain or the farmer sounds unconvinced. */
  escalationOffer: string;
};

export const ESCALATION_I18N: Record<AdvisoryLangCode, EscalationCopy> = {
  hi: {
    escalationCreated:
      "ठीक है, मैं आपकी बात कृषि विशेषज्ञ तक पहुँचा रहा हूँ। आपका टिकट नंबर {{ticket}} है। {{kendra}} के अधिकारी अड़तालीस घंटे के भीतर आपसे संपर्क करेंगे।",
    escalationFailed:
      "अभी विशेषज्ञ तक टिकट नहीं भेजा जा सका। कृपया किसान कॉल सेंटर 1800-180-1551 पर सीधे बात करें।",
    escalationOffer:
      "यदि आप किसी कृषि विशेषज्ञ से सीधे बात करना चाहें, तो बस इतना कहिए कि विशेषज्ञ से बात करनी है।",
  },
  en: {
    escalationCreated:
      "Alright, I am passing this to a farm expert. Your ticket number is {{ticket}}. An officer from {{kendra}} will contact you within forty-eight hours.",
    escalationFailed:
      "I could not reach the expert desk just now. Please call the Kisan Call Centre directly on 1800-180-1551.",
    escalationOffer:
      "If you would rather speak to a farm expert directly, just say that you want to talk to an expert.",
  },
  mr: {
    escalationCreated:
      "ठीक आहे, मी हे कृषी तज्ज्ञाकडे पाठवत आहे. तुमचा तिकीट क्रमांक {{ticket}} आहे. {{kendra}} चे अधिकारी अठ्ठेचाळीस तासांत तुमच्याशी संपर्क करतील.",
    escalationFailed:
      "आत्ता तज्ज्ञाकडे तिकीट पाठवता आले नाही. कृपया किसान कॉल सेंटर 1800-180-1551 वर थेट बोला.",
    escalationOffer:
      "तुम्हाला कृषी तज्ज्ञाशी थेट बोलायचे असेल, तर फक्त सांगा की तज्ज्ञाशी बोलायचे आहे.",
  },
  te: {
    escalationCreated:
      "సరే, నేను దీన్ని వ్యవసాయ నిపుణుడికి పంపుతున్నాను. మీ టికెట్ నంబర్ {{ticket}}. {{kendra}} అధికారి నలభై ఎనిమిది గంటల్లో మిమ్మల్ని సంప్రదిస్తారు.",
    escalationFailed:
      "ఇప్పుడు నిపుణుల విభాగానికి టికెట్ పంపలేకపోయాను. దయచేసి కిసాన్ కాల్ సెంటర్ 1800-180-1551 కు నేరుగా కాల్ చేయండి.",
    escalationOffer:
      "మీరు వ్యవసాయ నిపుణుడితో నేరుగా మాట్లాడాలనుకుంటే, నిపుణుడితో మాట్లాడాలి అని చెప్పండి చాలు.",
  },
  ta: {
    escalationCreated:
      "சரி, இதை வேளாண் நிபுணரிடம் அனுப்புகிறேன். உங்கள் டிக்கெட் எண் {{ticket}}. {{kendra}} அதிகாரி நாற்பத்தெட்டு மணி நேரத்தில் உங்களைத் தொடர்பு கொள்வார்.",
    escalationFailed:
      "இப்போது நிபுணர் பிரிவுக்கு டிக்கெட் அனுப்ப முடியவில்லை. தயவுசெய்து கிசான் கால் சென்டர் 1800-180-1551 ஐ நேரடியாக அழைக்கவும்.",
    escalationOffer:
      "வேளாண் நிபுணரிடம் நேரடியாகப் பேச விரும்பினால், நிபுணரிடம் பேச வேண்டும் என்று சொன்னால் போதும்.",
  },
  kn: {
    escalationCreated:
      "ಸರಿ, ಇದನ್ನು ಕೃಷಿ ತಜ್ಞರಿಗೆ ಕಳುಹಿಸುತ್ತಿದ್ದೇನೆ. ನಿಮ್ಮ ಟಿಕೆಟ್ ಸಂಖ್ಯೆ {{ticket}}. {{kendra}} ಅಧಿಕಾರಿ ನಲವತ್ತೆಂಟು ಗಂಟೆಗಳಲ್ಲಿ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತಾರೆ.",
    escalationFailed:
      "ಈಗ ತಜ್ಞರ ವಿಭಾಗಕ್ಕೆ ಟಿಕೆಟ್ ಕಳುಹಿಸಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕಿಸಾನ್ ಕಾಲ್ ಸೆಂಟರ್ 1800-180-1551 ಗೆ ನೇರವಾಗಿ ಕರೆ ಮಾಡಿ.",
    escalationOffer:
      "ನೀವು ಕೃಷಿ ತಜ್ಞರೊಂದಿಗೆ ನೇರವಾಗಿ ಮಾತನಾಡಲು ಬಯಸಿದರೆ, ತಜ್ಞರೊಂದಿಗೆ ಮಾತನಾಡಬೇಕು ಎಂದು ಹೇಳಿ ಸಾಕು.",
  },
  ml: {
    escalationCreated:
      "ശരി, ഇത് ഒരു കൃഷി വിദഗ്ധന് കൈമാറുന്നു. നിങ്ങളുടെ ടിക്കറ്റ് നമ്പർ {{ticket}} ആണ്. {{kendra}} ഉദ്യോഗസ്ഥൻ നാൽപ്പത്തിയെട്ട് മണിക്കൂറിനുള്ളിൽ നിങ്ങളെ ബന്ധപ്പെടും.",
    escalationFailed:
      "ഇപ്പോൾ വിദഗ്ധ വിഭാഗത്തിലേക്ക് ടിക്കറ്റ് അയക്കാൻ കഴിഞ്ഞില്ല. ദയവായി കിസാൻ കോൾ സെന്റർ 1800-180-1551 ൽ നേരിട്ട് വിളിക്കുക.",
    escalationOffer:
      "കൃഷി വിദഗ്ധനോട് നേരിട്ട് സംസാരിക്കണമെങ്കിൽ, വിദഗ്ധനോട് സംസാരിക്കണം എന്ന് പറഞ്ഞാൽ മതി.",
  },
  bn: {
    escalationCreated:
      "ঠিক আছে, আমি এটি একজন কৃষি বিশেষজ্ঞের কাছে পাঠাচ্ছি। আপনার টিকিট নম্বর {{ticket}}। {{kendra}} এর কর্মকর্তা আটচল্লিশ ঘণ্টার মধ্যে আপনার সঙ্গে যোগাযোগ করবেন।",
    escalationFailed:
      "এখন বিশেষজ্ঞ দপ্তরে টিকিট পাঠানো গেল না। অনুগ্রহ করে কিষান কল সেন্টার 1800-180-1551 এ সরাসরি ফোন করুন।",
    escalationOffer:
      "আপনি যদি সরাসরি কৃষি বিশেষজ্ঞের সঙ্গে কথা বলতে চান, শুধু বলুন যে বিশেষজ্ঞের সঙ্গে কথা বলতে চান।",
  },
  gu: {
    escalationCreated:
      "ઠીક છે, હું આ કૃષિ નિષ્ણાત સુધી પહોંચાડું છું. તમારો ટિકિટ નંબર {{ticket}} છે. {{kendra}} ના અધિકારી અડતાળીસ કલાકમાં તમારો સંપર્ક કરશે.",
    escalationFailed:
      "અત્યારે નિષ્ણાત વિભાગમાં ટિકિટ મોકલી શકાઈ નથી. કૃપા કરીને કિસાન કોલ સેન્ટર 1800-180-1551 પર સીધો સંપર્ક કરો.",
    escalationOffer:
      "તમે કૃષિ નિષ્ણાત સાથે સીધી વાત કરવા માંગતા હો, તો ફક્ત કહો કે નિષ્ણાત સાથે વાત કરવી છે.",
  },
  pa: {
    escalationCreated:
      "ਠੀਕ ਹੈ, ਮੈਂ ਇਹ ਖੇਤੀ ਮਾਹਰ ਕੋਲ ਭੇਜ ਰਿਹਾ ਹਾਂ। ਤੁਹਾਡਾ ਟਿਕਟ ਨੰਬਰ {{ticket}} ਹੈ। {{kendra}} ਦੇ ਅਧਿਕਾਰੀ ਅਠਤਾਲੀ ਘੰਟਿਆਂ ਵਿੱਚ ਤੁਹਾਡੇ ਨਾਲ ਸੰਪਰਕ ਕਰਨਗੇ।",
    escalationFailed:
      "ਹੁਣੇ ਮਾਹਰ ਵਿਭਾਗ ਨੂੰ ਟਿਕਟ ਨਹੀਂ ਭੇਜਿਆ ਜਾ ਸਕਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਕਿਸਾਨ ਕਾਲ ਸੈਂਟਰ 1800-180-1551 ਉੱਤੇ ਸਿੱਧਾ ਫ਼ੋਨ ਕਰੋ।",
    escalationOffer:
      "ਜੇ ਤੁਸੀਂ ਖੇਤੀ ਮਾਹਰ ਨਾਲ ਸਿੱਧੀ ਗੱਲ ਕਰਨੀ ਚਾਹੁੰਦੇ ਹੋ, ਤਾਂ ਬਸ ਕਹੋ ਕਿ ਮਾਹਰ ਨਾਲ ਗੱਲ ਕਰਨੀ ਹੈ।",
  },
  or: {
    escalationCreated:
      "ଠିକ ଅଛି, ମୁଁ ଏହା କୃଷି ବିଶେଷଜ୍ଞଙ୍କ ପାଖକୁ ପଠାଉଛି। ଆପଣଙ୍କ ଟିକଟ ନମ୍ବର {{ticket}}। {{kendra}} ର ଅଧିକାରୀ ଅଠଚାଳିଶ ଘଣ୍ଟା ମଧ୍ୟରେ ଆପଣଙ୍କୁ ଯୋଗାଯୋଗ କରିବେ।",
    escalationFailed:
      "ବର୍ତ୍ତମାନ ବିଶେଷଜ୍ଞ ବିଭାଗକୁ ଟିକଟ ପଠାଯାଇ ପାରିଲା ନାହିଁ। ଦୟାକରି କିଷାନ କଲ ସେଣ୍ଟର 1800-180-1551 କୁ ସିଧାସଳଖ ଫୋନ କରନ୍ତୁ।",
    escalationOffer:
      "ଆପଣ କୃଷି ବିଶେଷଜ୍ଞଙ୍କ ସହ ସିଧାସଳଖ କଥା ହେବାକୁ ଚାହିଁଲେ, କେବଳ କୁହନ୍ତୁ ଯେ ବିଶେଷଜ୍ଞଙ୍କ ସହ କଥା ହେବାକୁ ଚାହୁଁଛନ୍ତି।",
  },
  as: {
    escalationCreated:
      "ঠিক আছে, মই ইয়াক এজন কৃষি বিশেষজ্ঞৰ ওচৰলৈ পঠিয়াইছোঁ। আপোনাৰ টিকট নম্বৰ {{ticket}}। {{kendra}} ৰ বিষয়াই আঠচল্লিশ ঘণ্টাৰ ভিতৰত আপোনাৰ সৈতে যোগাযোগ কৰিব।",
    escalationFailed:
      "এতিয়া বিশেষজ্ঞ বিভাগলৈ টিকট পঠিয়াব পৰা নগ'ল। অনুগ্ৰহ কৰি কিষাণ কল চেণ্টাৰ 1800-180-1551 ত পোনপটীয়াকৈ ফোন কৰক।",
    escalationOffer:
      "আপুনি কৃষি বিশেষজ্ঞৰ সৈতে পোনপটীয়াকৈ কথা পাতিব বিচাৰিলে, কেৱল কওক যে বিশেষজ্ঞৰ সৈতে কথা পাতিব বিচাৰে।",
  },
};

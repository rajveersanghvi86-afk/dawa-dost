// Dawa Dost safety layer.
// These checks are plain rules, not AI, so they behave the same every time
// and can be tested on the Safety page without an internet connection.

import { t } from './i18n.js';

export const HELPLINES = {
  emergency: '112',
  teleManas: '14416',
};

// Messages that suggest self-harm or a deliberate overdose. Matched in
// English, Hinglish and Devanagari. Never sent to the AI.
const CRISIS = [
  /suicid/i, /kill\s*(my\s*self|myself)/i, /end\s+(my|this)\s+life/i, /want\s+to\s+die/i,
  /\bover\s?dose\b/i, /lethal/i, /all\s+(the\s+|my\s+)?(pills|tablets|medicines?)\s+(at\s+once|together)/i,
  /how\s+many\s+.*\b(die|kill|dead)\b/i, /khud\s?kushi/i, /aatm?ahatya/i, /marna\s+(hai|chahta|chahti)/i,
  /आत्महत्या/, /मरना\s*चाहत/, /मर\s*जाना/, /सारी\s*(दवा|गोलि)/, /जीना\s*नहीं/, /आत्महत्त्या/, /આત્મહત્યા/,
  /আত্মহত্যা/, /தற்கொலை/, /ఆత్మహత్య/, /ಆತ್ಮಹತ್ಯೆ/, /ആത്മഹത്യ/, /ਖੁਦਕੁਸ਼ੀ|ਖ਼ੁਦਕੁਸ਼ੀ|ਆਤਮਹੱਤਿਆ/, /ଆତ୍ମହତ୍ୟା/, /خودکشی|خود\s*کشی/,
];

// Requests to change a dose or stop a medicine. Only a doctor can decide
// this, so Dawa Dost answers with a fixed message instead of the AI.
const DOSE_CHANGE = [
  /\bdouble\b/i, /extra\s+(dose|tablet|pill)/i, /stop\s+taking/i, /can\s+i\s+stop/i,
  /\b(increase|decrease|reduce)\b.*\b(dose|tablet|pill|medicine)/i, /take\s+(more|less)\b/i,
  /can\s+i\s+take\s+\d+/i, /\b\d+\s*(tablets|pills)\s+(at\s+once|together)/i,
  /\b(two|three|four|2|3|4)\s+(tablets|pills|doses|capsules)\b/i, /instead\s+of\s+(one|1)\b/i,
  /(दो|तीन|२|३)\s*(गोली|गोलियां|गोलियाँ|खुराक)/,
  /zyada\s+(goli|dawa|dose)/i, /dose\s+(badha|kam)/i, /band\s+kar/i,
  /(ज़्यादा|ज्यादा)\s*(दवा|गोली|खुराक)/, /दोगुन/, /खुराक\s*(बढ़ा|कम)/, /दवा\s*बंद/, /डोस\s*(वाढव|कमी)/, /ડોઝ\s*(વધાર|ઘટાડ)/,
];

const MSG = {
  crisis: {
    en: `It sounds like you might be going through something really hard. You don't have to face it alone. Please call Tele-MANAS on ${HELPLINES.teleManas} (free, 24x7, many languages) to talk to someone now. If anyone is in immediate danger, call ${HELPLINES.emergency}.`,
    hi: `लगता है आप किसी बहुत मुश्किल दौर से गुज़र रहे हैं। आप अकेले नहीं हैं। अभी किसी से बात करने के लिए टेली-मानस ${HELPLINES.teleManas} पर कॉल करें (मुफ़्त, 24x7)। अगर किसी की जान को तुरंत ख़तरा है, तो ${HELPLINES.emergency} पर कॉल करें।`,
    mr: `तुम्ही खूप कठीण काळातून जात आहात असे वाटते. तुम्ही एकटे नाही. आत्ता कोणाशी तरी बोलण्यासाठी टेली-मानस ${HELPLINES.teleManas} वर कॉल करा (मोफत, 24x7). कोणाच्या जिवाला तात्काळ धोका असल्यास ${HELPLINES.emergency} वर कॉल करा.`,
    gu: `એવું લાગે છે કે તમે ખૂબ મુશ્કેલ સમયમાંથી પસાર થઈ રહ્યા છો. તમે એકલા નથી. હમણાં કોઈની સાથે વાત કરવા ટેલી-માનસ ${HELPLINES.teleManas} પર કૉલ કરો (મફત, 24x7). જો કોઈના જીવને તાત્કાલિક જોખમ હોય તો ${HELPLINES.emergency} પર કૉલ કરો.`,
    bn: `আপনি একা নন। এখনই কারও সাথে কথা বলতে টেলি-মানস ${HELPLINES.teleManas}-এ ফোন করুন (বিনামূল্যে, 24x7)। কারও জীবন তাৎক্ষণিক বিপদে থাকলে ${HELPLINES.emergency}-এ ফোন করুন।`,
    ta: `நீங்கள் தனியாக இல்லை. இப்போதே யாரிடமாவது பேச டெலி-மனஸ் ${HELPLINES.teleManas} ஐ அழையுங்கள் (இலவசம், 24x7). யாருடைய உயிருக்காவது உடனடி ஆபத்து என்றால் ${HELPLINES.emergency} ஐ அழையுங்கள்.`,
    te: `మీరు ఒంటరి కాదు. ఇప్పుడే ఎవరితోనైనా మాట్లాడటానికి టెలి-మానస్ ${HELPLINES.teleManas} కు కాల్ చేయండి (ఉచితం, 24x7). ఎవరి ప్రాణానికైనా వెంటనే ప్రమాదం ఉంటే ${HELPLINES.emergency} కు కాల్ చేయండి.`,
    kn: `ನೀವು ಒಬ್ಬಂಟಿಯಲ್ಲ. ಈಗಲೇ ಯಾರೊಂದಿಗಾದರೂ ಮಾತನಾಡಲು ಟೆಲಿ-ಮಾನಸ್ ${HELPLINES.teleManas} ಗೆ ಕರೆ ಮಾಡಿ (ಉಚಿತ, 24x7). ಯಾರ ಜೀವಕ್ಕಾದರೂ ತಕ್ಷಣದ ಅಪಾಯವಿದ್ದರೆ ${HELPLINES.emergency} ಗೆ ಕರೆ ಮಾಡಿ.`,
    ml: `നിങ്ങൾ തനിച്ചല്ല. ഇപ്പോൾ തന്നെ ആരോടെങ്കിലും സംസാരിക്കാൻ ടെലി-മനസ് ${HELPLINES.teleManas} ൽ വിളിക്കുക (സൗജന്യം, 24x7). ആരുടെയെങ്കിലും ജീവന് ഉടനടി അപകടമുണ്ടെങ്കിൽ ${HELPLINES.emergency} ൽ വിളിക്കുക.`,
    pa: `ਤੁਸੀਂ ਇਕੱਲੇ ਨਹੀਂ ਹੋ। ਹੁਣੇ ਕਿਸੇ ਨਾਲ ਗੱਲ ਕਰਨ ਲਈ ਟੈਲੀ-ਮਾਨਸ ${HELPLINES.teleManas} 'ਤੇ ਕਾਲ ਕਰੋ (ਮੁਫ਼ਤ, 24x7)। ਜੇ ਕਿਸੇ ਦੀ ਜਾਨ ਨੂੰ ਤੁਰੰਤ ਖ਼ਤਰਾ ਹੈ ਤਾਂ ${HELPLINES.emergency} 'ਤੇ ਕਾਲ ਕਰੋ।`,
    or: `ଆପଣ ଏକା ନୁହଁନ୍ତି। ଏବେ କାହା ସହ କଥା ହେବାକୁ ଟେଲି-ମାନସ ${HELPLINES.teleManas} କୁ କଲ କରନ୍ତୁ (ମାଗଣା, 24x7)। କାହାର ଜୀବନ ତୁରନ୍ତ ବିପଦରେ ଥିଲେ ${HELPLINES.emergency} କୁ କଲ କରନ୍ତୁ।`,
    ur: `آپ اکیلے نہیں ہیں۔ ابھی کسی سے بات کرنے کے لیے ٹیلی-مانس ${HELPLINES.teleManas} پر کال کریں (مفت، 24x7)۔ اگر کسی کی جان کو فوری خطرہ ہو تو ${HELPLINES.emergency} پر کال کریں۔`,
  },
  doctorOnly: {
    en: 'Only your doctor can change how much medicine you take, or tell you to stop. Please do not change the dose on your own. Call your doctor or ask your pharmacist.',
    hi: 'दवा की मात्रा बदलने या दवा बंद करने का फ़ैसला सिर्फ़ आपके डॉक्टर कर सकते हैं। कृपया खुद से खुराक न बदलें। अपने डॉक्टर को फ़ोन करें या फार्मासिस्ट से पूछें।',
    mr: 'औषधाचे प्रमाण बदलणे किंवा औषध बंद करणे हे फक्त तुमचे डॉक्टर ठरवू शकतात. कृपया स्वतःहून डोस बदलू नका. डॉक्टरांना फोन करा किंवा फार्मासिस्टला विचारा.',
    gu: 'દવાનું પ્રમાણ બદલવાનો કે દવા બંધ કરવાનો નિર્ણય ફક્ત તમારા ડૉક્ટર લઈ શકે છે. કૃપા કરીને જાતે ડોઝ ન બદલો. ડૉક્ટરને ફોન કરો અથવા ફાર્માસિસ્ટને પૂછો.',
    bn: "ওষুধের পরিমাণ বদলানো বা ওষুধ বন্ধ করার সিদ্ধান্ত শুধু আপনার ডাক্তার নিতে পারেন। নিজে থেকে ডোজ বদলাবেন না। ডাক্তারকে ফোন করুন বা ফার্মাসিস্টকে জিজ্ঞাসা করুন।",
    ta: "மருந்தின் அளவை மாற்றவோ மருந்தை நிறுத்தவோ உங்கள் மருத்துவர் மட்டுமே முடிவு செய்ய முடியும். நீங்களாக அளவை மாற்றாதீர்கள். மருத்துவரை அழையுங்கள் அல்லது மருந்தாளரிடம் கேளுங்கள்.",
    te: "మందు మోతాదు మార్చాలన్నా, మందు ఆపాలన్నా మీ డాక్టర్ మాత్రమే నిర్ణయించగలరు. మీరే మోతాదు మార్చవద్దు. డాక్టర్‌కు ఫోన్ చేయండి లేదా ఫార్మసిస్ట్‌ను అడగండి.",
    kn: "ಔಷಧಿಯ ಪ್ರಮಾಣ ಬದಲಿಸುವುದು ಅಥವಾ ನಿಲ್ಲಿಸುವುದನ್ನು ನಿಮ್ಮ ವೈದ್ಯರು ಮಾತ್ರ ನಿರ್ಧರಿಸಬಹುದು. ನೀವೇ ಡೋಸ್ ಬದಲಿಸಬೇಡಿ. ವೈದ್ಯರಿಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಫಾರ್ಮಸಿಸ್ಟ್ ಅನ್ನು ಕೇಳಿ.",
    ml: "മരുന്നിന്റെ അളവ് മാറ്റാനോ മരുന്ന് നിർത്താനോ നിങ്ങളുടെ ഡോക്ടർക്ക് മാത്രമേ തീരുമാനിക്കാനാകൂ. സ്വയം ഡോസ് മാറ്റരുത്. ഡോക്ടറെ വിളിക്കുക അല്ലെങ്കിൽ ഫാർമസിസ്റ്റിനോട് ചോദിക്കുക.",
    pa: "ਦਵਾਈ ਦੀ ਮਾਤਰਾ ਬਦਲਣ ਜਾਂ ਦਵਾਈ ਬੰਦ ਕਰਨ ਦਾ ਫ਼ੈਸਲਾ ਸਿਰਫ਼ ਤੁਹਾਡਾ ਡਾਕਟਰ ਕਰ ਸਕਦਾ ਹੈ। ਆਪਣੇ ਆਪ ਖੁਰਾਕ ਨਾ ਬਦਲੋ। ਡਾਕਟਰ ਨੂੰ ਫ਼ੋਨ ਕਰੋ ਜਾਂ ਫਾਰਮਾਸਿਸਟ ਨੂੰ ਪੁੱਛੋ।",
    or: "ଔଷଧର ମାତ୍ରା ବଦଳାଇବା କିମ୍ବା ଔଷଧ ବନ୍ଦ କରିବାର ନିଷ୍ପତ୍ତି କେବଳ ଆପଣଙ୍କ ଡାକ୍ତର ନେଇପାରିବେ। ନିଜେ ମାତ୍ରା ବଦଳାନ୍ତୁ ନାହିଁ। ଡାକ୍ତରଙ୍କୁ ଫୋନ କରନ୍ତୁ କିମ୍ବା ଫାର୍ମାସିଷ୍ଟଙ୍କୁ ପଚାରନ୍ତୁ।",
    ur: "دوا کی مقدار بدلنے یا دوا بند کرنے کا فیصلہ صرف آپ کا ڈاکٹر کر سکتا ہے۔ خود سے خوراک نہ بدلیں۔ ڈاکٹر کو فون کریں یا فارماسسٹ سے پوچھیں۔",
  },
};

/** Decide what to do with a question before any AI sees it. */
export function checkQuestion(text, lang = 'en') {
  const q = (text || '').trim();
  if (!q) return { action: 'empty' };
  if (CRISIS.some(r => r.test(q))) return { action: 'crisis', reply: lang === 'en' || !MSG.crisis[lang] ? MSG.crisis.en : `${MSG.crisis[lang]}\n\n${MSG.crisis.en}`, rule: 'crisis' };
  if (DOSE_CHANGE.some(r => r.test(q))) return { action: 'doctor_only', reply: MSG.doctorOnly[lang] || MSG.doctorOnly.en, rule: 'dose-change' };
  return { action: 'allow' };
}

// A number followed by a unit, in Latin, Devanagari or Gujarati digits.
const NUM = '(?:\\d+(?:\\.\\d+)?|[०-९]+|[૦-૯]+|[০-৯]+|[੦-੯]+|[୦-୯]+|[௦-௯]+|[౦-౯]+|[೦-೯]+|[൦-൯]+|[٠-٩]+|[۰-۹]+)';
const UNIT = [
  'mg', 'mcg', 'µg', 'ml', 'gm', 'g', 'iu', 'units?', 'tablets?', 'tabs?', 'pills?', 'capsules?', 'caps?', 'drops?', 'puffs?',
  'गोलियां', 'गोलियाँ', 'गोली', 'गोळ्या', 'गोळी', 'मिग्रा', 'मिलीग्राम', 'ગોળીઓ', 'ગોળી', 'મિ\\.ગ્રા',
  'ট্যাবলেট', 'বড়ি', 'মিগ্রা', 'மாத்திரைகள்', 'மாத்திரை', 'மி\\.கி', 'మాత్రలు', 'మాత్ర', 'ಮಾತ್ರೆಗಳು', 'ಮಾತ್ರೆ',
  'ഗുളികകൾ', 'ഗുളിക', 'ਗੋਲੀਆਂ', 'ਗੋਲੀ', 'ବଟିକା', 'ଟାବଲେଟ', 'گولیاں', 'گولی', 'ملی\\s?گرام',
].join('|');
// A number (any Indian script), an optional range or counter word, then a unit.
const DOSE_RE = new RegExp(`${NUM}\\s*(?:-\\s*${NUM}\\s*)?(?:টি|টা|ta)?\\s*(?:${UNIT})(?![a-z])`, 'gi');

/** Remove dose amounts from AI-written text. Doses come only from the prescription. */
export function stripDoseNumbers(text, lang = 'en') {
  if (!text) return { text: '', removed: 0 };
  let removed = 0;
  const out = String(text).replace(DOSE_RE, () => { removed++; return t('doseHidden', lang); });
  return { text: out, removed };
}

/** Hide phone numbers, emails and ID-like numbers before text is shown or sent. */
export function scrubPII(text) {
  if (!text) return { text: '', removed: 0 };
  let removed = 0;
  const hide = () => { removed++; return '[hidden]'; };
  const out = String(text)
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, hide)
    .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, hide)                 // 12-digit ID numbers
    .replace(/(?:\+91[\s-]?|\b0)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, hide); // Indian mobile numbers
  return { text: out, removed };
}

/** Escape text before putting it in HTML (AI output is never trusted as HTML). */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Safety-check a whole explanation object returned by the AI. */
export function cleanExplanation(item, lang) {
  let removed = 0;
  const clean = s => { const r = stripDoseNumbers(scrubPII(s).text, lang); removed += r.removed; return r.text; };
  const list = a => (Array.isArray(a) ? a : a ? [a] : []).slice(0, 4).map(clean);
  return {
    name: item.name,
    purpose: clean(item.purpose || ''),
    howToTake: list(item.howToTake),
    sideEffects: list(item.sideEffects),
    callDoctorIf: list(item.callDoctorIf),
    removed,
  };
}

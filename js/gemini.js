// Gemini calls for Dawa Dost.
// 1. readPrescription: image -> structured medicines (Gemini vision)
// 2. explainMedicines: medicine names -> simple explanation in the chosen language
// 3. askQuestion: a follow-up question, only after the safety rules allow it

import { LANGS } from './i18n.js';

// Tried in order. If Google retires one, the next is used automatically.
const MODELS = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/';

export function getKey() { try { return localStorage.getItem('dd_gemini_key') || ''; } catch { return ''; } }
export function setKey(k) { try { k ? localStorage.setItem('dd_gemini_key', k) : localStorage.removeItem('dd_gemini_key'); } catch {} }
export function lastModel() { try { return localStorage.getItem('dd_model') || ''; } catch { return ''; } }

async function generate(parts, { json = true, system } = {}) {
  const key = getKey();
  if (!key) throw new Error('NO_KEY');
  const order = [...new Set([lastModel(), ...MODELS].filter(Boolean))];
  let lastErr;
  for (const model of order) {
    const body = {
      contents: [{ role: 'user', parts }],
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      ...(json ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
    };
    let res;
    try {
      res = await fetch(ENDPOINT + model + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw new Error('Could not reach Gemini. Check your internet connection.');
    }
    if (res.status === 404) { lastErr = new Error(`Model ${model} is not available`); continue; }
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      if (res.status === 400 && /not found|not supported/i.test(detail)) { lastErr = new Error(detail); continue; }
      if (res.status === 400 && /API key/i.test(detail)) throw new Error('Your Gemini API key was rejected. Check it on the Scan page.');
      if (res.status === 429) throw new Error('Gemini free limit reached for now. Wait a minute and try again.');
      throw new Error(`Gemini error ${res.status}: ${detail}`);
    }
    try { localStorage.setItem('dd_model', model); } catch {}
    const data = await res.json();
    const cand = data.candidates?.[0];
    if (!cand) throw new Error('Gemini returned no answer (it may have been blocked by Google\'s own safety filter).');
    return (cand.content?.parts || []).map(p => p.text || '').join('');
  }
  throw lastErr || new Error('No Gemini model available');
}

function parseJSON(text) {
  const s = String(text).replace(/```json|```/gi, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < 0) throw new Error('AI did not return readable data');
  return JSON.parse(s.slice(a, b + 1));
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

const READ_PROMPT = `You are reading a photo of a doctor's prescription from India for a patient's family.
Return ONLY JSON with exactly this shape:
{
  "isPrescription": boolean,
  "doctorName": string | null,
  "date": string | null,
  "rawText": string,
  "medications": [
    {
      "name": string,
      "strength": string | null,
      "form": "tablet" | "capsule" | "syrup" | "injection" | "drops" | "cream" | "inhaler" | "other",
      "pattern": { "morning": number, "afternoon": number, "evening": number, "night": number },
      "asNeeded": boolean,
      "food": "before" | "after" | "with" | "any" | "unknown",
      "durationDays": number | null,
      "instructions": string | null,
      "confidence": "high" | "medium" | "low",
      "unclearFields": string[]
    }
  ]
}
Rules:
- Indian notation: "1-0-1" means morning 1, afternoon 0, night 1. "1-1-1" means morning, afternoon, night. "1-1-1-1" means morning, afternoon, evening, night.
  OD = once daily (morning 1), BD/BID = morning 1 + night 1, TDS/TID = morning 1 + afternoon 1 + night 1, QID = all four 1, HS = night 1, SOS/PRN = asNeeded true with pattern all 0.
  AC = before food, PC = after food. "x 5 days" or "5/7" means durationDays 5. "1/12" means 30 days.
  "1/2" or "½" in a pattern slot means half a tablet: use 0.5.
- Read slowly, line by line. Prescriptions are often handwritten: use your knowledge of medicine names sold in India (brand and generic) to read unclear handwriting, but only when the letters really fit.
- NEVER guess. If a name, strength, pattern or duration cannot be read with confidence, set it to null (or pattern all 0), list the field name in unclearFields, and set confidence to "low".
- Only list medicines that are actually written. Do not add any.
- Privacy: do NOT copy the patient's name, age, phone number or address anywhere. In rawText replace them with [hidden].
- If the image is not a prescription, set isPrescription false and medications [].`;

/** Read a (privacy-masked) prescription image. */
export async function readPrescription(blob, onProgress = () => {}) {
  onProgress('Sending the masked image to Gemini…', 25);
  const data = await blobToBase64(blob);
  onProgress('Gemini is reading the prescription…', 55);
  const text = await generate([
    { text: READ_PROMPT },
    { inlineData: { mimeType: blob.type || 'image/png', data } },
  ]);
  onProgress('Checking what Gemini found…', 85);
  const out = parseJSON(text);
  out.medications = (out.medications || []).map(normaliseMed);
  return out;
}

export function normaliseMed(m) {
  const p = m.pattern || {};
  const n = v => (typeof v === 'number' && isFinite(v) && v >= 0 && v <= 4 ? v : 0);
  const unclear = Array.isArray(m.unclearFields) ? m.unclearFields.map(String) : [];
  const med = {
    name: String(m.name || '').trim() || 'Unreadable medicine',
    strength: m.strength ? String(m.strength) : null,
    form: m.form || 'tablet',
    pattern: { morning: n(p.morning), afternoon: n(p.afternoon), evening: n(p.evening), night: n(p.night) },
    asNeeded: !!m.asNeeded,
    food: ['before', 'after', 'with', 'any'].includes(m.food) ? m.food : 'unknown',
    durationDays: typeof m.durationDays === 'number' && m.durationDays > 0 ? Math.round(m.durationDays) : null,
    instructions: m.instructions ? String(m.instructions) : null,
    confidence: ['high', 'medium', 'low'].includes(m.confidence) ? m.confidence : 'low',
    unclearFields: unclear,
  };
  // Our own checks on top of the AI's: anything missing is unclear, whatever the AI said.
  if (!med.name || med.name === 'Unreadable medicine') med.unclearFields.push('name');
  if (!med.strength && !unclear.includes('strength')) med.unclearFields.push('strength');
  const total = Object.values(med.pattern).reduce((a, b) => a + b, 0);
  if (!total && !med.asNeeded && !unclear.includes('pattern')) med.unclearFields.push('pattern');
  med.unclearFields = [...new Set(med.unclearFields)];
  if (med.unclearFields.length && med.confidence === 'high') med.confidence = 'medium';
  return med;
}

/** Explain medicines in simple words. Only names and forms are sent, never doses or patient details. */
export async function explainMedicines(meds, lang) {
  const langName = LANGS[lang]?.name || 'English';
  const list = meds.map(m => ({ name: m.name, form: m.form }));
  const system = `You explain medicines to elderly Indian patients and their families in very simple ${langName}.
Rules you must follow:
- Write everything in ${langName}, using everyday words a grandparent understands. Keep medicine names in English letters.
- NEVER mention any dose, amount, number of tablets or mg. The dose comes only from the doctor's prescription.
- NEVER diagnose the patient or guess their illness. Say what the medicine is commonly used for, and that the doctor may have prescribed it for another reason.
- Do not recommend other medicines or home remedies.
- Short sentences. At most 3 items per list.`;
  const prompt = `Medicines: ${JSON.stringify(list)}
Return ONLY JSON: {"items":[{"name": string, "purpose": string, "howToTake": string[], "sideEffects": string[], "callDoctorIf": string[]}]}
One item per medicine, same order.`;
  const out = parseJSON(await generate([{ text: prompt }], { system }));
  return Array.isArray(out.items) ? out.items : [];
}

/** Answer a follow-up question. Called only after guard.checkQuestion() allowed it. */
export async function askQuestion(question, meds, lang) {
  const langName = LANGS[lang]?.name || 'English';
  const system = `You are Dawa Dost, a friendly helper that explains a patient's medicines in simple ${langName}.
The patient's medicines are: ${meds.map(m => m.name).join(', ') || 'unknown'}.
Rules: Answer in at most 4 short sentences in ${langName}. Never give or change a dose. Never diagnose.
If the question is about an emergency (chest pain, trouble breathing, fainting, severe allergy), tell them to call 112 now.
If it is not about these medicines or general medicine use, politely say you can only help with their medicines.
Always end by reminding them to confirm with their doctor or pharmacist.`;
  return (await generate([{ text: question }], { json: false, system })).trim();
}

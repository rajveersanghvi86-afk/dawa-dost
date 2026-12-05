// Basic mode: reads a printed prescription on this device with Tesseract OCR
// (no AI key needed). It is less accurate
// than Gemini, and the app labels its results as "Basic mode".

import { normaliseMed } from './gemini.js';

const DRUGS = [
  'amoxicillin','amoxycillin','ibuprofen','aspirin','acetaminophen','paracetamol','lisinopril',
  'warfarin','metformin','atorvastatin','levothyroxine','omeprazole','amlodipine','metoprolol',
  'losartan','gabapentin','sertraline','fluoxetine','citalopram','escitalopram','alprazolam',
  'lorazepam','clonazepam','hydrocodone','oxycodone','tramadol','codeine','morphine','azithromycin',
  'doxycycline','ciprofloxacin','clindamycin','metronidazole','trimethoprim','prednisone',
  'dexamethasone','hydrocortisone','furosemide','spironolactone','hydrochlorothiazide','atenolol',
  'carvedilol','verapamil','diltiazem','digoxin','simvastatin','rosuvastatin','pantoprazole',
  'ranitidine','cetirizine','loratadine','diphenhydramine','penicillin','ampicillin','erythromycin',
  'tetracycline','rifampicin','isoniazid','augmentin','prednisolone','methylprednisolone','insulin',
  'glipizide','glyburide','sitagliptin','bisoprolol','ramipril','enalapril','clopidogrel',
  'rivaroxaban','apixaban','dabigatran','naproxen','diclofenac','celecoxib','meloxicam','indomethacin',
  'ondansetron','metoclopramide','loperamide','famotidine','esomeprazole','lansoprazole','acyclovir',
  'oseltamivir','tamiflu','montelukast','salbutamol','albuterol','fluticasone','budesonide',
  'ipratropium','tiotropium','theophylline','fexofenadine','chlorphenamine','hydroxychloroquine',
  'chloroquine','azathioprine','cyclosporine','tacrolimus','methotrexate','leflunomide',
  'sulfasalazine','hydroxyzine','promethazine','quetiapine','olanzapine','risperidone','aripiprazole',
  'haloperidol','lithium','valproate','carbamazepine','lamotrigine','topiramate','phenytoin',
  'levetiracetam','clonidine','guanfacine','methylphenidate','amphetamine','bupropion','venlafaxine',
  'duloxetine','mirtazapine','trazodone','sildenafil','tadalafil','finasteride','tamsulosin',
  'oxybutynin','tolterodine','alendronate','risedronate','calcitonin','raloxifene','zoledronic',
  'donepezil','memantine','rivastigmine','galantamine','allopurinol','colchicine','febuxostat',
  'probenecid','lactulose','bisacodyl','senna','polyethylene glycol','docusate','sucralfate',
  'misoprostol','hyoscine','dicycloverine','amitriptyline','nortriptyline','imipramine','clomipramine',
  'propranolol','nebivolol','sotalol','flecainide','amiodarone','nifedipine','felodipine','nitrates',
  'isosorbide','nitroglycerin','heparin','enoxaparin','fondaparinux','alteplase','doxorubicin',
  'cyclophosphamide','paclitaxel','carboplatin','cisplatin','imatinib','erlotinib','sunitinib',
  'sorafenib','adalimumab','infliximab','etanercept','rituximab','betamethasone','triamcinolone',
  'fluocinonide','ketoconazole','fluconazole','itraconazole','voriconazole','clotrimazole',
  'albendazole','mebendazole','ivermectin','praziquantel','chlorpromazine','thioridazine',
  'fluphenazine','perphenazine','midazolam','diazepam','temazepam','nitrazepam','zopiclone','zolpidem',
  'fentanyl','buprenorphine','naltrexone','naloxone','pravastatin','fluvastatin','pitavastatin',
  'linagliptin','saxagliptin','alogliptin','empagliflozin','dapagliflozin','pioglitazone',
  'rosiglitazone','acarbose','miglitol','liraglutide','semaglutide','dulaglutide','exenatide',
  'rabeprazole','domperidone','telmisartan','olmesartan','glimepiride','vildagliptin','teneligliptin',
  'cefixime','cefuroxime','levocetirizine','aceclofenac','thyroxine','vitamin','calcium','folic',
  'iron',
];

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  return dp[a.length][b.length];
}

function findDrug(line) {
  const words = line.toLowerCase().match(/[a-z]{4,}/g) || [];
  for (const w of words) {
    for (const d of DRUGS) {
      if (w === d) return { drug: d, fuzzy: false };
    }
  }
  for (const w of words) {
    if (w.length < 6) continue;
    for (const d of DRUGS) {
      if (d.length < 6) continue;
      const dist = levenshtein(w, d);
      if (dist <= Math.min(2, Math.floor(d.length / 5))) return { drug: d, fuzzy: true };
    }
  }
  return null;
}

function parsePattern(line) {
  const p = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  const num = s => (s === '½' || s === '1/2' ? 0.5 : parseFloat(s) || 0);
  let m = line.match(/\b([0-2]|½|1\/2)\s*-\s*([0-2]|½|1\/2)\s*-\s*([0-2]|½|1\/2)(?:\s*-\s*([0-2]|½|1\/2))?\b/);
  if (m) {
    if (m[4] !== undefined) { p.morning = num(m[1]); p.afternoon = num(m[2]); p.evening = num(m[3]); p.night = num(m[4]); }
    else { p.morning = num(m[1]); p.afternoon = num(m[2]); p.night = num(m[3]); }
    return { pattern: p, asNeeded: false };
  }
  const l = line.toLowerCase();
  if (/\b(sos|prn)\b|as needed|when needed|if required/.test(l)) return { pattern: p, asNeeded: true };
  if (/\bqid\b|four times/.test(l)) Object.assign(p, { morning: 1, afternoon: 1, evening: 1, night: 1 });
  else if (/\b(tds|tid)\b|thrice|three times/.test(l)) Object.assign(p, { morning: 1, afternoon: 1, night: 1 });
  else if (/\b(bd|bid)\b|twice/.test(l)) Object.assign(p, { morning: 1, night: 1 });
  else if (/\b(hs)\b|bedtime|at night/.test(l)) p.night = 1;
  else if (/\bod\b|once daily|once a day/.test(l)) p.morning = 1;
  return { pattern: p, asNeeded: false };
}

function parseLine(line, confidence) {
  const hit = findDrug(line);
  if (!hit) return null;
  const l = line.toLowerCase();
  const strength = (line.match(/\d+(?:\.\d+)?\s*(?:mg|mcg|ml|g|iu)\b/i) || [null])[0];
  const { pattern, asNeeded } = parsePattern(line);
  const food = /\b(ac)\b|before (food|meal|breakfast|lunch|dinner)|empty stomach/.test(l) ? 'before'
    : /\b(pc)\b|after (food|meal|breakfast|lunch|dinner)/.test(l) ? 'after'
    : /with (food|meal)/.test(l) ? 'with' : 'unknown';
  const dur = l.match(/(?:x|for)?\s*(\d+)\s*(day|days|d\b|week|weeks|month|months)/);
  let durationDays = null;
  if (dur) durationDays = +dur[1] * (/week/.test(dur[2]) ? 7 : /month/.test(dur[2]) ? 30 : 1);
  const unclear = [];
  if (hit.fuzzy) unclear.push('name');
  return normaliseMed({
    name: hit.drug.charAt(0).toUpperCase() + hit.drug.slice(1),
    strength, form: /syrup|\bsyp\b/.test(l) ? 'syrup' : /\bcap/.test(l) ? 'capsule' : 'tablet',
    pattern, asNeeded, food, durationDays,
    confidence: hit.fuzzy || confidence < 70 ? 'low' : confidence < 85 ? 'medium' : 'high',
    unclearFields: unclear,
  });
}

async function toGrayBlob(blob) {
  const img = await createImageBitmap(blob);
  const scale = Math.min(1, 1600 / img.width);
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const g = Math.max(d.data[i], d.data[i + 1], d.data[i + 2]); // erases coloured ruled lines
    d.data[i] = d.data[i + 1] = d.data[i + 2] = g;
  }
  ctx.putImageData(d, 0, 0);
  return new Promise(r => c.toBlob(r, 'image/png'));
}

export async function readBasic(blob, onProgress = () => {}) {
  if (!window.Tesseract) throw new Error('Basic mode needs the Tesseract OCR library, which failed to load. Check your internet connection once, then try again.');
  onProgress('Cleaning up the image…', 10);
  const clean = await toGrayBlob(blob);
  const worker = await window.Tesseract.createWorker('eng', 1, {
    logger: m => { if (m.status === 'recognizing text') onProgress(`Reading text on this device… ${Math.round(m.progress * 100)}%`, 20 + m.progress * 65); },
  });
  await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
  const { data } = await worker.recognize(clean);
  await worker.terminate();
  onProgress('Finding medicines…', 92);
  const seen = new Set();
  const medications = data.text.split('\n').map(l => parseLine(l, data.confidence)).filter(m => {
    if (!m || seen.has(m.name)) return false;
    seen.add(m.name); return true;
  });
  const doctor = (data.text.match(/dr\.?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z.]+){0,2})/i) || [])[0] || null;
  return { isPrescription: medications.length > 0, doctorName: doctor, date: null, rawText: data.text, medications, ocrConfidence: Math.round(data.confidence) };
}

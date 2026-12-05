// Hand-checked list of well-known medicine clashes.
// Kept as fixed rules on purpose: an AI should not be the one deciding
// whether two medicines are dangerous together.

const RULES = [
  { drugs: ['warfarin', 'aspirin'], level: 'high', message: 'Aspirin together with Warfarin raises the risk of serious bleeding. Check with your doctor before taking both.' },
  { drugs: ['warfarin', 'ibuprofen'], level: 'high', message: 'Ibuprofen together with Warfarin raises the risk of serious bleeding. Check with your doctor.' },
  { drugs: ['warfarin', 'naproxen'], level: 'high', message: 'Naproxen together with Warfarin raises the risk of bleeding. Check with your doctor.' },
  { drugs: ['warfarin', 'diclofenac'], level: 'high', message: 'Diclofenac together with Warfarin raises the risk of bleeding. Check with your doctor.' },
  { drugs: ['sertraline', 'tramadol'], level: 'high', message: 'Sertraline with Tramadol can cause serotonin syndrome (fever, shaking, fast heartbeat). Ask your doctor.' },
  { drugs: ['fluoxetine', 'tramadol'], level: 'high', message: 'Fluoxetine with Tramadol can cause serotonin syndrome. Ask your doctor.' },
  { drugs: ['metoprolol', 'verapamil'], level: 'high', message: 'Both slow the heart. Together they can make the heartbeat dangerously slow. Ask your doctor.' },
  { drugs: ['lisinopril', 'spironolactone'], level: 'medium', message: 'Together these can raise potassium in the blood. Your doctor may want blood tests.' },
  { drugs: ['ramipril', 'spironolactone'], level: 'medium', message: 'Together these can raise potassium in the blood. Your doctor may want blood tests.' },
  { drugs: ['lisinopril', 'ibuprofen'], level: 'medium', message: 'Ibuprofen can weaken Lisinopril and strain the kidneys.' },
  { drugs: ['atorvastatin', 'clarithromycin'], level: 'medium', message: 'Clarithromycin can raise Atorvastatin levels and cause muscle pain. Tell your doctor if muscles ache.' },
  { drugs: ['clopidogrel', 'omeprazole'], level: 'medium', message: 'Omeprazole can make Clopidogrel work less well. Ask your doctor whether a different stomach medicine is better.' },
  { drugs: ['metformin', 'furosemide'], level: 'medium', message: 'Furosemide can change sugar control with Metformin. Keep checking blood sugar.' },
];

export function detectInteractions(medications) {
  const names = (medications || []).map(m => String(m.name || '').toLowerCase());
  return RULES
    .filter(r => r.drugs.every(d => names.some(n => n.includes(d))))
    .map(r => ({ level: r.level, message: r.message, source: 'rule' }));
}

export const INTERACTION_RULE_COUNT = RULES.length;

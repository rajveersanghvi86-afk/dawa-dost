// Turns the structured medicines into the pill chart.
// This part is plain code, not AI: the chart only ever shows what was read
// from the prescription.

import { t } from './i18n.js';
import { esc } from './guard.js';

export const SLOTS = [
  { key: 'morning', ico: '☀️', cls: 'm' },
  { key: 'afternoon', ico: '🌤️', cls: 'a' },
  { key: 'evening', ico: '🌇', cls: 'e' },
  { key: 'night', ico: '🌙', cls: 'n' },
];

function pillIcons(count, form) {
  if (!count) return '';
  const ico = form === 'syrup' ? '🥄' : form === 'drops' ? '💧' : form === 'inhaler' ? '🌬️' : form === 'cream' ? '🧴' : form === 'injection' ? '💉' : '💊';
  const whole = Math.floor(count);
  const half = count - whole >= 0.5;
  return ico.repeat(whole) + (half ? '½' : '');
}

function foodLabel(food, lang) {
  if (food === 'before') return '⏰ ' + t('before', lang);
  if (food === 'after') return t('after', lang);
  if (food === 'with') return t('with', lang);
  return '';
}

export function renderChart(meds, lang) {
  // Only show the evening column if some medicine needs it.
  const slots = SLOTS.filter(s => s.key !== 'evening' || meds.some(m => m.pattern.evening > 0));
  const head = slots.map(s => `<th class="${s.cls}"><span class="t-ico">${s.ico}</span>${esc(t(s.key, lang))}</th>`).join('');
  const rows = meds.map(m => {
    const low = m.unclearFields.includes('pattern') || m.unclearFields.includes('name');
    const strength = m.strength ? `<small><bdi>${esc(m.strength)}</bdi></small>` : '<small class="unclear">⚠️ ? strength</small>';
    const name = `<bdi>${esc(m.name)}</bdi>${strength}${m.durationDays ? `<small>${m.durationDays} ${esc(t('days', lang))}</small>` : ''}`;
    let cells;
    if (m.asNeeded) {
      cells = `<td colspan="${slots.length}"><strong>${esc(t('asNeeded', lang))}</strong></td>`;
    } else if (low) {
      cells = `<td colspan="${slots.length}" class="unclear">⚠️ ${esc(t('confirm', lang))}</td>`;
    } else {
      cells = slots.map(s => {
        const c = m.pattern[s.key];
        return `<td>${c ? `<span class="pills">${pillIcons(c, m.form)}</span><span class="food">${esc(foodLabel(m.food, lang))}</span>` : '<span class="muted">—</span>'}</td>`;
      }).join('');
    }
    return `<tr><td class="name">${name}</td>${cells}</tr>`;
  }).join('');
  return `
    <div class="chart-head"><h3>💊 ${esc(t('chartTitle', lang))}</h3><span class="small">Dawa Dost</span></div>
    <table><thead><tr><th style="text-align:left;padding-left:1rem">${esc(t('medicine', lang))}</th>${head}</tr></thead><tbody>${rows}</tbody></table>
    <div class="chart-foot">${esc(t('notAdvice', lang))}</div>`;
}

/** Spoken summary of the chart, in the chosen language. */
export function chartSpeech(meds, explanations, lang) {
  return meds.map((m, i) => {
    const when = m.asNeeded ? t('asNeeded', lang)
      : SLOTS.filter(s => m.pattern[s.key] > 0).map(s => t(s.key, lang)).join(', ') || t('asDirected', lang);
    const food = m.food === 'before' ? t('before', lang) : m.food === 'after' ? t('after', lang) : m.food === 'with' ? t('with', lang) : '';
    const purpose = explanations?.[i]?.purpose || '';
    return `${m.name}. ${when}. ${food}. ${purpose}`;
  }).join(' … ');
}

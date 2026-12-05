// Extra helpers: photo quality check, calendar reminders, sharing.

import { t } from './i18n.js';
import { SLOTS } from './schedule.js';

/**
 * Check a photo before sending it to the AI.
 * Sharpness = variance of the Laplacian (edges), brightness = mean grey level.
 * Plain maths, no AI. Returns { ok, issues[], sharpness, brightness }.
 */
export async function photoQuality(blob) {
  const bmp = await createImageBitmap(blob);
  const scale = Math.min(1, 700 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const g = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) { g[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; sum += g[p]; }
  const brightness = sum / (w * h);
  let n = 0, mean = 0, m2 = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = g[i - w] + g[i + w] + g[i - 1] + g[i + 1] - 4 * g[i];
      n++; const delta = lap - mean; mean += delta / n; m2 += delta * (lap - mean);
    }
  }
  const sharpness = n > 1 ? m2 / (n - 1) : 0;
  const issues = [];
  if (sharpness < 40) issues.push('blurry');
  if (brightness < 70) issues.push('dark');
  if (brightness > 245) issues.push('washed out');
  if (Math.min(bmp.width, bmp.height) < 500) issues.push('low resolution');
  return { ok: issues.length === 0, issues, sharpness: Math.round(sharpness), brightness: Math.round(brightness) };
}

/** Time for each slot in reminders (can be changed by the user). */
export const DEFAULT_TIMES = { morning: '08:00', afternoon: '13:00', evening: '18:00', night: '21:00' };

function foodText(food, lang) {
  return food === 'before' ? t('before', lang) : food === 'after' ? t('after', lang) : food === 'with' ? t('with', lang) : '';
}

/**
 * Build an .ics calendar file: one daily repeating reminder per time slot,
 * listing the medicines for that slot. Works with Google Calendar and iPhone Calendar.
 */
export function buildICS(meds, lang, times = DEFAULT_TIMES, start = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1); // from tomorrow
  const ymd = `${day.getFullYear()}${pad(day.getMonth() + 1)}${pad(day.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const fold = line => { // ICS lines must be at most 75 octets
    const bytes = new TextEncoder().encode(line);
    if (bytes.length <= 75) return line;
    const out = []; let cur = '';
    for (const ch of line) {
      if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
      cur += ch;
    }
    out.push(cur);
    return out.join('\r\n ');
  };
  const events = [];
  for (const s of SLOTS) {
    const list = meds.filter(m => !m.asNeeded && m.pattern[s.key] > 0);
    if (!list.length) continue;
    const [hh, mm] = (times[s.key] || DEFAULT_TIMES[s.key]).split(':');
    const days = Math.max(...list.map(m => m.durationDays || 30));
    const summary = `💊 ${t(s.key, lang)}: ${list.map(m => m.name).join(', ')}`;
    const desc = list.map(m => `${m.name}${m.strength ? ' ' + m.strength : ''} × ${m.pattern[s.key]}${foodText(m.food, lang) ? ' · ' + foodText(m.food, lang) : ''}`).join('\n')
      + '\n\nDawa Dost · ' + t('notAdvice', lang);
    events.push([
      'BEGIN:VEVENT',
      `UID:dawa-dost-${s.key}-${ymd}-${Math.random().toString(36).slice(2, 8)}@dawa-dost`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ymd}T${hh}${mm}00`,
      'DURATION:PT10M',
      `RRULE:FREQ=DAILY;COUNT=${days}`,
      `SUMMARY:${esc(summary)}`,
      `DESCRIPTION:${esc(desc)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(summary)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT',
    ]);
  }
  if (!events.length) return null;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dawa Dost//Medicine reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...events.flat(), 'END:VCALENDAR'];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Plain-text chart for WhatsApp or SMS, in the chosen language. No patient details. */
export function shareText(meds, lang) {
  const rows = meds.map(m => {
    const when = m.asNeeded ? t('asNeeded', lang)
      : SLOTS.filter(s => m.pattern[s.key] > 0).map(s => `${s.ico} ${t(s.key, lang)}${m.pattern[s.key] !== 1 ? ' ×' + m.pattern[s.key] : ''}`).join(', ') || t('asDirected', lang);
    const food = foodText(m.food, lang);
    return `💊 *${m.name}*${m.strength ? ' ' + m.strength : ''}\n   ${when}${food ? ' · ' + food : ''}${m.durationDays ? ` · ${m.durationDays} ${t('days', lang)}` : ''}`;
  });
  return `*${t('chartTitle', lang)}*\n\n${rows.join('\n')}\n\n${t('notAdvice', lang)}\n(Dawa Dost)`;
}

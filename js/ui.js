// Small shared helpers: toast messages, saved results, read-aloud.

import { LANGS } from './i18n.js';

export function toast(msg, ms = 3200) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

const CUR = 'dd_current', HIST = 'dd_history';
function read(store, k, fallback) { try { return JSON.parse(store.getItem(k)) ?? fallback; } catch { return fallback; } }
function write(store, k, v) { try { store.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }

export const store = {
  getCurrent: () => read(sessionStorage, CUR, null),
  setCurrent: v => write(sessionStorage, CUR, v),
  history: () => read(localStorage, HIST, []),
  save(v) {
    const h = store.history().filter(x => x.id !== v.id);
    h.unshift(v);
    return write(localStorage, HIST, h.slice(0, 30));
  },
  clearHistory: () => { try { localStorage.removeItem(HIST); } catch {} },
};

export const speech = {
  supported: 'speechSynthesis' in window,
  /** Speak in the chosen language. Returns the language actually used, or null. */
  speak(text, lang, onEnd = () => {}) {
    if (!this.supported) return null;
    speechSynthesis.cancel();
    const want = LANGS[lang]?.speech || 'en-IN';
    const voices = speechSynthesis.getVoices();
    const pick = code => voices.find(v => v.lang.replace('_', '-').toLowerCase().startsWith(code.toLowerCase().slice(0, 2)));
    // Marathi uses the same script as Hindi, so a Hindi voice can read it. Other scripts need their own voice.
    const voice = pick(want) || (lang === 'mr' ? pick('hi-IN') : null);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang || want;
    if (voice) u.voice = voice;
    u.rate = 0.85;
    u.onend = onEnd; u.onerror = onEnd;
    speechSynthesis.speak(u);
    return voice ? voice.lang : want;
  },
  stop() { if (this.supported) speechSynthesis.cancel(); },
};
if ('speechSynthesis' in window) speechSynthesis.getVoices(); // warm up the voice list

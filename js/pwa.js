// "Install app" button + service worker registration.
// Android / Chrome / Edge: shows the browser's own install prompt.
// iPhone / iPad (Safari has no install prompt): shows how to use "Add to Home Screen".

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let deferred = null;

function buttons() {
  // One button in the nav on every page, plus any page buttons marked data-install.
  const nav = document.querySelector('.nav .container');
  if (nav && !nav.querySelector('.btn-install')) {
    const b = document.createElement('button');
    b.className = 'btn btn-install hidden';
    b.type = 'button';
    b.setAttribute('data-install', '');
    b.innerHTML = '⬇️ <span>Install app</span>';
    nav.appendChild(b);
  }
  return [...document.querySelectorAll('[data-install]')];
}

function show(on) {
  buttons().forEach(b => b.classList.toggle('hidden', !on));
}

function iosHelp() {
  let d = document.getElementById('ios-install');
  if (!d) {
    d = document.createElement('div');
    d.id = 'ios-install';
    d.className = 'install-sheet';
    d.innerHTML = `
      <div class="card">
        <h3>Install Dawa Dost on your iPhone</h3>
        <ol>
          <li>Tap the <strong>Share</strong> button <svg class="share-ico" width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Share"><path d="M10 14V2M6 6l4-4 4 4"/><path d="M6 9H3v11h14V9h-3"/></svg> at the bottom of Safari.</li>
          <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
          <li>Tap <strong>Add</strong>. Dawa Dost appears on your home screen like an app.</li>
        </ol>
        <button class="btn btn-primary" type="button">Got it</button>
      </div>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.tagName === 'BUTTON') d.remove(); });
    document.body.appendChild(d);
  }
}

async function onClick() {
  if (deferred) {
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    if (outcome === 'accepted') show(false);
  } else if (isIOS()) {
    iosHelp();
  }
}

function init() {
  buttons().forEach(b => b.addEventListener('click', onClick));
  if (isStandalone()) return show(false);   // already installed and opened as an app
  if (isIOS()) show(true);                 // Safari: show the how-to instead of a prompt
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();          // keep the prompt for our own button
  deferred = e;
  show(true);
});
window.addEventListener('appinstalled', () => { deferred = null; show(false); });

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

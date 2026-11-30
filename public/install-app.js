// ═══════════════════════════════════════════════
// EKOYINI: "Download the app" (founder, 30 Nov 2026)
// Ekoyini installs from the website like a downloaded app (icon on the home
// screen, opens full screen, no browser bar). Android/Chrome: the browser's
// own install prompt. iPhone (Safari): two taps, shown as steps. Inside
// WhatsApp/Facebook's built-in browser installing is not possible, so we
// ask the customer to open the page in Chrome or Safari first.
//   EkoyiniInstall.install()     open the prompt or the steps
//   EkoyiniInstall.state()       'installed' | 'prompt' | 'ios' | 'inapp' | 'manual'
//   'ekoyini:install-ready' event fires when the Android prompt is available
// ═══════════════════════════════════════════════
(function () {
  let deferred = null;
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|TikTok|musical_ly|Snapchat|; wv\)/i.test(ua);
  const isSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const standalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    window.dispatchEvent(new CustomEvent('ekoyini:install-ready'));
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    try { localStorage.setItem('ekoyini_app_installed', 'true'); } catch {}
    closeSheet();
    window.dispatchEvent(new CustomEvent('ekoyini:installed'));
  });

  function state() {
    if (standalone()) return 'installed';
    if (deferred) return 'prompt';
    if (inApp) return 'inapp';
    if (isIOS) return 'ios';
    return 'manual';
  }

  const CSS = `
  .eki-back{position:fixed;inset:0;background:rgba(23,20,14,.55);z-index:9998;display:flex;align-items:flex-end;justify-content:center}
  .eki-sheet{background:#fffdf9;color:#17140e;width:100%;max-width:480px;border-radius:24px 24px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));font:15px/1.5 Inter,system-ui,sans-serif;box-shadow:0 -10px 40px rgba(0,0,0,.25)}
  .eki-sheet h2{font:700 20px/1.25 inherit;margin:0 0 4px}
  .eki-sheet p{margin:0 0 12px;color:#5c5a55}
  .eki-head{display:flex;gap:12px;align-items:center;margin-bottom:14px}
  .eki-head img{width:52px;height:52px;border-radius:14px}
  .eki-steps{list-style:none;padding:0;margin:0 0 16px;counter-reset:s}
  .eki-steps li{counter-increment:s;position:relative;padding:9px 0 9px 40px;border-bottom:1px dashed #e7e2d6}
  .eki-steps li::before{content:counter(s);position:absolute;left:0;top:7px;width:28px;height:28px;border-radius:50%;background:#2e6e4b;color:#fff;font-weight:800;display:grid;place-items:center;font-size:13px}
  .eki-ic{display:inline-block;vertical-align:-4px;width:20px;height:20px}
  .eki-btn{display:block;width:100%;border:0;border-radius:999px;background:#17140e;color:#fff;font:700 15px/1 inherit;padding:15px;cursor:pointer}
  .eki-btn.ghost{background:transparent;color:#5c5a55;margin-top:6px}`;
  const SHARE = '<svg class="eki-ic" viewBox="0 0 24 24" fill="none" stroke="#2e6e4b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>';
  const DOTS = '<svg class="eki-ic" viewBox="0 0 24 24" fill="#2e6e4b" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';

  let back = null;
  function closeSheet() { if (back) { back.remove(); back = null; } }
  function openSheet(title, lead, steps) {
    closeSheet();
    if (!document.getElementById('eki-css')) {
      const st = document.createElement('style'); st.id = 'eki-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    back = document.createElement('div');
    back.className = 'eki-back';
    back.innerHTML = `<div class="eki-sheet" role="dialog" aria-modal="true" aria-label="${title}">
      <div class="eki-head"><img src="/images/brand/app-icon-192.png" alt=""><div><h2>${title}</h2><p style="margin:0">${lead}</p></div></div>
      <ol class="eki-steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <button type="button" class="eki-btn" data-close>Got it</button></div>`;
    back.addEventListener('click', (e) => { if (e.target === back || e.target.hasAttribute('data-close')) closeSheet(); });
    document.body.appendChild(back);
  }

  async function install() {
    const s = state();
    if (s === 'installed') { window.location.href = '/index.html'; return 'installed'; }
    if (s === 'prompt') {
      deferred.prompt();
      const choice = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }));
      deferred = null;
      return choice.outcome;
    }
    if (s === 'inapp') {
      openSheet('Open in your browser first', 'Apps can\'t be installed from inside WhatsApp, Facebook or TikTok.',
        isIOS
          ? [`Tap ${DOTS} or the compass icon and choose <b>Open in Safari</b>`, `In Safari, tap <b>Share</b> ${SHARE}`, 'Choose <b>Add to Home Screen</b>, then <b>Add</b>']
          : [`Tap ${DOTS} (top right) and choose <b>Open in Chrome</b>`, 'Tap <b>Download the app</b> again', 'Tap <b>Install</b>']);
      return 'steps';
    }
    if (s === 'ios') {
      openSheet('Add Ekoyini to your iPhone', 'Free, takes 10 seconds, and opens like any other app.',
        (isSafari ? [] : ['Open www.ekoyini.co.za in <b>Safari</b>'])
          .concat([`Tap <b>Share</b> ${SHARE} at the bottom of the screen`, 'Scroll down and tap <b>Add to Home Screen</b>', 'Tap <b>Add</b>. Ekoyini is now on your home screen']));
      return 'steps';
    }
    openSheet('Install Ekoyini', 'Free, and opens like any other app.',
      isAndroid
        ? [`Tap the menu ${DOTS} at the top right of Chrome`, 'Tap <b>Install app</b> (or <b>Add to Home screen</b>)', 'Tap <b>Install</b>. Ekoyini is now with your apps']
        : ['Open www.ekoyini.co.za on your phone in Chrome (Android) or Safari (iPhone)', 'Tap <b>Download the app</b> there']);
    return 'steps';
  }

  window.EkoyiniInstall = { install, state, isIOS, isAndroid, inApp };
})();

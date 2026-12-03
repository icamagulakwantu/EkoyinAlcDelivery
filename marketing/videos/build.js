// Short vertical marketing videos (founder, 3 Dec 2026): 15 seconds,
// 1080x1920, 30 fps, MP4 (H.264), no sound, for WhatsApp Status, Facebook and
// Instagram Reels/Stories. Text-led: people mostly watch with the sound off;
// add music inside the app if you like (their own licensed music).
//   node marketing/videos/build.js           -> all videos
//   node marketing/videos/build.js queue     -> one video
// Alcohol advertising rules: 18+ line and "Drink responsibly" on the end card,
// no people drinking, never links alcohol with driving except "Never drink and drive".
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const INK = '#10190d';
const LIME = '#c6f432';
const ORANGE = '#ff6a1a';
const LOGO = fs.readFileSync(path.join(ROOT, 'marketing', 'brand', 'ekoyini-logo-traced.svg'), 'utf8');
const FPS = 30;
const DURATION = 15;

// ── Drawings (no brands, no people drinking) ───────────────────────────
const person = (c) => `<svg viewBox="0 0 60 130" class="person"><circle cx="30" cy="18" r="16" fill="${c}"/><rect x="8" y="40" width="44" height="88" rx="20" fill="${c}"/></svg>`;
const car = (body, w = 520) => `<svg viewBox="0 0 260 120" style="width:${w}px" class="car"><path fill="${body}" d="M20 70c0-10 8-18 18-20l34-6 30-28c6-5 13-8 21-8h52c9 0 17 4 22 11l22 26 26 6c9 2 15 10 15 19v18c0 6-5 11-11 11H31c-6 0-11-5-11-11z"/><path fill="#cfe9ff" opacity=".85" d="M112 22h32v30h-56zM152 22h20c5 0 9 2 12 6l18 24h-50z"/><circle cx="70" cy="100" r="20" fill="${INK}"/><circle cx="70" cy="100" r="8" fill="#ddd"/><circle cx="200" cy="100" r="20" fill="${INK}"/><circle cx="200" cy="100" r="8" fill="#ddd"/></svg>`;
const braai = `<svg viewBox="0 0 160 200" class="braai"><path d="M50 40c-8-12 8-18 0-32M80 40c-8-12 8-18 0-32M110 40c-8-12 8-18 0-32" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/><path fill="${INK}" d="M12 70h136a68 68 0 0 1-136 0z"/><rect x="6" y="60" width="148" height="12" rx="6" fill="${INK}"/><path d="M40 125l-18 70M120 125l18 70M80 138v58" stroke="${INK}" stroke-width="9" stroke-linecap="round"/></svg>`;
const pSign = `<svg viewBox="0 0 100 160" class="psign"><rect x="10" y="0" width="80" height="80" rx="16" fill="#2563eb"/><text x="50" y="62" font-family="Space Grotesk" font-weight="700" font-size="60" fill="#fff" text-anchor="middle">P</text><rect x="44" y="80" width="12" height="80" fill="#9aa3ad"/></svg>`;
const pin = `<svg viewBox="0 0 24 24" class="pin"><path fill="${ORANGE}" stroke="${INK}" stroke-width="1.4" d="M12 22s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="10" r="2.8" fill="#fff"/></svg>`;
const bottle = (label) => `<svg viewBox="0 0 100 300" class="bottle"><path fill="${INK}" d="M38 0h24v44c0 12 20 28 20 54v188a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14V98c0-26 20-42 20-54z"/><rect x="22" y="150" width="56" height="70" rx="6" fill="${label}"/><rect x="28" y="104" width="7" height="150" rx="3.5" fill="#fff" opacity=".35"/></svg>`;
const can = (band) => `<svg viewBox="0 0 120 220" class="can"><rect x="8" y="14" width="104" height="200" rx="14" fill="${INK}"/><rect x="16" y="2" width="88" height="20" rx="8" fill="#2b3b27"/><rect x="8" y="80" width="104" height="58" fill="${band}"/><rect x="20" y="30" width="9" height="168" rx="4.5" fill="#fff" opacity=".3"/></svg>`;
const ice = `<svg viewBox="0 0 100 100" class="ice"><rect x="6" y="6" width="88" height="88" rx="18" fill="#fff" opacity=".55"/><rect x="6" y="6" width="88" height="88" rx="18" fill="none" stroke="#fff" stroke-width="4"/><path d="M24 30 Q30 22 44 22" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></svg>`;
const phone = `<div class="phone"><img src="${url('public/images/app/screenshot-shop.jpg')}" alt=""></div>`;

const endCard = (t0, theme) => `
  <div class="el end" data-in="${t0}" data-anim="pop">
    <div class="end-logo">${LOGO}</div>
    <div class="end-cta">Order at<br><b>ekoyini.co.za</b></div>
    <div class="end-chips"><span>Free app</span><span>Card · Instant EFT</span><span>Nelson Mandela Bay</span></div>
  </div>
  <div class="el legal" data-in="${t0}" data-anim="fade">Not for sale to persons under the age of 18. Drink responsibly.${theme === 'night' ? ' Never drink and drive.' : ''}</div>`;

const VIDEOS = {
  queue: {
    file: 'ekoyini-no-long-queues.mp4', theme: 'orange',
    body: `
      <div class="el h" data-in="0.2" data-out="3.6" data-anim="up" style="top:400px">Long queue at the<br>bottle store?</div>
      <div class="el queue" data-in="0.5" data-out="3.6" data-anim="left" data-exit="left">${[1, 2, 3, 4, 5, 6].map(() => person(INK)).join('')}</div>
      <div class="el big" data-in="3.7" data-out="6.6" data-anim="pop" style="top:640px">Skip it.</div>
      <div class="el sub" data-in="4.1" data-out="6.6" data-anim="up" style="top:960px">No long queues. No driving around.</div>
      <div class="el h" data-in="6.7" data-out="10.1" data-anim="up" style="top:390px">Order on your phone.</div>
      <div class="el center" data-in="6.9" data-out="10.1" data-anim="rise" style="top:560px">${phone}</div>
      <div class="el h" data-in="10.2" data-out="12.6" data-anim="up" style="top:460px">We bring ice-cold<br>drinks to you.</div>
      <div class="el center" data-in="10.3" data-out="12.6" data-anim="drive" style="top:900px">${car(INK, 600)}</div>
      ${endCard(12.7, 'orange')}`,
  },
  parking: {
    file: 'ekoyini-keep-your-parking-spot.mp4', theme: 'lime',
    body: `
      <div class="el h" data-in="0.2" data-out="3.6" data-anim="up" style="top:400px">Good parking spot<br>at the braai?</div>
      <div class="el scene" data-in="0.5" data-out="6.6" data-anim="fade" style="top:760px"><div class="row">${pSign}${car(INK, 560)}${braai}</div></div>
      <div class="el pinwrap" data-in="3.8" data-out="6.6" data-anim="drop" style="top:640px">${pin}</div>
      <div class="el big" data-in="3.7" data-out="6.6" data-anim="pop" style="top:420px">Don’t lose it.</div>
      <div class="el h" data-in="6.7" data-out="10.1" data-anim="up" style="top:390px">Order your drinks<br>from right there.</div>
      <div class="el center" data-in="6.9" data-out="10.1" data-anim="rise" style="top:640px">${phone}</div>
      <div class="el h" data-in="10.2" data-out="12.6" data-anim="up" style="top:460px">We bring them<br>to you.</div>
      <div class="el center" data-in="10.3" data-out="12.6" data-anim="drive" style="top:900px">${car(ORANGE, 600)}</div>
      <div class="el chip" data-in="10.8" data-out="12.6" data-anim="pop" style="top:1250px">Cash welcome at our tshisanyama spots</div>
      ${endCard(12.7, 'lime')}`,
  },
  parked: {
    file: 'ekoyini-leave-the-car-parked.mp4', theme: 'night',
    body: `
      <div class="el h" data-in="0.2" data-out="3.6" data-anim="up" style="top:520px">Friends coming<br>over tonight?</div>
      <div class="el center" data-in="0.5" data-out="3.6" data-anim="up" style="top:900px"><div class="row">${braai}</div></div>
      <div class="el big" data-in="3.7" data-out="6.6" data-anim="pop" style="top:420px">Leave the car<br>parked.</div>
      <div class="el center" data-in="3.9" data-out="6.6" data-anim="rise" style="top:960px"><div class="row">${pSign}${car('#f2efe6', 560)}</div></div>
      <div class="el h" data-in="6.7" data-out="10.1" data-anim="up" style="top:400px">We bring the drinks<br>to your gate.</div>
      <div class="el center" data-in="6.9" data-out="10.1" data-anim="rise" style="top:760px"><div class="row drinks">${bottle(LIME)}${can(ORANGE)}${bottle(ORANGE)}${ice}</div></div>
      <div class="el big warn" data-in="10.2" data-out="12.6" data-anim="pop" style="top:600px">Never drink<br>and drive.</div>
      ${endCard(12.7, 'night')}`,
  },
};

const THEME_CSS = {
  orange: `--bg1:#ff9a4d; --bg2:${ORANGE}; --bg3:#e84f00; --text:${INK}; --mark:${LIME}; --chipbg:${INK}; --chiptext:#fff;`,
  lime: `--bg1:#e2fb7a; --bg2:${LIME}; --bg3:#a9d81f; --text:${INK}; --mark:${ORANGE}; --chipbg:${INK}; --chiptext:#fff;`,
  night: `--bg1:#2a3a24; --bg2:#162113; --bg3:#0b1209; --text:#fff; --mark:${ORANGE}; --chipbg:${ORANGE}; --chiptext:#fff;`,
};

function page(v) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
:root { ${THEME_CSS[v.theme]} }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1080px; height: 1920px; overflow: hidden; }
body { font-family: 'Space Grotesk', sans-serif; color: var(--text); background: radial-gradient(ellipse 80% 55% at 50% 50%, var(--bg1) 0%, var(--bg2) 60%, var(--bg3) 100%); position: relative; }
.bub { position: absolute; border-radius: 50%; border: 5px solid rgba(255,255,255,.38); background: rgba(255,255,255,.08); }
.top { position: absolute; top: 150px; left: 50%; transform: translateX(-50%); background: #fff; border-radius: 60px; padding: 22px 46px; box-shadow: 0 14px 0 ${INK}; }
.top svg { width: 300px; height: auto; display: block; }
.el { position: absolute; left: 0; right: 0; text-align: center; opacity: 0; will-change: transform, opacity; }
.h { font-family: 'Fraunces', serif; font-weight: 700; font-size: 104px; line-height: 1.02; letter-spacing: -.02em; padding: 0 70px; }
.big { font-family: 'Fraunces', serif; font-weight: 700; font-size: 190px; line-height: .95; letter-spacing: -.03em; }
.big::after { content: ''; display: block; width: 62%; height: 26px; margin: 10px auto 0; border-radius: 16px; background: var(--mark); transform: rotate(-1.5deg); }
.warn { color: ${ORANGE}; font-size: 160px; }
.warn::after { background: #fff; }
.sub { font-size: 56px; font-weight: 600; padding: 0 80px; }
.queue { top: 820px; display: flex; justify-content: center; gap: 26px; }
.person { width: 110px; height: 240px; }
.center { display: flex; justify-content: center; }
.row { display: flex; align-items: flex-end; justify-content: center; gap: 30px; }
.scene { }
.psign { width: 150px; height: 240px; }
.braai { width: 230px; height: 290px; }
.pinwrap { display: flex; justify-content: center; }
.pin { width: 150px; height: 150px; }
.phone { width: 560px; border-radius: 70px; background: ${INK}; padding: 18px; box-shadow: 0 40px 70px -40px rgba(0,0,0,.7); }
.phone img { display: block; width: 100%; border-radius: 54px; }
.drinks .bottle { width: 150px; height: 450px; } .drinks .can { width: 190px; height: 348px; } .drinks .ice { width: 120px; height: 120px; transform: rotate(14deg); }
.chip { display: flex; justify-content: center; }
.chip, .end-chips span { font-weight: 700; }
.el.chip { color: var(--chiptext); }
.el.chip::before { content: none; }
.el.chip { font-size: 0; }
.el.chip { }
.chip-inner { }
.end { top: 520px; display: flex; flex-direction: column; align-items: center; gap: 54px; }
.end-logo { background: #fff; border-radius: 70px; padding: 40px 70px; box-shadow: 0 18px 0 ${INK}; }
.end-logo svg { width: 640px; height: auto; display: block; }
.end-cta { font-family: 'Fraunces', serif; font-weight: 700; font-size: 96px; line-height: 1.05; }
.end-cta b { color: var(--text); background: var(--mark); padding: 0 22px; border-radius: 22px; ${v.theme === 'night' ? 'color:#fff;' : ''} }
.end-chips { display: flex; flex-wrap: wrap; gap: 18px; justify-content: center; padding: 0 60px; }
.end-chips span { background: var(--chipbg); color: var(--chiptext); border-radius: 999px; padding: 16px 30px; font-size: 40px; }
.legal { top: auto; bottom: 330px; font-size: 34px; padding: 0 80px; opacity: 0; }
${v.theme === 'night' ? `.braai [fill="${INK}"], .bottle [fill="${INK}"], .can [fill="${INK}"] { fill: #f2efe6; } .braai [stroke="${INK}"] { stroke: #f2efe6; } .can [fill="#2b3b27"] { fill: #cfcabb; }` : ''}
</style></head><body>
  ${Array.from({ length: 9 }, (_, i) => `<i class="bub" data-i="${i}"></i>`).join('')}
  <div class="top">${LOGO}</div>
  ${v.body.replace(/<div class="el chip"([^>]*)>([^<]*)<\/div>/g, (m, attrs, text) => `<div class="el chip"${attrs}><span style="font-size:44px;background:var(--chipbg);color:var(--chiptext);border-radius:999px;padding:18px 36px;font-weight:700">${text}</span></div>`)}
<script>
  const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
  const back = (x) => { x = Math.min(Math.max(x, 0), 1); const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const bubbles = [...document.querySelectorAll('.bub')].map((b, i) => {
    const s = 40 + (i * 37) % 70; const x = (i * 97) % 1000; const speed = 40 + (i * 13) % 50; const y0 = (i * 173) % 1920;
    b.style.width = b.style.height = s + 'px'; return { b, x, speed, y0 };
  });
  const topLogo = document.querySelector('.top');
  window.render = (t) => {
    topLogo.style.opacity = 1 - ease((t - 12.45) / 0.3);
    bubbles.forEach(({ b, x, speed, y0 }) => { const y = ((y0 - t * speed) % 2000 + 2000) % 2000 - 80; b.style.transform = 'translate(' + x + 'px,' + y + 'px)'; });
    document.querySelectorAll('.el').forEach((el) => {
      const tin = +el.dataset.in; const tout = el.dataset.out ? +el.dataset.out : 99; const anim = el.dataset.anim;
      const enter = (t - tin) / (anim === 'drive' ? 1.2 : 0.45);
      const exit = (t - (tout - 0.35)) / 0.35;
      let o = ease(enter) * (1 - ease(exit));
      let tr = '';
      if (anim === 'up') tr = 'translateY(' + (1 - ease(enter)) * 70 + 'px)';
      if (anim === 'rise') tr = 'translateY(' + (1 - ease(enter)) * 260 + 'px)';
      if (anim === 'left') tr = 'translateX(' + (1 - ease(enter)) * -160 + 'px)';
      if (anim === 'pop') tr = 'scale(' + (0.55 + 0.45 * back(enter * 1.0)) + ')';
      if (anim === 'drop') tr = 'translateY(' + (1 - back(enter)) * -220 + 'px)';
      if (anim === 'drive') { o = Math.min(1, enter * 4) * (1 - ease(exit)); tr = 'translateX(' + (1 - ease(enter)) * -1100 + 'px)'; }
      if (el.dataset.exit === 'left') tr += ' translateX(' + ease(exit) * -1300 + 'px)';
      if (el.classList.contains('queue') && t < tout) tr += ' translateY(' + Math.sin(t * 5) * 6 + 'px)';
      el.style.opacity = Math.max(0, Math.min(1, o)); el.style.transform = tr;
    });
  };
  render(0);
</script></body></html>`;
}

async function build(name, v, browser) {
  const tmp = path.join(__dirname, `.tmp-${name}.html`);
  fs.writeFileSync(tmp, page(v));
  const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, v.file);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'medium', '-profile:v', 'high', '-movflags', '+faststart', out]);
  const done = new Promise((resolve, reject) => { ff.on('close', (c) => (c === 0 ? resolve() : reject(new Error('ffmpeg ' + c)))); ff.stderr.pipe(process.stderr); });
  const frames = FPS * DURATION;
  for (let f = 0; f < frames; f++) {
    await pg.evaluate((t) => window.render(t), f / FPS);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ([60, 150, 250, 330, 420].includes(f)) fs.writeFileSync(path.join(__dirname, `.frame-${name}-${f}.jpg`), buf);
  }
  ff.stdin.end();
  await done;
  await pg.close();
  fs.rmSync(tmp, { force: true });
  console.log(`built ${v.file} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
}

(async () => {
  const only = process.argv[2];
  const browser = await chromium.launch();
  for (const [name, v] of Object.entries(VIDEOS)) if (!only || only === name) await build(name, v, browser);
  await browser.close();
})();

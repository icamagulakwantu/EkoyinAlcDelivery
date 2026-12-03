// "Ekoyini is LIVE" festive poster (founder, 3 Dec 2026): story 1080x1920 for
// WhatsApp Status, square 1080x1080 for Instagram/Facebook. "Your kasi alcohol
// delivery app" is the founder's line ("kasi" as the everyday word; never
// "Kasi Delivery" as a name; no unprovable "first"). Responsible: the roadblock
// idea is "Leave the car parked. Never drink and drive."; no price claims.
//   node marketing/live/build.js
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const INK = '#10190d', LIME = '#c6f432', ORANGE = '#ff6a1a';
const LOGO = fs.readFileSync(path.join(ROOT, 'marketing', 'brand', 'ekoyini-logo-traced.svg'), 'utf8');

const car = `<svg viewBox="0 0 260 120"><path fill="${INK}" d="M20 70c0-10 8-18 18-20l34-6 30-28c6-5 13-8 21-8h52c9 0 17 4 22 11l22 26 26 6c9 2 15 10 15 19v18c0 6-5 11-11 11H31c-6 0-11-5-11-11z"/><path fill="#cfe9ff" d="M112 22h32v30h-56zM152 22h20c5 0 9 2 12 6l18 24h-50z"/><circle cx="70" cy="100" r="20" fill="${INK}"/><circle cx="70" cy="100" r="8" fill="#ddd"/><circle cx="200" cy="100" r="20" fill="${INK}"/><circle cx="200" cy="100" r="8" fill="#ddd"/></svg>`;
const trolley = `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.5L22 7H6"/><circle cx="10" cy="21" r="1.6" fill="${INK}"/><circle cx="18" cy="21" r="1.6" fill="${INK}"/><path d="M12 3c1 1 1 2 0 3M15 3c1 1 1 2 0 3" stroke="${ORANGE}"/></svg>`;
const pSign = `<svg viewBox="0 0 100 100"><rect x="6" y="6" width="88" height="88" rx="20" fill="#2563eb"/><text x="50" y="72" font-family="Space Grotesk" font-weight="700" font-size="64" fill="#fff" text-anchor="middle">P</text></svg>`;
const sparkle = (x, y, s, c, r = 0) => `<svg class="spark" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;transform:rotate(${r}deg)" viewBox="0 0 24 24"><path fill="${c}" d="M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z"/></svg>`;

const SIZES = {
  story: { w: 1080, h: 1920, pad: '140px 70px 210px', logo: 280, kick: 30, h1: 158, tag: 40, row: 42, ico: 88, rowPad: '18px 28px', lead: 40, chip: 27, cta: 48, legal: 24, gap: 24 },
  square: { w: 1080, h: 1080, pad: '34px 60px 36px', logo: 200, kick: 22, h1: 112, tag: 28, row: 29, ico: 58, rowPad: '12px 22px', lead: 29, chip: 22, cta: 34, legal: 17, gap: 12 },
};

function html(size) {
  const s = SIZES[size];
  const sparks = size === 'story'
    ? [[70, 400, 54, '#fff', 10], [940, 430, 66, LIME, -8], [880, 280, 34, '#fff', 0]]
    : [[60, 200, 40, '#fff', 10], [960, 180, 50, LIME, -8]];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${s.w}px; height: ${s.h}px; overflow: hidden; }
body { font-family: 'Space Grotesk', sans-serif; color: ${INK}; position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; padding: ${s.pad};
  background: radial-gradient(ellipse 80% 55% at 50% 45%, #ff9a4d 0%, ${ORANGE} 58%, #e84f00 100%); }
.spark { position: absolute; }
.logo { background: #fff; border-radius: 50px; padding: ${size === 'story' ? '18px 40px' : '10px 28px'}; box-shadow: 0 ${size === 'story' ? 12 : 8}px 0 ${INK}; }
.logo svg { width: ${s.logo}px; height: auto; display: block; }
.kicker { margin-top: ${s.gap * 1.3}px; background: ${INK}; color: ${LIME}; font-weight: 700; font-size: ${s.kick}px; letter-spacing: .14em; text-transform: uppercase; padding: ${size === 'story' ? '12px 30px' : '7px 20px'}; border-radius: 999px; }
h1 { font-family: 'Fraunces', serif; font-weight: 700; font-size: ${s.h1}px; line-height: .92; letter-spacing: -.03em; margin-top: ${s.gap * 0.8}px; }
h1 .live { display: inline-block; position: relative; z-index: 0; isolation: isolate; }
h1 .live::after { content: ''; position: absolute; left: -3%; right: -3%; bottom: ${size === 'story' ? 14 : 8}px; height: ${size === 'story' ? 34 : 20}px; background: ${LIME}; border-radius: 18px; z-index: -1; transform: rotate(-1.5deg); }
.tag { margin-top: ${s.gap * 0.7}px; font-weight: 700; font-size: ${s.tag}px; color: #fff; text-shadow: 0 3px 0 rgba(16,25,13,.35); }
.rows { width: 100%; display: flex; flex-direction: column; gap: ${s.gap * 0.7}px; margin-top: ${s.gap * 1.3}px; }
.row { display: flex; align-items: center; gap: ${s.gap}px; background: #fff; border: ${size === 'story' ? 5 : 3}px solid ${INK}; border-radius: ${size === 'story' ? 30 : 20}px; padding: ${s.rowPad}; box-shadow: 0 ${size === 'story' ? 8 : 5}px 0 ${INK}; text-align: left; font-weight: 700; font-size: ${s.row}px; line-height: 1.15; }
.row .ic { flex: none; width: ${s.ico * 1.6}px; height: ${s.ico}px; display: grid; place-items: center; }
.row .ic svg { max-width: 100%; max-height: 100%; }
.row small { display: block; font-weight: 500; font-size: ${s.row * 0.72}px; color: #3b4a36; margin-top: 4px; }
.row.safe { background: ${INK}; color: #fff; } .row.safe small { color: ${LIME}; }
.lead { margin-top: ${s.gap * 1.2}px; font-weight: 600; font-size: ${s.lead}px; line-height: 1.25; }
.chips { display: flex; flex-wrap: wrap; justify-content: center; gap: ${s.gap * 0.5}px; margin-top: ${s.gap * 0.9}px; }
.chips span { background: rgba(255,255,255,.85); border: ${size === 'story' ? 3 : 2}px solid ${INK}; border-radius: 999px; padding: ${size === 'story' ? '10px 22px' : '5px 14px'}; font-weight: 700; font-size: ${s.chip}px; }
.cta { margin-top: ${size === 'story' ? 40 : 'auto'}${size === 'story' ? 'px' : ''}; background: ${INK}; color: #fff; border-radius: 999px; padding: ${size === 'story' ? '24px 54px' : '12px 34px'}; font-weight: 700; font-size: ${s.cta}px; box-shadow: 0 ${size === 'story' ? 10 : 6}px 0 rgba(0,0,0,.25); }
.cta b { color: ${LIME}; }
.legal { margin-top: ${s.gap * 0.7}px; font-size: ${s.legal}px; font-weight: 500; }
</style></head><body>
${sparks.map((a) => sparkle(...a)).join('')}
<div class="logo">${LOGO}</div>
<div class="kicker">This festive season</div>
<h1>Ekoyini is <span class="live">LIVE!</span></h1>
<div class="tag">Your kasi alcohol delivery app</div>
<div class="rows">
  <div class="row"><div class="ic">${car}</div><div>Don’t lose your parking spot<small>at Lifa and Mafa</small></div></div>
  <div class="row"><div class="ic">${trolley}</div><div>Don’t sweat in long queues<small>at the shopping centre</small></div></div>
  <div class="row safe"><div class="ic">${pSign}</div><div>Leave the car parked<small>Never drink and drive</small></div></div>
</div>
<p class="lead">Order on your phone. We bring your drinks to you, ice-cold 🧊</p>
<div class="chips"><span>Every fee shown before you pay</span><span>Local taverns · local drivers</span><span>Cash welcome at Lifa and Mafa</span></div>
<div class="cta">Order now at <b>ekoyini.co.za</b></div>
<div class="legal">18+ only. Not for sale to persons under the age of 18. Drink responsibly.</div>
</body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const tmp = path.join(__dirname, '.tmp.html');
  for (const size of Object.keys(SIZES)) {
    const { w, h } = SIZES[size];
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    fs.writeFileSync(tmp, html(size));
    await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    const fit = await pg.evaluate(() => { const l = document.querySelector('.legal').getBoundingClientRect(); const c = document.querySelector('.chips').getBoundingClientRect(); const t = document.querySelector('.cta').getBoundingClientRect(); return l.bottom <= window.innerHeight && c.bottom < t.top; });
    if (!fit) console.warn(`  ! ${size}: does not fit`);
    await pg.screenshot({ path: path.join(__dirname, `ekoyini-we-are-live-${size}.png`) });
    await pg.close();
    console.log('built', size);
  }
  fs.rmSync(tmp, { force: true });
  await browser.close();
})();

// "How it works" series (founder, 30 Nov 2026): a cover + 5 steps for
// WhatsApp Status / TikTok / Instagram stories (1080x1920) and for
// Facebook / Instagram feed posts (1080x1350). Ekoyini brand: logo green,
// logo orange, cream, Fraunces + Space Grotesk (the website fonts).
//   node marketing/how-it-works/build.js
// Output: marketing/how-it-works/story/*.png and marketing/how-it-works/feed/*.png
// Alcohol advertising rules kept on every image: 18+ line, "Drink responsibly",
// no people, no discounts, no drinking scenes.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const C = { green: '#2f6c4b', orange: '#f4682a', cream: '#faf6ee', deep: '#f1e9d5', ink: '#17140e', muted: '#6b6152', line: '#e8dcc0' };
const SITE = 'www.ekoyini.co.za';
const LEGAL = 'Not for sale to persons under the age of 18. Drink responsibly.';

const ICON = {
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 7v7"/><path d="m9 11 3 3 3-3"/><path d="M10.5 18.5h3"/>',
  bottle: '<path d="M10 2h4v4.2l1.6 2.6V20a2 2 0 0 1-2 2h-3.2a2 2 0 0 1-2-2V8.8L10 6.2z"/><path d="M8.4 13.5h7.2"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20"/><path d="M6 15h4"/>',
  pin: '<path d="M12 21.5s-7-6.1-7-11.6a7 7 0 0 1 14 0c0 5.5-7 11.6-7 11.6z"/><circle cx="12" cy="9.8" r="2.6"/>',
  id: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2.1"/><path d="M5.3 16.2c.6-1.7 1.8-2.6 3.2-2.6s2.6.9 3.2 2.6"/><path d="M14.5 10h4"/><path d="M14.5 13.5h3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
};
const svg = (name, size, color = C.green, sw = 1.9) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

const STEPS = [
  {
    icon: 'phone', title: 'Get the app',
    body: 'Open <b>ekoyini.co.za/app</b> and tap <b>Download</b>. It is free and light on data.',
    visual: `<div class="v-app"><img src="${url('public/images/brand/app-icon-512.png')}" alt=""><div class="chips"><span>Free</span><span>Android &amp; iPhone</span><span>Light on data</span></div></div>`,
  },
  {
    icon: 'bottle', title: 'Pick your drinks',
    body: 'Beer, ciders, spirits, mixers and ice from local taverns. Minimum order R300.',
    visual: `<div class="v-shelf">${['savanna-dry', 'hennessy-vs', 'corona', 'kwande-gin', 'castle-lite-can'].map((f) => `<img src="${url('public/images/promo', f + '.webp')}" alt="">`).join('')}</div>`,
  },
  {
    icon: 'card', title: 'Pay safely',
    body: 'Card, Apple Pay, Google Pay or instant EFT. You see every fee before you pay.',
    visual: `<div class="v-pay"><div class="chips"><span>Card</span><span>Apple Pay</span><span>Google Pay</span><span>Instant EFT</span></div><p>${svg('lock', 40, C.green, 2.2)} Secure, encrypted card payment</p></div>`,
  },
  {
    icon: 'pin', title: 'We pack it, you track it',
    body: 'A partner tavern near you packs your order. Watch your driver on the live map.',
    visual: `<div class="v-track">
      <div class="t-row done">${svg('check', 34, '#fff', 3)}<span>Order packed</span></div>
      <div class="t-row done">${svg('check', 34, '#fff', 3)}<span>Driver collected</span></div>
      <div class="t-row now"><i></i><span>On the way to you</span></div>
      <div class="t-row"><i></i><span>Delivered</span></div>
      <p class="seal">Spirits can get a tamper-proof <b>Safety Seal</b></p></div>`,
  },
  {
    icon: 'id', title: 'Show ID, share your PIN',
    body: 'Your driver checks that you are 18+. Give your 4&#8209;digit delivery PIN and it is yours.',
    visual: `<div class="v-pin"><div class="digits"><span>2</span><span>5</span><span>8</span><span>0</span></div><p>Only you get this PIN, so only you receive your order.</p></div>`,
  },
];

const CSS = `
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: var(--w); height: var(--h); background: ${C.cream}; color: ${C.ink}; font-family: 'Space Grotesk', sans-serif; overflow: hidden; }
.slide { position: relative; isolation: isolate; width: var(--w); height: var(--h); padding: var(--top) 84px var(--bottom); display: flex; flex-direction: column; background: ${C.cream}; }
.slide::before { content: ''; position: absolute; right: -180px; top: -180px; width: 560px; height: 560px; border-radius: 50%; background: radial-gradient(circle, rgba(244,104,42,.10), rgba(244,104,42,0) 70%); z-index: -1; }
.slide::after { content: ''; position: absolute; left: -220px; bottom: -160px; width: 640px; height: 640px; border-radius: 50%; background: radial-gradient(circle, rgba(47,108,75,.09), rgba(47,108,75,0) 70%); z-index: -1; }
.head { display: flex; justify-content: space-between; align-items: flex-start; }
.kicker { color: ${C.orange}; font-weight: 700; font-size: 34px; letter-spacing: .14em; text-transform: uppercase; display: flex; align-items: center; gap: 18px; margin-top: 54px; }
.kicker::before { content: ''; width: 34px; height: 5px; border-radius: 3px; background: ${C.orange}; }
.logo { height: 132px; }
h1 { font-family: 'Fraunces', serif; font-weight: 700; font-size: var(--h1); line-height: 1.04; letter-spacing: -.02em; margin-top: 28px; }
h1 em { font-style: normal; color: ${C.green}; white-space: nowrap; }
.lead { font-size: 42px; line-height: 1.38; color: ${C.muted}; margin-top: 30px; max-width: 860px; }
.middle { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: var(--gap); padding: 24px 0; }
.card { background: #fff; border: 2px solid ${C.line}; border-radius: 44px; padding: 54px 56px 58px; box-shadow: 0 30px 60px -38px rgba(23,20,14,.45); }
.step-no { font-weight: 700; font-size: 28px; letter-spacing: .2em; color: ${C.ink}; }
.icon { width: 112px; height: 112px; border-radius: 30px; background: ${C.deep}; display: grid; place-items: center; margin: 30px 0 34px; }
.card h2 { font-weight: 700; font-size: var(--h2); line-height: 1.1; letter-spacing: -.02em; }
.card .body { font-size: 40px; line-height: 1.42; color: ${C.muted}; margin-top: 20px; }
.card .body b { color: ${C.ink}; font-weight: 600; }
.dots { display: flex; gap: 14px; justify-content: center; }
.dots i { width: 18px; height: 18px; border-radius: 50%; background: ${C.line}; }
.dots i.on { background: ${C.green}; width: 54px; border-radius: 9px; }
.foot { }
.site { color: ${C.orange}; font-weight: 700; font-size: 40px; letter-spacing: .01em; }
.legal { color: ${C.muted}; font-size: 25px; margin-top: 12px; }
.chips { display: flex; flex-wrap: wrap; gap: 16px; justify-content: center; }
.chips span { background: #fff; border: 2px solid ${C.line}; border-radius: 999px; padding: 14px 28px; font-size: 32px; font-weight: 600; color: ${C.green}; }
.v-app { display: flex; flex-direction: column; align-items: center; gap: 34px; }
.v-app img { width: 220px; height: 220px; border-radius: 52px; box-shadow: 0 26px 50px -26px rgba(23,20,14,.55); }
.v-shelf { display: flex; justify-content: center; align-items: flex-end; gap: 22px; height: var(--shelf); padding-bottom: 18px; border-bottom: 8px solid ${C.deep}; }
.v-shelf img { height: 100%; mix-blend-mode: multiply; }
.v-shelf img:nth-child(2), .v-shelf img:nth-child(4) { height: 88%; }
.v-pay { display: flex; flex-direction: column; align-items: center; gap: 30px; }
.v-pay p { display: flex; align-items: center; gap: 14px; font-size: 32px; color: ${C.muted}; font-weight: 500; }
.v-track { background: #fff; border: 2px solid ${C.line}; border-radius: 36px; padding: 30px 40px; display: flex; flex-direction: column; gap: 20px; }
.t-row { display: flex; align-items: center; gap: 24px; font-size: 34px; font-weight: 600; color: ${C.muted}; }
.t-row svg, .t-row i { width: 52px; height: 52px; border-radius: 50%; flex: none; }
.t-row.done svg { background: ${C.green}; padding: 9px; }
.t-row.done span { color: ${C.ink}; }
.t-row i { border: 4px solid ${C.line}; background: #fff; }
.t-row.now i { border-color: ${C.orange}; background: ${C.orange}; box-shadow: 0 0 0 10px rgba(244,104,42,.18); }
.t-row.now span { color: ${C.orange}; }
.seal { font-size: 28px; color: ${C.muted}; border-top: 2px dashed ${C.line}; padding-top: 18px; }
.seal b { color: ${C.ink}; }
.v-pin { display: flex; flex-direction: column; align-items: center; gap: 26px; }
.digits { display: flex; gap: 20px; }
.digits span { width: 120px; height: 140px; border-radius: 28px; background: #fff; border: 3px solid ${C.green}; display: grid; place-items: center; font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 76px; color: ${C.ink}; }
.v-pin p { font-size: 32px; color: ${C.muted}; text-align: center; max-width: 760px; }
/* square feed posts (1080x1350): tighter */
body.feed .kicker { margin-top: 26px; font-size: 28px; }
body.feed .logo { height: 100px; }
body.feed h1 { margin-top: 8px; }
body.feed .card { padding: 34px 44px 38px; border-radius: 36px; }
body.feed .step-no { font-size: 24px; }
body.feed .icon { width: 84px; height: 84px; border-radius: 24px; margin: 16px 0 18px; }
body.feed .icon svg { width: 48px; height: 48px; }
body.feed .card .body { font-size: 34px; margin-top: 10px; }
body.feed .v-app { flex-direction: row; justify-content: center; gap: 30px; }
body.feed .v-app img { width: 130px; height: 130px; border-radius: 32px; }
body.feed .v-app .chips { flex-direction: column; align-items: flex-start; gap: 10px; }
body.feed .chips span { font-size: 28px; padding: 10px 22px; }
body.feed .v-track { padding: 20px 32px; gap: 12px; border-radius: 30px; }
body.feed .t-row { font-size: 29px; gap: 18px; }
body.feed .t-row svg, body.feed .t-row i { width: 42px; height: 42px; }
body.feed .t-row.done svg { padding: 7px; }
body.feed .seal { font-size: 24px; padding-top: 12px; }
body.feed .digits span { width: 100px; height: 116px; font-size: 62px; border-radius: 24px; }
body.feed .v-pin { gap: 18px; }
body.feed .v-pin p, body.feed .v-pay p { font-size: 28px; }
body.feed .legal { font-size: 22px; margin-top: 6px; }
body.feed .site { font-size: 34px; }
/* square posts (1080x1080): tighter still */
body.square .kicker { margin-top: 18px; font-size: 24px; }
body.square .logo { height: 84px; }
body.square h1 { margin-top: 4px; }
body.square .card { padding: 26px 40px 30px; border-radius: 30px; }
body.square .step-no { font-size: 20px; }
body.square .icon { width: 66px; height: 66px; border-radius: 18px; margin: 10px 0 12px; }
body.square .icon svg { width: 38px; height: 38px; }
body.square .card h2 { font-size: 46px; }
body.square .card .body { font-size: 30px; margin-top: 8px; }
body.square .v-app { flex-direction: row; justify-content: center; gap: 24px; }
body.square .v-app img { width: 104px; height: 104px; border-radius: 26px; }
body.square .v-app .chips { flex-direction: row; gap: 8px; }
body.square .chips span { font-size: 24px; padding: 8px 18px; }
body.square .v-pay { gap: 14px; }
body.square .v-pay p { font-size: 24px; }
body.square .v-pay svg { width: 28px; height: 28px; }
body.square .v-track { padding: 14px 28px; gap: 6px; border-radius: 26px; }
body.square .t-row { font-size: 25px; gap: 14px; }
body.square .t-row svg, body.square .t-row i { width: 34px; height: 34px; }
body.square .t-row.done svg { padding: 5px; }
body.square .seal { font-size: 21px; padding-top: 8px; }
body.square .digits span { width: 84px; height: 96px; font-size: 52px; border-radius: 20px; }
body.square .digits { gap: 14px; }
body.square .v-pin { gap: 10px; }
body.square .v-pin p { font-size: 24px; }
body.square .dots i { width: 14px; height: 14px; } body.square .dots i.on { width: 40px; }
body.square .site { font-size: 30px; }
body.square .legal { font-size: 19px; margin-top: 4px; }
body.square .phone { border-radius: 44px; padding: 10px; } body.square .phone img { border-radius: 34px; }
/* cover */
.phone-wrap { position: relative; display: flex; justify-content: center; align-items: flex-end; }
.phone { width: var(--phone); border-radius: 64px; background: ${C.ink}; padding: 16px; box-shadow: 0 50px 80px -46px rgba(23,20,14,.75); }
.phone img { display: block; width: 100%; border-radius: 50px; }
.side { position: absolute; bottom: 30px; height: var(--side); mix-blend-mode: multiply; }
.side.l { left: 40px; } .side.r { right: 40px; }
.cover-steps { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; }
.cover-steps span { font-size: 28px; font-weight: 600; color: ${C.ink}; background: #fff; border: 2px solid ${C.line}; border-radius: 999px; padding: 10px 22px; }
.cover-steps span b { color: ${C.orange}; margin-right: 8px; }
`;

const SIZES = {
  story: { w: 1080, h: 1920, top: 150, bottom: 170, h1: '112px', h2: '62px', gap: '56px', shelf: '330px', phone: '470px', side: '420px' },
  feed: { w: 1080, h: 1350, top: 56, bottom: 60, h1: '88px', h2: '56px', gap: '34px', shelf: '230px', phone: '400px', side: '340px' },
  // Instagram's default square crop (founder, 3 Dec 2026): nothing gets cut off, no adjusting needed.
  square: { w: 1080, h: 1080, top: 40, bottom: 40, h1: '66px', h2: '46px', gap: '20px', shelf: '150px', phone: '300px', side: '250px' },
};

function page(size, inner) {
  const s = SIZES[size];
  const vars = `--w:${s.w}px;--h:${s.h}px;--top:${s.top}px;--bottom:${s.bottom}px;--h1:${s.h1};--h2:${s.h2};--gap:${s.gap};--shelf:${s.shelf};--phone:${s.phone};--side:${s.side};`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>:root{${vars}}${CSS}</style></head><body class="${size}">${inner}</body></html>`;
}
const head = () => `<div class="head"><div class="kicker">How it works</div><img class="logo" src="${url('public/images/brand/ekoyini-icon.png')}" alt="Ekoyini"></div>`;
const foot = () => `<div class="foot"><div class="site">${SITE}</div><div class="legal">${LEGAL}</div></div>`;
const dots = (n) => `<div class="dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>`;

function cover(size) {
  const feed = size !== 'story';
  return page(size, `<div class="slide">${head()}
    <h1>Cold drinks to your gate in <em>5 steps</em>.</h1>
    ${feed ? '' : '<p class="lead">Order on your phone. A local tavern packs it. A local driver brings it.</p>'}
    <div class="middle">
      <div class="phone-wrap">
        <img class="side l" src="${url('public/images/promo/hennessy-vs.webp')}" alt="">
        <div class="phone"><img src="${url('public/images/app/screenshot-shop.jpg')}" alt=""></div>
        <img class="side r" src="${url('public/images/promo/savanna-dry.webp')}" alt="">
      </div>
      ${feed ? '' : `<div class="cover-steps">${STEPS.map((s, i) => `<span><b>${i + 1}</b>${s.title}</span>`).join('')}</div>`}
    </div>${foot()}</div>`);
}

function step(size, i) {
  const s = STEPS[i];
  return page(size, `<div class="slide">${head()}
    <h1>Step ${i + 1} of 5</h1>
    <div class="middle">
      <div class="card">
        <div class="step-no">STEP 0${i + 1}</div>
        <div class="icon">${svg(s.icon, 62)}</div>
        <h2>${s.title}</h2>
        <p class="body">${s.body}</p>
      </div>
      ${s.visual}
      ${dots(i + 1)}
    </div>${foot()}</div>`);
}

(async () => {
  const browser = await chromium.launch();
  const tmp = path.join(__dirname, '.tmp.html');
  for (const size of Object.keys(SIZES)) {
    const out = path.join(__dirname, size);
    fs.mkdirSync(out, { recursive: true });
    const { w, h } = SIZES[size];
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const slides = [['0-cover', cover(size)], ...STEPS.map((_, i) => [`${i + 1}-step`, step(size, i)])];
    for (const [name, html] of slides) {
      fs.writeFileSync(tmp, html);
      await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
      await pg.evaluate(() => document.fonts.ready);
      const overflow = await pg.evaluate(() => {
        const m = document.querySelector('.middle'); const f = document.querySelector('.foot');
        return m.scrollHeight > m.clientHeight + 2 || f.getBoundingClientRect().bottom > window.innerHeight;
      });
      if (overflow) console.warn(`  ! ${size}/${name}: content does not fit`);
      await pg.screenshot({ path: path.join(out, `ekoyini-how-it-works-${name}.png`) });
      console.log(`built ${size}/ekoyini-how-it-works-${name}.png`);
    }
    await pg.close();
  }
  fs.rmSync(tmp, { force: true });
  await browser.close();
})();

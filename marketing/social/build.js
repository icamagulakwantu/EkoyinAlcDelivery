// Social media profile images (founder, 1 Dec 2026): one profile picture for
// Facebook, Instagram and TikTok (720x720, safe inside the circle crop) and a
// Facebook Page cover (1640x924: shows whole on phones; computers crop to the
// middle band, so everything important sits between y=150 and y=774).
//   node marketing/social/build.js
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const C = { green: '#2f6c4b', orange: '#f4682a', cream: '#faf6ee', deep: '#f1e9d5', ink: '#17140e', muted: '#6b6152', line: '#e8dcc0' };
const FONTS = `
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
* { box-sizing: border-box; margin: 0; padding: 0; }`;

const profile = `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
html, body { width: 720px; height: 720px; background: ${C.cream}; overflow: hidden; }
.wrap { width: 720px; height: 720px; display: grid; place-items: center; background: radial-gradient(circle at 50% 42%, #fffdf8 0, ${C.cream} 55%, ${C.deep} 100%); }
img { height: 400px; }
</style></head><body><div class="wrap"><img src="${url('public/images/brand/ekoyini-icon.png')}" alt=""></div></body></html>`;

const bottles = ['savanna-dry', 'hennessy-vs', 'corona', 'kwande-gin', 'castle-lite-can'];
const cover = `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
html, body { width: 1640px; height: 924px; overflow: hidden; }
.c { position: relative; isolation: isolate; width: 1640px; height: 924px; background: ${C.cream}; font-family: 'Space Grotesk', sans-serif; color: ${C.ink}; }
.c::before { content: ''; position: absolute; right: -120px; top: -260px; width: 900px; height: 900px; border-radius: 50%; background: radial-gradient(circle, rgba(244,104,42,.12), rgba(244,104,42,0) 68%); z-index: -1; }
.c::after { content: ''; position: absolute; left: -200px; bottom: -300px; width: 900px; height: 900px; border-radius: 50%; background: radial-gradient(circle, rgba(47,108,75,.10), rgba(47,108,75,0) 68%); z-index: -1; }
.text { position: absolute; left: 500px; top: 190px; width: 540px; }
.kicker { color: ${C.orange}; font-weight: 700; font-size: 26px; letter-spacing: .16em; text-transform: uppercase; display: flex; align-items: center; gap: 14px; }
.kicker::before { content: ''; width: 30px; height: 5px; border-radius: 3px; background: ${C.orange}; }
h1 { font-family: 'Fraunces', serif; font-weight: 700; font-size: 86px; line-height: 1.02; letter-spacing: -.02em; margin-top: 18px; }
h1 em { font-style: normal; color: ${C.green}; }
p { font-size: 30px; line-height: 1.4; color: ${C.muted}; margin-top: 22px; }
.site { margin-top: 26px; font-size: 32px; font-weight: 700; color: ${C.orange}; }
.legal { font-size: 20px; color: ${C.muted}; margin-top: 6px; }
.shelf { position: absolute; right: 60px; top: 250px; width: 520px; height: 440px; display: flex; align-items: flex-end; justify-content: center; gap: 6px; border-bottom: 10px solid ${C.deep}; padding-bottom: 14px; }
.shelf img { height: 290px; mix-blend-mode: multiply; }
.shelf img:nth-child(even) { height: 250px; }
.logo { position: absolute; left: 110px; top: 232px; width: 330px; }
</style></head><body><div class="c">
  <img class="logo" src="${url('public/images/brand/ekoyini-logo.png')}" alt="Ekoyini">
  <div class="text">
    <div class="kicker">Drinks delivery</div>
    <h1>Cold drinks to <em>your gate.</em></h1>
    <p>From local taverns across Nelson Mandela Bay. Order in the app, track your driver live.</p>
    <div class="site">www.ekoyini.co.za</div>
    <div class="legal">Not for sale to persons under the age of 18. Drink responsibly.</div>
  </div>
  <div class="shelf">${bottles.map((b) => `<img src="${url('public/images/promo', b + '.webp')}" alt="">`).join('')}</div>
</div></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const tmp = path.join(__dirname, '.tmp.html');
  for (const [name, html, w, h] of [['ekoyini-profile-picture.png', profile, 720, 720], ['ekoyini-facebook-cover.png', cover, 1640, 924]]) {
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    fs.writeFileSync(tmp, html);
    await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: path.join(__dirname, name) });
    console.log('built', name);
    await pg.close();
  }
  fs.rmSync(tmp, { force: true });
  await browser.close();
})();

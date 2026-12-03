// A1 posters (594 x 841 mm), bright lime (founder, 3 Dec 2026): one page per
// hangout spot in public/venues.json + one general page, same QR tracking
// links as the A4 posters. Everything is vector (text, QR, the traced logo,
// drawn bottles and ice), so it prints sharp at A1.
//   node marketing/posters/build-a1.js  ->  marketing/posters/ekoyini-a1-posters.pdf
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const QRCode = require('qrcode');
const { chromium } = require('playwright');
const { slugify, POSTER_PREFIX } = require('../../lib/link-sources.js');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const BASE = 'https://www.ekoyini.co.za';
const C = { lime: '#c6f432', limeDeep: '#a9d81f', ink: '#10190d', orange: '#f4682a', white: '#ffffff' };
const LOGO = fs.readFileSync(path.join(ROOT, 'marketing', 'brand', 'ekoyini-logo-traced.svg'), 'utf8');
const venues = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'venues.json'), 'utf8')).venues.filter((v) => v.listed !== false);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Drawn drinks (no brands): a bottle, a can, ice cubes, bubbles.
const bottle = (label, fill = C.ink) => `<svg viewBox="0 0 100 300" class="bottle"><path fill="${fill}" d="M38 0h24v44c0 12 20 28 20 54v188a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14V98c0-26 20-42 20-54z"/><rect x="22" y="150" width="56" height="70" rx="6" fill="${label}"/><rect x="28" y="104" width="7" height="150" rx="3.5" fill="#fff" opacity=".35"/><ellipse cx="62" cy="120" rx="3" ry="5" fill="#fff" opacity=".7"/><ellipse cx="70" cy="245" rx="2.5" ry="4" fill="#fff" opacity=".6"/><ellipse cx="56" cy="268" rx="2" ry="3.5" fill="#fff" opacity=".6"/></svg>`;
const can = (band) => `<svg viewBox="0 0 120 220" class="can"><rect x="8" y="14" width="104" height="200" rx="14" fill="${C.ink}"/><rect x="16" y="2" width="88" height="20" rx="8" fill="#2b3b27"/><rect x="8" y="80" width="104" height="58" fill="${band}"/><rect x="20" y="30" width="9" height="168" rx="4.5" fill="#fff" opacity=".3"/><ellipse cx="90" cy="60" rx="3" ry="5" fill="#fff" opacity=".7"/><ellipse cx="80" cy="172" rx="2.5" ry="4" fill="#fff" opacity=".6"/></svg>`;
const ice = (r) => `<svg viewBox="0 0 100 100" class="ice" style="transform:rotate(${r}deg)"><rect x="6" y="6" width="88" height="88" rx="18" fill="#fff" opacity=".55"/><rect x="6" y="6" width="88" height="88" rx="18" fill="none" stroke="#fff" stroke-width="4" opacity=".9"/><path d="M24 30 Q30 22 44 22" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></svg>`;
const BUBBLES = [[30, 120, 9], [560, 160, 13], [48, 420, 7], [552, 470, 10], [26, 640, 12], [568, 700, 8], [300, 26, 6], [120, 300, 5], [470, 330, 6]]
  .map(([x, y, r]) => `<i class="bubble" style="left:${x}mm;top:${y}mm;width:${r * 2}mm;height:${r * 2}mm"></i>`).join('');

async function pageFor({ code, kicker, title, lead, step3, sticker }) {
  const link = `${BASE}/go/${code}`;
  const qr = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: C.ink, light: '#ffffff' } });
  return `<section class="page">${BUBBLES}
    <div class="logo">${LOGO}</div>
    <div class="kicker">${esc(kicker)}</div>
    <h1>${title}</h1>
    <p class="lead">${esc(lead)}</p>
    <div class="stage">
      <div class="side left">${bottle(C.lime)}${ice(-12)}</div>
      <div class="qr-card"><div class="tab">Scan to order</div><div class="qr">${qr}</div></div>
      <div class="side right">${can(C.orange)}${ice(14)}</div>
      <div class="sticker">${sticker}</div>
    </div>
    <ol class="steps"><li><b>Scan</b>the code</li><li><b>Pick</b>your drinks</li><li><b>${step3[0]}</b>${step3[1]}</li></ol>
    <div class="badges"><span>Card · Instant EFT${code === 'poster' ? '' : ' · Cash'}</span><span>Minimum order R300</span><span>18+ only</span></div>
    <footer><b>${link.replace('https://', '')}</b><span>Not for sale to persons under the age of 18. Drink responsibly.</span></footer>
  </section>`;
}

const CSS = `
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
@page { size: 594mm 841mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Space Grotesk', sans-serif; color: ${C.ink}; }
.page { position: relative; overflow: hidden; width: 594mm; height: 841mm; padding: 34mm 36mm 0; display: flex; flex-direction: column; align-items: center; text-align: center; page-break-after: always;
  background: radial-gradient(ellipse 70% 45% at 50% 52%, #dcfb6a 0%, ${C.lime} 60%, ${C.limeDeep} 100%); }
.bubble { position: absolute; border-radius: 50%; border: 1.6mm solid rgba(255,255,255,.75); background: rgba(255,255,255,.18); }
.logo { background: #fff; border-radius: 22mm; padding: 9mm 18mm; box-shadow: 0 6mm 0 ${C.ink}; }
.logo svg { width: 190mm; height: auto; display: block; }
.kicker { margin-top: 20mm; background: ${C.ink}; color: ${C.lime}; font-weight: 700; font-size: 34pt; letter-spacing: .14em; text-transform: uppercase; padding: 4mm 12mm; border-radius: 99mm; }
h1 { font-family: 'Fraunces', serif; font-weight: 700; font-size: 140pt; line-height: .98; letter-spacing: -.025em; margin-top: 11mm; }
h1 .mark { position: relative; white-space: nowrap; }
h1 .mark::after { content: ''; position: absolute; left: -2%; right: -2%; bottom: 2mm; height: 9mm; background: ${C.orange}; border-radius: 6mm; z-index: -1; transform: rotate(-1.2deg); }
h1 .mark { z-index: 0; isolation: isolate; display: inline-block; }
.lead { font-size: 36pt; line-height: 1.3; margin-top: 10mm; max-width: 500mm; font-weight: 500; }
.stage { position: relative; display: flex; align-items: flex-end; justify-content: center; gap: 10mm; margin-top: 24mm; width: 100%; }
.qr-card { position: relative; background: #fff; border: 4mm solid ${C.ink}; border-radius: 16mm; padding: 22mm 16mm 16mm; box-shadow: 0 7mm 0 ${C.ink}; }
.tab { position: absolute; top: -12mm; left: 50%; transform: translateX(-50%); background: ${C.ink}; color: ${C.lime}; font-weight: 700; font-size: 34pt; letter-spacing: .08em; text-transform: uppercase; padding: 4mm 14mm; border-radius: 99mm; white-space: nowrap; }
.qr svg { width: 245mm; height: 245mm; display: block; }
.side { position: relative; width: 80mm; height: 290mm; }
.bottle { position: absolute; bottom: 0; left: 2mm; width: 78mm; height: 234mm; }
.can { position: absolute; bottom: 0; left: 0; width: 80mm; height: 147mm; }
.ice { position: absolute; width: 46mm; height: 46mm; }
.left .ice { left: -18mm; bottom: -4mm; }
.right .ice { right: -12mm; bottom: 132mm; }
.sticker { position: absolute; right: 0; top: 6mm; width: 96mm; height: 96mm; border-radius: 50%; background: ${C.orange}; color: #fff; display: grid; place-items: center; text-align: center; font-weight: 700; font-size: 31pt; line-height: 1.02; text-transform: uppercase; letter-spacing: .01em; transform: rotate(12deg); box-shadow: 0 4mm 0 ${C.ink}; padding: 8mm; }
.steps { list-style: none; display: flex; gap: 12mm; margin-top: 22mm; counter-reset: s; }
.steps li { counter-increment: s; width: 160mm; font-size: 27pt; line-height: 1.25; font-weight: 500; }
.steps li::before { content: counter(s); display: grid; place-items: center; width: 26mm; height: 26mm; margin: 0 auto 4mm; border-radius: 50%; background: ${C.ink}; color: ${C.lime}; font-weight: 700; font-size: 34pt; }
.steps b { display: block; font-size: 36pt; }
.badges { display: flex; gap: 6mm; margin-top: 14mm; }
.badges span { background: rgba(255,255,255,.7); border: 1.2mm solid ${C.ink}; border-radius: 99mm; padding: 3.5mm 10mm; font-size: 25pt; font-weight: 700; }
footer { margin-top: auto; width: 594mm; background: ${C.ink}; color: #fff; padding: 11mm 20mm 13mm; display: flex; flex-direction: column; gap: 3mm; }
footer b { color: ${C.lime}; font-size: 34pt; letter-spacing: .01em; }
footer span { font-size: 20pt; opacity: .92; }
`;

(async () => {
  const pages = [];
  for (const v of venues) {
    pages.push({ name: slugify(v.name), html: await pageFor({
      code: POSTER_PREFIX + slugify(v.name),
      kicker: `At ${v.name}`,
      title: 'Ice-cold drinks,<br>brought <span class="mark">right here.</span>',
      lead: `Order on your phone. A local tavern packs it and our driver brings it to you at ${v.name}.`,
      step3: ['Tap', `“${esc(v.name)}” at checkout`],
      sticker: v.cash ? 'Cash<br>welcome<br>here' : 'Track your<br>driver<br>live',
    }) });
  }
  pages.push({ name: 'general', html: await pageFor({
    code: 'poster',
    kicker: 'Drinks delivery · Nelson Mandela Bay',
    title: 'Ice-cold drinks,<br>to <span class="mark">your gate.</span>',
    lead: 'Beer, ciders, spirits, mixers and ice from local taverns. Order on your phone and watch your driver come to you.',
    step3: ['Track', 'your driver live'],
    sticker: 'Free<br>app',
  }) });

  const tmp = path.join(__dirname, '.tmp-a1.html');
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 2245, height: 3179 } });
  // One combined print file
  fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.map((p) => p.html).join('')}</body></html>`);
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const overflow = await pg.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => {
    const f = p.querySelector('footer').getBoundingClientRect(); const b = p.querySelector('.badges').getBoundingClientRect();
    return b.bottom > f.top ? i + 1 : 0; }).filter(Boolean));
  if (overflow.length) console.warn('  ! pages where content runs into the footer:', overflow.join(', '));
  const out = path.join(__dirname, 'ekoyini-a1-posters.pdf');
  await pg.pdf({ path: out, width: '594mm', height: '841mm', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  // Small previews for checking on a phone (not for printing)
  const prev = path.join(__dirname, 'a1-previews');
  fs.mkdirSync(prev, { recursive: true });
  for (const p of pages) {
    fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${p.html}</body></html>`);
    await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: path.join(prev, `a1-preview-${p.name}.jpg`), type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 2245, height: 3179 }, scale: 'css' });
  }
  await browser.close();
  fs.rmSync(tmp, { force: true });
  console.log(`built ${out} (${pages.length} pages) + previews`);
})();

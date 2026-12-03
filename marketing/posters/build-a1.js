// A1 posters (594 x 841 mm), one page per hangout spot in public/venues.json
// + one general page, same QR tracking links as the A4 posters. Everything is
// vector (text, QR, the traced logo, drawn bottles and ice), so it prints sharp.
//   node marketing/posters/build-a1.js            -> lime batch  (3 Dec 2026)
//   node marketing/posters/build-a1.js orange     -> orange batch (3 Dec 2026): "No long queues", "Keep your parking spot"
// Output: marketing/posters/ekoyini-a1-posters[-orange].pdf + phone previews.
// Alcohol advertising rules: 18+ line, "Drink responsibly", no people drinking,
// never links alcohol with driving except "Never drink and drive".
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const QRCode = require('qrcode');
const { chromium } = require('playwright');
const { slugify, POSTER_PREFIX } = require('../../lib/link-sources.js');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const BASE = 'https://www.ekoyini.co.za';
const INK = '#10190d';
const THEMES = {
  lime: { name: 'lime', bg: ['#dcfb6a', '#c6f432', '#a9d81f'], accent: '#f4682a', accentText: '#fff', pillText: '#c6f432', label: '#c6f432', band: '#f4682a', url: '#c6f432', bubble: 'rgba(255,255,255,.75)' },
  orange: { name: 'orange', bg: ['#ff9a4d', '#ff6a1a', '#e84f00'], accent: '#c6f432', accentText: INK, pillText: '#ff7a2a', label: '#c6f432', band: '#c6f432', url: '#ff8a3d', bubble: 'rgba(255,255,255,.6)' },
};
const theme = THEMES[process.argv[2] || 'lime'];
if (!theme) throw new Error('theme must be lime or orange');
const LOGO = fs.readFileSync(path.join(ROOT, 'marketing', 'brand', 'ekoyini-logo-traced.svg'), 'utf8');
const venues = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'venues.json'), 'utf8')).venues.filter((v) => v.listed !== false);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Drawn drinks (no brands): a bottle, a can, ice cubes, bubbles.
const bottle = (label) => `<svg viewBox="0 0 100 300" class="bottle"><path fill="${INK}" d="M38 0h24v44c0 12 20 28 20 54v188a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14V98c0-26 20-42 20-54z"/><rect x="22" y="150" width="56" height="70" rx="6" fill="${label}"/><rect x="28" y="104" width="7" height="150" rx="3.5" fill="#fff" opacity=".35"/><ellipse cx="62" cy="120" rx="3" ry="5" fill="#fff" opacity=".7"/><ellipse cx="70" cy="245" rx="2.5" ry="4" fill="#fff" opacity=".6"/><ellipse cx="56" cy="268" rx="2" ry="3.5" fill="#fff" opacity=".6"/></svg>`;
const can = (band) => `<svg viewBox="0 0 120 220" class="can"><rect x="8" y="14" width="104" height="200" rx="14" fill="${INK}"/><rect x="16" y="2" width="88" height="20" rx="8" fill="#2b3b27"/><rect x="8" y="80" width="104" height="58" fill="${band}"/><rect x="20" y="30" width="9" height="168" rx="4.5" fill="#fff" opacity=".3"/><ellipse cx="90" cy="60" rx="3" ry="5" fill="#fff" opacity=".7"/><ellipse cx="80" cy="172" rx="2.5" ry="4" fill="#fff" opacity=".6"/></svg>`;
const ice = (r) => `<svg viewBox="0 0 100 100" class="ice" style="transform:rotate(${r}deg)"><rect x="6" y="6" width="88" height="88" rx="18" fill="#fff" opacity=".55"/><rect x="6" y="6" width="88" height="88" rx="18" fill="none" stroke="#fff" stroke-width="4" opacity=".9"/><path d="M24 30 Q30 22 44 22" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></svg>`;
const BUBBLES = [[30, 120, 9], [560, 160, 13], [48, 420, 7], [552, 470, 10], [26, 640, 12], [568, 700, 8], [300, 26, 6], [120, 300, 5], [470, 330, 6]]
  .map(([x, y, r]) => `<i class="bubble" style="left:${x}mm;top:${y}mm;width:${r * 2}mm;height:${r * 2}mm"></i>`).join('');
const NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M5 5l14 14" stroke="currentColor" stroke-width="2.6"/></svg>';

async function pageFor({ code, kicker, title, lead, step3, sticker, nos }) {
  const link = `${BASE}/go/${code}`;
  const qr = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: INK, light: '#ffffff' } });
  return `<section class="page">${BUBBLES}
    <div class="logo">${LOGO}</div>
    <div class="kicker">${esc(kicker)}</div>
    <h1>${title}</h1>
    <p class="lead">${esc(lead)}</p>
    ${nos ? `<div class="nos">${nos.map((n) => `<span>${NO}${esc(n)}</span>`).join('')}</div>` : ''}
    <div class="stage">
      <div class="side left">${bottle(theme.label)}${ice(-12)}</div>
      <div class="qr-card"><div class="tab">Scan to order</div><div class="qr">${qr}</div></div>
      <div class="side right">${can(theme.band)}${ice(14)}</div>
      <div class="sticker">${sticker}</div>
    </div>
    <ol class="steps"><li><b>Scan</b>the code</li><li><b>Pick</b>your drinks</li><li><b>${step3[0]}</b>${step3[1]}</li></ol>
    <div class="badges"><span>Card · Instant EFT${code === 'poster' ? '' : ' · Cash'}</span><span>Minimum order R300</span><span>18+ only</span></div>
    <footer><b>${link.replace('https://', '')}</b><span>Not for sale to persons under the age of 18. Drink responsibly.${theme.name === 'orange' ? ' Never drink and drive.' : ''}</span></footer>
  </section>`;
}

const compact = theme.name === 'orange'; // the orange batch carries one more line ("No long queues ...")
const CSS = `
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
@page { size: 594mm 841mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Space Grotesk', sans-serif; color: ${INK}; }
.page { position: relative; overflow: hidden; width: 594mm; height: 841mm; padding: ${compact ? '28mm' : '34mm'} 36mm 0; display: flex; flex-direction: column; align-items: center; text-align: center; page-break-after: always;
  background: radial-gradient(ellipse 70% 45% at 50% 52%, ${theme.bg[0]} 0%, ${theme.bg[1]} 60%, ${theme.bg[2]} 100%); }
.bubble { position: absolute; border-radius: 50%; border: 1.6mm solid ${theme.bubble}; background: rgba(255,255,255,.16); }
.logo { background: #fff; border-radius: 22mm; padding: 9mm 18mm; box-shadow: 0 6mm 0 ${INK}; }
.logo svg { width: ${compact ? 170 : 190}mm; height: auto; display: block; }
.kicker { margin-top: ${compact ? 16 : 20}mm; background: ${INK}; color: ${theme.pillText}; font-weight: 700; font-size: 34pt; letter-spacing: .14em; text-transform: uppercase; padding: 4mm 12mm; border-radius: 99mm; }
h1 { font-family: 'Fraunces', serif; font-weight: 700; font-size: ${compact ? 124 : 140}pt; line-height: .98; letter-spacing: -.025em; margin-top: ${compact ? 9 : 11}mm; }
h1 .mark { position: relative; white-space: nowrap; z-index: 0; isolation: isolate; display: inline-block; }
h1 .mark::after { content: ''; position: absolute; left: -2%; right: -2%; bottom: 2mm; height: 9mm; background: ${theme.accent}; border-radius: 6mm; z-index: -1; transform: rotate(-1.2deg); }
.lead { font-size: ${compact ? 32 : 36}pt; line-height: 1.3; margin-top: ${compact ? 8 : 10}mm; max-width: 510mm; font-weight: 500; }
.nos { display: flex; gap: 6mm; margin-top: 9mm; flex-wrap: wrap; justify-content: center; }
.nos span { display: inline-flex; align-items: center; gap: 3mm; background: ${INK}; color: #fff; border-radius: 99mm; padding: 3.5mm 9mm 3.5mm 6mm; font-size: 25pt; font-weight: 700; }
.nos svg { width: 11mm; height: 11mm; color: ${theme.accent}; }
.stage { position: relative; display: flex; align-items: flex-end; justify-content: center; gap: 10mm; margin-top: ${compact ? 20 : 24}mm; width: 100%; }
.qr-card { position: relative; background: #fff; border: 4mm solid ${INK}; border-radius: 16mm; padding: 22mm 16mm 16mm; box-shadow: 0 7mm 0 ${INK}; }
.tab { position: absolute; top: -12mm; left: 50%; transform: translateX(-50%); background: ${INK}; color: ${theme.pillText}; font-weight: 700; font-size: 34pt; letter-spacing: .08em; text-transform: uppercase; padding: 4mm 14mm; border-radius: 99mm; white-space: nowrap; }
.qr svg { width: ${compact ? 215 : 245}mm; height: ${compact ? 215 : 245}mm; display: block; }
.side { position: relative; width: 80mm; height: ${compact ? 260 : 290}mm; }
.bottle { position: absolute; bottom: 0; left: 2mm; width: 78mm; height: 234mm; }
.can { position: absolute; bottom: 0; left: 0; width: 80mm; height: 147mm; }
.ice { position: absolute; width: 46mm; height: 46mm; }
.left .ice { left: -18mm; bottom: -4mm; }
.right .ice { right: -12mm; bottom: 132mm; }
.sticker { position: absolute; right: 0; top: 0; width: 96mm; height: 96mm; border-radius: 50%; background: ${theme.accent}; color: ${theme.accentText}; display: grid; place-items: center; text-align: center; font-weight: 700; font-size: 31pt; line-height: 1.02; text-transform: uppercase; letter-spacing: .01em; transform: rotate(12deg); box-shadow: 0 4mm 0 ${INK}; padding: 8mm; }
.steps { list-style: none; display: flex; gap: 12mm; margin-top: ${compact ? 18 : 22}mm; counter-reset: s; }
.steps li { counter-increment: s; width: 160mm; font-size: 27pt; line-height: 1.25; font-weight: 500; }
.steps li::before { content: counter(s); display: grid; place-items: center; width: 26mm; height: 26mm; margin: 0 auto 4mm; border-radius: 50%; background: ${INK}; color: ${theme.pillText}; font-weight: 700; font-size: 34pt; }
.steps b { display: block; font-size: 36pt; }
.badges { display: flex; gap: 6mm; margin-top: ${compact ? 11 : 14}mm; }
.badges span { background: rgba(255,255,255,.75); border: 1.2mm solid ${INK}; border-radius: 99mm; padding: 3.5mm 10mm; font-size: 25pt; font-weight: 700; }
footer { margin-top: auto; width: 594mm; background: ${INK}; color: #fff; padding: 11mm 20mm 13mm; display: flex; flex-direction: column; gap: 3mm; }
footer b { color: ${theme.url}; font-size: 34pt; letter-spacing: .01em; }
footer span { font-size: 20pt; opacity: .92; }
`;

function copyFor(v) {
  if (theme.name === 'orange') {
    return v
      ? { kicker: `At ${v.name}`, title: 'No long queues.<br><span class="mark">Keep your spot.</span>',
          lead: `Stay at the braai. Order on your phone and our driver brings ice-cold drinks to you at ${v.name}.`,
          nos: ['Don’t lose your parking spot', 'No driving around', 'Never drink and drive'],
          step3: ['Tap', `“${esc(v.name)}” at checkout`], sticker: v.cash ? 'Cash<br>welcome<br>here' : 'Track your<br>driver<br>live' }
      : { kicker: 'Drinks delivery · Nelson Mandela Bay', title: 'Skip the queue.<br><span class="mark">Stay at home.</span>',
          lead: 'No long queues, no driving around. Order on your phone and we bring ice-cold drinks to your gate.',
          nos: ['Leave the car parked', 'Never drink and drive'],
          step3: ['Track', 'your driver live'], sticker: 'Free<br>app' };
  }
  return v
    ? { kicker: `At ${v.name}`, title: 'Ice-cold drinks,<br>brought <span class="mark">right here.</span>',
        lead: `Order on your phone. A local tavern packs it and our driver brings it to you at ${v.name}.`,
        step3: ['Tap', `“${esc(v.name)}” at checkout`], sticker: v.cash ? 'Cash<br>welcome<br>here' : 'Track your<br>driver<br>live' }
    : { kicker: 'Drinks delivery · Nelson Mandela Bay', title: 'Ice-cold drinks,<br>to <span class="mark">your gate.</span>',
        lead: 'Beer, ciders, spirits, mixers and ice from local taverns. Order on your phone and watch your driver come to you.',
        step3: ['Track', 'your driver live'], sticker: 'Free<br>app' };
}

(async () => {
  const pages = [];
  for (const v of venues) pages.push({ name: slugify(v.name), html: await pageFor({ code: POSTER_PREFIX + slugify(v.name), ...copyFor(v) }) });
  pages.push({ name: 'general', html: await pageFor({ code: 'poster', ...copyFor(null) }) });

  const suffix = theme.name === 'lime' ? '' : `-${theme.name}`;
  const tmp = path.join(__dirname, `.tmp-a1${suffix}.html`);
  const doc = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 2245, height: 3179 } });
  fs.writeFileSync(tmp, doc(pages.map((p) => p.html).join('')));
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const overflow = await pg.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => {
    const f = p.querySelector('footer').getBoundingClientRect(); const b = p.querySelector('.badges').getBoundingClientRect();
    return b.bottom > f.top - 4 ? i + 1 : 0; }).filter(Boolean));
  if (overflow.length) console.warn('  ! pages where content runs into the footer:', overflow.join(', '));
  const out = path.join(__dirname, `ekoyini-a1-posters${suffix}.pdf`);
  await pg.pdf({ path: out, width: '594mm', height: '841mm', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  const prev = path.join(__dirname, `a1-previews${suffix}`);
  fs.mkdirSync(prev, { recursive: true });
  for (const p of pages) {
    fs.writeFileSync(tmp, doc(p.html));
    await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: path.join(prev, `a1-preview${suffix}-${p.name}.jpg`), type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 2245, height: 3179 }, scale: 'css' });
  }
  await browser.close();
  fs.rmSync(tmp, { force: true });
  console.log(`built ${out} (${pages.length} pages) + previews`);
})();

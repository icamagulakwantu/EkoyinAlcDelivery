// A4 posters for the hangout spots (founder, 3 Dec 2026): one page per cash
// spot in public/venues.json (tshisanyama, butchery) + one general page.
// Cheap to print (white paper, A4, works in black and white too). Each QR
// opens that spot's tracking link, so the Reports tab shows which spot brings
// orders.   node marketing/posters/build.js   ->  marketing/posters/ekoyini-a4-posters.pdf
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const QRCode = require('qrcode');
const { chromium } = require('playwright');
const { slugify, POSTER_PREFIX } = require('../../lib/link-sources.js');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const BASE = 'https://www.ekoyini.co.za';
const C = { green: '#2f6c4b', orange: '#f4682a', ink: '#17140e', muted: '#5c5446', line: '#e2d6bb', cream: '#faf6ee' };
const venues = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'venues.json'), 'utf8')).venues.filter((v) => v.listed !== false);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function pageFor({ code, kicker, headline, lead, step3, cash }) {
  const link = `${BASE}/go/${code}`;
  const qr = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: C.ink, light: '#ffffff' } });
  return `<section class="page">
    <img class="logo" src="${url('public/images/brand/ekoyini-logo.png')}" alt="Ekoyini">
    <div class="kicker">${esc(kicker)}</div>
    <h1>${headline}</h1>
    <p class="lead">${esc(lead)}</p>
    <div class="qr-box"><div class="qr">${qr}</div><div class="qr-cap">Scan with your phone camera</div></div>
    <ol class="steps"><li><b>Scan</b>the code</li><li><b>Pick</b>your drinks</li><li><b>${step3[0]}</b>${step3[1]}</li></ol>
    <div class="badges">${cash ? '<span class="cash">Cash on delivery welcome here</span>' : ''}<span>Card · Instant EFT</span><span>Minimum order R300</span></div>
    <div class="shelf">${['savanna-dry', 'hennessy-vs', 'corona', 'castle-lite-can'].map((f) => `<img src="${url('public/images/promo', f + '.webp')}" alt="">`).join('')}</div>
    <footer><b>${link.replace('https://', '')}</b><span>Not for sale to persons under the age of 18. Drink responsibly.</span></footer>
  </section>`;
}

const CSS = `
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Space Grotesk', sans-serif; color: ${C.ink}; }
.page { width: 210mm; height: 297mm; overflow: hidden; padding: 12mm 16mm 10mm; display: flex; flex-direction: column; align-items: center; text-align: center; page-break-after: always; border-top: 4mm solid ${C.green}; }
.logo { height: 20mm; }
.kicker { margin-top: 7mm; color: ${C.orange}; font-weight: 700; font-size: 13pt; letter-spacing: .16em; text-transform: uppercase; }
h1 { font-family: 'Fraunces', serif; font-weight: 700; font-size: 34pt; line-height: 1.02; letter-spacing: -.02em; margin-top: 3mm; }
h1 em { font-style: normal; color: ${C.green}; }
.lead { font-size: 13.5pt; line-height: 1.4; color: ${C.muted}; margin-top: 4mm; max-width: 165mm; }
.qr-box { margin-top: 5mm; border: 1.2mm solid ${C.ink}; border-radius: 6mm; padding: 6mm 6mm 4mm; }
.qr svg { width: 66mm; height: 66mm; display: block; }
.qr-cap { font-weight: 700; font-size: 13pt; margin-top: 3mm; }
.steps { list-style: none; display: flex; gap: 5mm; margin-top: 5mm; counter-reset: s; }
.steps li { counter-increment: s; width: 54mm; font-size: 11.5pt; line-height: 1.3; color: ${C.muted}; }
.steps li::before { content: counter(s); display: grid; place-items: center; width: 10mm; height: 10mm; margin: 0 auto 2mm; border-radius: 50%; background: ${C.green}; color: #fff; font-weight: 700; font-size: 13pt; }
.steps b { display: block; color: ${C.ink}; font-size: 13pt; }
.badges { display: flex; gap: 3mm; flex-wrap: wrap; justify-content: center; margin-top: 5mm; }
.badges span { border: .5mm solid ${C.line}; border-radius: 99mm; padding: 1.6mm 4mm; font-size: 11pt; font-weight: 600; color: ${C.green}; }
.badges .cash { background: ${C.orange}; border-color: ${C.orange}; color: #fff; }
.shelf { margin-top: auto; display: flex; gap: 3mm; align-items: flex-end; height: 26mm; padding-top: 3mm; }
.shelf img { height: 100%; }
.shelf img:nth-child(even) { height: 86%; }
footer { width: 100%; margin-top: 4mm; padding-top: 3mm; border-top: .4mm solid ${C.line}; display: flex; flex-direction: column; gap: 1mm; font-size: 9.5pt; color: ${C.muted}; }
footer b { color: ${C.orange}; font-size: 12pt; }
`;

(async () => {
  const pages = [];
  for (const v of venues) {
    pages.push(await pageFor({
      code: POSTER_PREFIX + slugify(v.name),
      kicker: `At ${v.name}`,
      headline: 'Cold drinks, brought to you <em>right here.</em>',
      lead: `Order on your phone. A local tavern packs it and our driver brings it to you at ${v.name}.`,
      step3: ['Tap', `“${esc(v.name)}” at checkout, under “Chilling at a spot?”`],
      cash: !!v.cash,
    }));
  }
  pages.push(await pageFor({
    code: 'poster',
    kicker: 'Drinks delivery · Nelson Mandela Bay',
    headline: 'Cold drinks to <em>your gate.</em>',
    lead: 'Beer, ciders, spirits, mixers and ice from local taverns. Order on your phone and watch your driver come to you.',
    step3: ['Pay', 'by card or instant EFT, and track your driver live'],
    cash: false,
  }));
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.join('')}</body></html>`;
  const tmp = path.join(__dirname, '.tmp.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const pg = await browser.newPage();
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, 'ekoyini-a4-posters.pdf');
  await pg.pdf({ path: out, format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  // A picture of page 1 for a quick look on the phone
  await pg.setViewportSize({ width: 794, height: 1123 });
  await pg.screenshot({ path: path.join(__dirname, 'preview-page-1.png'), clip: { x: 0, y: 0, width: 794, height: 1123 } });
  await browser.close();
  fs.rmSync(tmp, { force: true });
  console.log(`built ${out} (${pages.length} pages: ${venues.map((v) => v.name).join(', ')}, general)`);
})();

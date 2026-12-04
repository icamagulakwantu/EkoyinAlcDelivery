// Safety Seal stickers (founder, 4 Dec 2026): print-ready A4 sheets for a print
// shop (sticker paper or, better, destructible "eggshell" vinyl that breaks when
// peeled). Page 1: 24 round seals (40 mm) for the bag closure. Page 2: 26 strips
// (85 x 18 mm) that go over a spirit bottle's cap and down both sides of the neck.
// The tavern writes the order code on each seal.   node marketing/seals/build.js
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const INK = '#10190d', ORANGE = '#f4682a', GREEN = '#2f6c4b';

const round = `<div class="round"><div class="ring">
  <div class="brand">EKOYINI</div><div class="ss">SAFETY<br>SEAL</div>
  <div class="dna">Do not accept<br>if broken</div><div class="ord">Order ________</div><div class="age">18+</div>
</div></div>`;
const strip = `<div class="strip"><span class="l">EKOYINI SAFETY SEAL</span><span class="m">Do not accept if broken</span><span class="o">Order ________</span></div>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Space Grotesk', sans-serif; color: ${INK}; }
.page { width: 210mm; height: 297mm; padding: 10mm 13mm; page-break-after: always; position: relative; }
.cap { position: absolute; left: 13mm; right: 13mm; bottom: 4mm; font-size: 7pt; color: #777; text-align: center; }
.grid-r { display: grid; grid-template-columns: repeat(4, 40mm); column-gap: 8mm; row-gap: 6.5mm; justify-content: center; }
.round { width: 40mm; height: 40mm; border-radius: 50%; background: ${ORANGE}; padding: 2.2mm; }
.ring { width: 100%; height: 100%; border-radius: 50%; background: #fff; border: .5mm dashed ${ORANGE}; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; line-height: 1.05; }
.brand { font-size: 7pt; font-weight: 700; letter-spacing: .18em; color: ${GREEN}; }
.ss { font-size: 11.5pt; font-weight: 700; margin: .8mm 0; }
.dna { font-size: 5.6pt; font-weight: 600; color: ${ORANGE}; }
.ord { font-size: 6pt; margin-top: 1.4mm; }
.age { font-size: 5.5pt; font-weight: 700; margin-top: .8mm; background: ${INK}; color: #fff; border-radius: 99mm; padding: .3mm 1.6mm; }
.grid-s { display: grid; grid-template-columns: repeat(2, 85mm); column-gap: 8mm; row-gap: 3.2mm; justify-content: center; }
.strip { width: 85mm; height: 18mm; border-radius: 2mm; background: #fff; border: 1.6mm solid ${ORANGE}; display: grid; grid-template-columns: 1fr; align-content: center; justify-items: center; text-align: center; line-height: 1.15; }
.strip .l { font-size: 8.5pt; font-weight: 700; letter-spacing: .08em; }
.strip .m { font-size: 6.2pt; font-weight: 600; color: ${ORANGE}; }
.strip .o { font-size: 6.2pt; }
</style></head><body>
<section class="page"><div class="grid-r">${round.repeat(24)}</div><div class="cap">Ekoyini Safety Seal, round 40 mm (24 per A4). Print at 100% (actual size) on sticker paper or destructible vinyl. Stick over the closed bag.</div></section>
<section class="page"><div class="grid-s">${strip.repeat(26)}</div><div class="cap">Ekoyini Safety Seal, strip 85 x 18 mm (26 per A4). Print at 100% (actual size). Stick over the bottle cap and down both sides of the neck.</div></section>
</body></html>`;

(async () => {
  const tmp = path.join(__dirname, '.tmp.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const pg = await browser.newPage();
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, 'ekoyini-safety-seal-stickers-A4.pdf');
  await pg.pdf({ path: out, format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await pg.setViewportSize({ width: 794, height: 1123 });
  await pg.screenshot({ path: path.join(__dirname, 'preview.png'), clip: { x: 0, y: 0, width: 794, height: 1123 } });
  await browser.close();
  fs.rmSync(tmp, { force: true });
  console.log('built', out);
})();

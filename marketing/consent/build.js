// Filming & photo consent forms for the promo video (founder, 5 Dec 2026).
// Page 1: each person who appears (customers, drivers, staff, owners on camera).
// Page 2: the business / location (taverns, tshisanyama spots).
// Prints well in black and white. Not reviewed by an attorney.
//   node marketing/consent/build.js  ->  marketing/consent/ekoyini-filming-consent-form.pdf
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const LOGO = fs.readFileSync(path.join(ROOT, 'marketing', 'brand', 'ekoyini-logo-traced.svg'), 'utf8');
const INK = '#10190d', ORANGE = '#e85a0c';
const COMPANY = 'K2020465422 (South Africa) (Pty) Ltd, trading as Ekoyini Holdings (Pty) Ltd, registration number 2020/465422/07';
const CONTACT = 'WhatsApp 064 004 5465 · support@ekoyini.co.za';

const box = (t) => `<li><span class="cb"></span><span>${t}</span></li>`;
const field = (label, wide) => `<div class="field${wide ? ' wide' : ''}"><span>${label}</span><i></i></div>`;
const head = (title, sub) => `<header><div class="logo">${LOGO}</div><div><h1>${title}</h1><p>${sub}</p></div></header>`;
const foot = (n) => `<div class="foot">${COMPANY} · ${CONTACT} · Form ${n} of 2 · Keep the signed form and take a photo of it.</div>`;

const personPage = `<section class="page">
${head('Filming & photo consent', 'For each person who appears in the Ekoyini promo video, adverts or photos. One form per person.')}
<p class="intro">Ekoyini is making a short promo video and photos to advertise the Ekoyini drinks delivery app. Please read this, tick what you agree to, and sign. You don’t have to take part.</p>
<div class="grid">${field('Full name')}${field('Cell number')}${field('Place of filming')}${field('Date')}</div>

<h2>1. Age</h2>
<ul class="checks">${box('I am <b>25 years or older</b>. (Alcohol adverts may only show people aged 25 and over.)')}${box('Ekoyini checked my ID to confirm my age. No ID number is written down or copied. &nbsp; Checked by (initials): ______')}</ul>

<h2>2. What I agree to</h2>
<ul class="checks">
${box('Ekoyini may <b>film and photograph me</b> and <b>record my voice</b>.')}
${box('Ekoyini may use these recordings to <b>advertise Ekoyini</b>: on Facebook, Instagram, TikTok, WhatsApp, YouTube, the Ekoyini website and app, on posters and flyers, and in presentations to partners and investors. Online, this can be seen anywhere.')}
${box('Ekoyini may <b>edit</b> the recordings (cut them, add music, text and captions), but will not change what I said in a way that changes its meaning.')}
${box('Ekoyini may show my <b>first name</b> on screen. (Leave blank if you don’t want your name shown.)')}
</ul>

<h2>3. What Ekoyini promises</h2>
<ul class="promises">
<li>We will <b>not</b> show you drinking alcohol, drunk, or driving after drinking, or in a way that embarrasses you.</li>
<li>We will <b>not</b> sell your image or voice, or give it to another company for its own adverts.</li>
<li>Payment: &nbsp;<span class="cb inline"></span> No payment &nbsp;&nbsp; <span class="cb inline"></span> R________ paid on ____________</li>
</ul>

<h2>4. Changing your mind</h2>
<p class="small">You can withdraw this consent at any time: ${CONTACT}. Within 14 days we will stop any new use and remove posts on Ekoyini’s own pages, website and app that show you. We cannot take back posters or flyers already printed and handed out, or copies other people have already shared.</p>

<h2>5. Your personal information (POPIA)</h2>
<p class="small">The responsible party is ${COMPANY}. We collect your name, cell number, image and voice only to make and use Ekoyini adverts, and keep this form for as long as we use the recordings and one year after, to show we had your permission. We do not use your number for marketing unless you agree separately. You may ask to see or correct your information, or ask us to delete it, using the contact details above, and you may complain to the Information Regulator (inforegulator.org.za). Ekoyini’s Privacy Policy is at www.ekoyini.co.za/privacy.html.</p>

<div class="sign">
  <div>${field('Signature of person filmed', true)}${field('Date', true)}</div>
  <div>${field('For Ekoyini: name and signature', true)}${field('Date', true)}</div>
</div>
${foot(1)}
</section>`;

const venuePage = `<section class="page">
${head('Location & business consent', 'For the owner or manager of a tavern, tshisanyama or other place where Ekoyini films.')}
<p class="intro">Ekoyini would like to film and photograph at your business for the Ekoyini promo video and adverts. Anyone who appears on camera, the owner included, also signs their own <b>Filming & photo consent</b> form.</p>
<div class="grid">${field('Business name')}${field('Area / address')}${field('Owner or manager name')}${field('Cell number')}${field('Date(s) of filming')}${field('Liquor licence number (taverns)')}</div>

<h2>1. Permission</h2>
<ul class="checks">
${box('I am the <b>owner or manager</b> of this business and I am allowed to give this permission.')}
${box('Ekoyini may <b>film and photograph</b> at the business on the date(s) above, inside and outside, including our sign and the people who signed their own consent forms.')}
${box('Ekoyini may show the <b>business name, sign and area</b> in its adverts: on Facebook, Instagram, TikTok, WhatsApp, YouTube, the Ekoyini website and app, and on posters and flyers.')}
${box('<b>Partner taverns only:</b> this business is an <b>Ekoyini partner</b> (Partner Tavern Agreement signed on ____________), and I agree to say so on camera. My words are true and my own.')}
</ul>

<h2>2. During filming</h2>
<ul class="promises">
<li>Ekoyini films <b>only adults aged 25 and over who signed a form</b>. Customers who didn’t sign stay out of the shot, or are blurred or cut out.</li>
<li>Nobody is filmed <b>drinking alcohol or drunk</b>, and no one under 18 is in the shot.</li>
<li>Ekoyini films at a time that suits the business and doesn’t get in the way of customers or staff.</li>
<li>No prices, “cheapest” claims or offers are said on camera.</li>
</ul>

<h2>3. Changing your mind</h2>
<p class="small">You can withdraw this permission at any time: ${CONTACT}. Within 14 days Ekoyini will stop any new use and remove posts on its own pages, website and app that show the business. Printed posters and flyers already handed out, and copies others already shared, cannot be taken back. Your personal information is handled as set out on form 1 and in Ekoyini’s Privacy Policy (www.ekoyini.co.za/privacy.html).</p>

<div class="sign">
  <div>${field('Signature of owner / manager', true)}${field('Date', true)}</div>
  <div>${field('For Ekoyini: name and signature', true)}${field('Date', true)}</div>
</div>
${foot(2)}
</section>`;

const css = `
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
@font-face { font-family: 'Anton'; src: url('${url('marketing/fonts/Anton-latin.woff2')}') format('woff2'); }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Space Grotesk', sans-serif; color: ${INK}; font-size: 9.2pt; line-height: 1.36; }
.page { position: relative; width: 210mm; height: 297mm; padding: 12mm 15mm 16mm; page-break-after: always; border-top: 5mm solid ${ORANGE}; }
header { display: flex; align-items: center; gap: 6mm; padding-bottom: 3mm; border-bottom: .5mm solid ${INK}; }
.logo svg { width: 38mm; height: auto; display: block; }
h1 { font-family: 'Anton', sans-serif; font-weight: 400; text-transform: uppercase; font-size: 19pt; line-height: 1; letter-spacing: .01em; }
header p { font-size: 9pt; margin-top: 1mm; }
.intro { margin-top: 3.5mm; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.4mm 8mm; margin-top: 3mm; }
.field { display: flex; flex-direction: column; gap: 1mm; }
.field span { font-size: 7.8pt; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: #444; }
.field i { display: block; height: 6.2mm; border-bottom: .35mm solid ${INK}; }
h2 { font-size: 10pt; margin-top: 3.4mm; padding-bottom: 1mm; color: ${ORANGE}; text-transform: uppercase; letter-spacing: .06em; }
.checks, .promises { list-style: none; display: flex; flex-direction: column; gap: 1.8mm; margin-top: 1.5mm; }
.checks li { display: grid; grid-template-columns: 6mm 1fr; align-items: start; }
.cb { display: inline-block; width: 4.2mm; height: 4.2mm; border: .4mm solid ${INK}; border-radius: .6mm; margin-top: .4mm; }
.cb.inline { vertical-align: -1mm; margin: 0 1mm 0 0; }
.promises li { padding-left: 5mm; position: relative; }
.promises li::before { content: ''; position: absolute; left: .5mm; top: 1.6mm; width: 2mm; height: 2mm; border-radius: 50%; background: ${ORANGE}; }
.small { font-size: 8.1pt; margin-top: 1.2mm; }
.sign { display: grid; grid-template-columns: 1fr 1fr; gap: 8mm; margin-top: 3.5mm; }
.sign > div { display: grid; grid-template-columns: 1fr; gap: 3mm; }
.sign .field i { height: 8mm; }
.foot { position: absolute; left: 15mm; right: 15mm; bottom: 7mm; font-size: 7pt; color: #555; border-top: .3mm solid #bbb; padding-top: 1.5mm; }
`;

(async () => {
  const tmp = path.join(__dirname, '.tmp.html');
  fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${personPage}${venuePage}</body></html>`);
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const over = await pg.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => { const f = p.querySelector('.foot').getBoundingClientRect(); const s = p.querySelector('.sign').getBoundingClientRect(); return s.bottom > f.top - 2 ? i + 1 : 0; }).filter(Boolean));
  if (over.length) console.warn('  ! page(s) run into the footer:', over.join(', '));
  const out = path.join(__dirname, 'ekoyini-filming-consent-form.pdf');
  await pg.pdf({ path: out, format: 'A4', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  await browser.close();
  fs.rmSync(tmp, { force: true });
  console.log('built', out);
})();

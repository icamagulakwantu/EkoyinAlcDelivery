// Orange poster + flyer set (founder, 5 Dec 2026): "more creative and artistic".
// Sunburst rays, halftone dots, kasi signwriter headline (Anton), hand-lettered
// notes (Permanent Marker), a taped QR ticket, a drawn tavern -> driver -> you
// route, stickers and drawn drinks. All vector, so it prints sharp at any size.
//   node marketing/posters/build-art.js
// Output (marketing/posters/art/), print run of 5 Dec 2026:
//   ekoyini-A1-posters-orange.pdf    10 pages, print ONE of each: the 3 spots
//                                    (Lifa and Mafa, KwaMagxaki Butchery, Patzar
//                                    Butchery) + the 7 PLACES below
//   ekoyini-A3-poster-orange-app.pdf 1 page, the general app poster (no place), print 10
//   ekoyini-A5-flyer-orange.pdf      front + back (print double-sided)
//   previews/*.jpg                   phone previews (not for printing)
// Rules kept: 18+ line, "Drink responsibly", "Never drink and drive", no people
// drinking, no price claims. QR codes open the tracking links (/go/...).
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const QRCode = require('qrcode');
const { chromium } = require('playwright');
const { slugify, POSTER_PREFIX } = require('../../lib/link-sources.js');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'art');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const BASE = 'https://www.ekoyini.co.za';
const INK = '#10190d', LIME = '#c6f432', CREAM = '#fff4e6', HOT = '#ff5a00';
const LOGO = fs.readFileSync(path.join(ROOT, 'marketing', 'brand', 'ekoyini-logo-traced.svg'), 'utf8');
const venues = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'venues.json'), 'utf8')).venues.filter((v) => v.listed !== false);
// Taverns and other places with a poster (founder, 5 Dec 2026). `db` is the
// name the link is made from (the tavern's name in the database, or
// POSTER_PLACES in lib/link-sources.js), so the QR opens /go/poster-<slug>.
// `show` is the name printed on the poster. Only say "partner" where the
// tavern has signed.
const PLACES = [
  { show: 'KwaSiba', db: 'KwaSiba', signed: true },
  { show: 'Mabaso', db: 'Mabaso' },
  { show: 'Gqalane Tavern', db: "Oom Cola's Place (Gqalane Tavern)" },
  { show: 'Maxobho Tavern', db: 'Maxobho Tavern' },
  { show: 'Melisizwe Carwash', db: 'Melisizwe Carwash', carwash: true },
  { show: 'One Way Bottle Store', db: 'One Way Bottle Store' },
  { show: "Coke's Tavern", db: "Coke's Tavern" },
];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── Background art: sunburst rays + halftone corners (viewBox in A1 mm) ──
function background() {
  const cx = 297, cy = 330, R = 1400, n = 30;
  let rays = '';
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * Math.PI * 2, a2 = a1 + Math.PI / n;
    rays += `<path d="M${cx},${cy} L${(cx + R * Math.cos(a1)).toFixed(1)},${(cy + R * Math.sin(a1)).toFixed(1)} L${(cx + R * Math.cos(a2)).toFixed(1)},${(cy + R * Math.sin(a2)).toFixed(1)} Z"/>`;
  }
  let dots = '';
  const corner = (ox, oy, dirx, diry) => {
    for (let r = 0; r < 14; r++) for (let c = 0; c < 14; c++) {
      const d = Math.hypot(r, c); if (d > 13) continue;
      const rad = Math.max(0, 3.4 * (1 - d / 13));
      if (rad < .35) continue;
      dots += `<circle cx="${ox + dirx * (c * 9 + 4.5)}" cy="${oy + diry * (r * 9 + 4.5)}" r="${rad.toFixed(2)}"/>`;
    }
  };
  corner(594, 0, -1, 1); corner(0, 841, 1, -1);
  return `<svg class="bg" viewBox="0 0 594 841" preserveAspectRatio="none" aria-hidden="true">
    <defs><radialGradient id="glow" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#ffb066"/><stop offset=".55" stop-color="#ff7a1f"/><stop offset="1" stop-color="${HOT}"/></radialGradient></defs>
    <rect width="594" height="841" fill="url(#glow)"/>
    <g fill="#fff" opacity=".11">${rays}</g>
    <g fill="${INK}" opacity=".16">${dots}</g>
  </svg>`;
}

// ── Drawings ────────────────────────────────────────────────────────────
const bottle = `<svg class="d-bottle" viewBox="0 0 100 300" aria-hidden="true"><path fill="${INK}" d="M38 0h24v44c0 12 20 28 20 54v188a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14V98c0-26 20-42 20-54z"/><rect x="34" y="0" width="32" height="14" rx="3" fill="${LIME}"/><rect x="22" y="148" width="56" height="74" rx="7" fill="${LIME}"/><text x="50" y="192" font-family="Anton" font-size="20" fill="${INK}" text-anchor="middle">COLD</text><rect x="27" y="104" width="7" height="160" rx="3.5" fill="#fff" opacity=".35"/><g fill="#fff" opacity=".75"><ellipse cx="64" cy="118" rx="3" ry="5"/><ellipse cx="70" cy="246" rx="2.6" ry="4.2"/><ellipse cx="55" cy="270" rx="2" ry="3.4"/><ellipse cx="68" cy="134" rx="1.6" ry="2.6"/></g></svg>`;
const can = `<svg class="d-can" viewBox="0 0 120 220" aria-hidden="true"><rect x="8" y="14" width="104" height="200" rx="16" fill="${INK}"/><rect x="16" y="2" width="88" height="20" rx="8" fill="#2b3b27"/><rect x="8" y="78" width="104" height="62" fill="#fff"/><path d="M8 78 Q60 100 112 78 V96 Q60 118 8 96Z" fill="${HOT}"/><text x="60" y="132" font-family="Anton" font-size="18" fill="${INK}" text-anchor="middle">ICE-COLD</text><rect x="20" y="30" width="9" height="168" rx="4.5" fill="#fff" opacity=".3"/><g fill="#fff" opacity=".75"><ellipse cx="92" cy="58" rx="3" ry="5"/><ellipse cx="84" cy="172" rx="2.6" ry="4.2"/><ellipse cx="98" cy="190" rx="2" ry="3.4"/></g></svg>`;
const ice = (r, cls = 'd-ice') => `<svg class="${cls}" viewBox="0 0 100 100" style="transform:rotate(${r}deg)" aria-hidden="true"><rect x="6" y="6" width="88" height="88" rx="18" fill="#e9fbff" opacity=".85" stroke="${INK}" stroke-width="5"/><path d="M24 30 Q30 22 44 22" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M70 72 L80 62" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".35"/></svg>`;
const starburst = (fill, n = 22) => {
  let p = ''; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; const rr = i % 2 ? 41 : 50; p += `${(50 + rr * Math.cos(a)).toFixed(1)},${(50 + rr * Math.sin(a)).toFixed(1)} `; }
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${p}" fill="${fill}" stroke="${INK}" stroke-width="2.2"/></svg>`;
};
const arrow = `<svg class="d-arrow" viewBox="0 0 120 90" aria-hidden="true"><path d="M6 14 C 40 4, 86 18, 104 66" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M90 60 L106 74 L112 52" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const tape = (r, cls) => `<div class="tape ${cls}" style="transform:rotate(${r}deg)"></div>`;

// Route: tavern -> driver -> you (viewBox 0 0 520 92)
const route = (endLabel) => `<div class="route">
  <svg viewBox="0 0 520 92" aria-hidden="true">
    <path d="M70 52 C 170 0, 340 100, 452 46" fill="none" stroke="${INK}" stroke-width="4.5" stroke-dasharray="11 9" stroke-linecap="round"/>
    <g transform="translate(14 14)"><rect x="0" y="22" width="78" height="54" rx="4" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-6 26 L39 0 L84 26Z" fill="${INK}"/><rect x="30" y="46" width="18" height="30" fill="${HOT}" stroke="${INK}" stroke-width="3"/><rect x="8" y="34" width="16" height="14" fill="${LIME}" stroke="${INK}" stroke-width="3"/><rect x="54" y="34" width="16" height="14" fill="${LIME}" stroke="${INK}" stroke-width="3"/></g>
    <g transform="translate(212 30) scale(.42)"><path fill="${INK}" d="M20 70c0-10 8-18 18-20l34-6 30-28c6-5 13-8 21-8h52c9 0 17 4 22 11l22 26 26 6c9 2 15 10 15 19v18c0 6-5 11-11 11H31c-6 0-11-5-11-11z"/><path fill="#cfe9ff" d="M112 22h32v30h-56zM152 22h20c5 0 9 2 12 6l18 24h-50z"/><circle cx="70" cy="100" r="20" fill="#fff" stroke="${INK}" stroke-width="10"/><circle cx="200" cy="100" r="20" fill="#fff" stroke="${INK}" stroke-width="10"/></g>
    <g transform="translate(438 4)"><path d="M30 84 C 30 84 4 54 4 32 a26 26 0 0 1 52 0 C 56 54 30 84 30 84Z" fill="${LIME}" stroke="${INK}" stroke-width="4.5"/><circle cx="30" cy="31" r="10" fill="#fff" stroke="${INK}" stroke-width="4"/></g>
  </svg>
  <div class="route-labels"><span>Your local tavern<br>packs &amp; seals it</span><span>Our driver<br>brings it</span><span>${endLabel}</span></div>
</div>`;

// ── One poster page (A1 design units: 1u = 1 mm at A1) ─────────────────
async function poster({ code, kicker, line1, line2, note, sticker, endLabel, checkout }) {
  const link = `${BASE}/go/${code}`;
  const qr = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: INK, light: '#ffffff' } });
  return `<section class="page">${background()}
  <div class="content">
    <div class="logo">${LOGO}</div>
    <div class="kicker">${esc(kicker)}</div>
    <h1><span class="fit l1">${line1}</span><span class="fit l2">${line2}</span></h1>
    <p class="note">${note}</p>
    <div class="stage">
      <div class="drinks">${bottle}${can}${ice(-14)}${ice(18, 'd-ice small')}</div>
      <div class="scanme"><span>SCAN ME!</span>${arrow}</div>
      <div class="ticket">${tape(-8, 't1')}${tape(10, 't2')}<div class="qr">${qr}</div><div class="ticket-cap">Point your phone camera here</div></div>
      <div class="sticker big">${starburst(LIME)}<span>${sticker}</span></div>
      <div class="sticker age"><span>18+</span></div>
    </div>
    ${route(endLabel)}
    ${checkout ? `<div class="checkout">At checkout, tap <b>“${esc(checkout)}”</b> under <b>“Chilling at a spot?”</b></div>` : ''}
  </div>
  <footer><svg class="zig" viewBox="0 0 594 12" preserveAspectRatio="none" aria-hidden="true"><path d="${Array.from({ length: 50 }, (_, i) => `${i === 0 ? 'M' : 'L'}${(i * 594 / 49).toFixed(2)},${i % 2 ? 0 : 12}`).join(' ')} L594,12 L0,12Z" fill="${INK}"/></svg>
    <div class="foot-in"><b>${link.replace('https://', '')}</b><span>Your kasi alcohol delivery app · Card · Instant EFT${checkout ? ' · Cash welcome here' : ''} · Minimum order R300</span><span class="legal">Not for sale to persons under the age of 18. Drink responsibly. Never drink and drive.</span></div>
  </footer>
</section>`;
}

function posterCSS(k, pageW, pageH) {
  const u = (n) => `${(n * k).toFixed(3)}mm`;
  return `
@font-face { font-family: 'Anton'; src: url('${url('marketing/fonts/Anton-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Permanent Marker'; src: url('${url('marketing/fonts/PermanentMarker-latin.woff2')}') format('woff2'); }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
@page { size: ${pageW}mm ${pageH}mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Space Grotesk', sans-serif; color: ${INK}; }
.page { position: relative; overflow: hidden; width: ${pageW}mm; height: ${pageH}mm; page-break-after: always; }
.bg { position: absolute; inset: 0; width: 100%; height: 100%; }
.content { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; padding: ${u(26)} ${u(34)} 0; height: calc(100% - ${u(66)}); }
.logo { background: #fff; border-radius: ${u(26)}; padding: ${u(7)} ${u(16)}; box-shadow: ${u(2)} ${u(6)} 0 ${INK}; transform: rotate(-1.5deg); border: ${u(1.4)} solid ${INK}; }
.logo svg { width: ${u(140)}; height: auto; display: block; }
.kicker { margin-top: ${u(15)}; background: ${INK}; color: ${LIME}; font-weight: 700; font-size: ${u(13)}; letter-spacing: .16em; text-transform: uppercase; padding: ${u(3.6)} ${u(14)}; border-radius: ${u(99)}; transform: rotate(1.5deg); }
h1 { margin-top: ${u(10)}; width: 100%; display: flex; flex-direction: column; align-items: center; font-family: 'Anton', 'Impact', sans-serif; font-weight: 400; line-height: .95; text-transform: uppercase; letter-spacing: .005em; }
.fit { display: block; white-space: nowrap; font-size: ${u(78)}; }
.l1 { color: ${INK}; }
.l2 { color: #fff; text-shadow: ${[1, 2, 3, 4, 5].map((i) => `${u(i * 0.9)} ${u(i * 0.9)} 0 ${INK}`).join(', ')}; -webkit-text-stroke: ${u(0.9)} ${INK}; }
.note { margin-top: ${u(9)}; font-family: 'Permanent Marker', cursive; font-size: ${u(19)}; line-height: 1.15; transform: rotate(-2deg); max-width: ${u(500)}; }
.stage { position: relative; width: 100%; height: ${u(258)}; margin-top: ${u(14)}; }
.ticket { position: absolute; left: 50%; top: ${u(8)}; transform: translateX(-50%) rotate(-2.5deg); background: #fff; border: ${u(3.4)} solid ${INK}; border-radius: ${u(12)}; padding: ${u(13)} ${u(13)} ${u(8)}; box-shadow: ${u(3)} ${u(7)} 0 ${INK}; }
.qr svg { width: ${u(188)}; height: ${u(188)}; display: block; }
.ticket-cap { margin-top: ${u(5)}; font-weight: 700; font-size: ${u(10.5)}; }
.tape { position: absolute; width: ${u(62)}; height: ${u(18)}; background: rgba(255, 244, 214, .82); border: ${u(.6)} solid rgba(16,25,13,.18); }
.tape.t1 { left: ${u(-20)}; top: ${u(-8)}; } .tape.t2 { right: ${u(-20)}; top: ${u(-8)}; }
.drinks { position: absolute; left: ${u(2)}; bottom: ${u(6)}; width: ${u(150)}; height: ${u(240)}; }
.d-bottle { position: absolute; left: ${u(8)}; bottom: 0; width: ${u(66)}; height: ${u(198)}; transform: rotate(-6deg); }
.d-can { position: absolute; left: ${u(70)}; bottom: 0; width: ${u(68)}; height: ${u(125)}; transform: rotate(5deg); }
.d-ice { position: absolute; left: ${u(-6)}; bottom: ${u(-4)}; width: ${u(44)}; height: ${u(44)}; }
.d-ice.small { left: ${u(118)}; bottom: ${u(118)}; width: ${u(30)}; height: ${u(30)}; }
.scanme { position: absolute; left: ${u(24)}; top: ${u(-2)}; display: flex; align-items: flex-start; gap: ${u(2)}; transform: rotate(-8deg); }
.scanme span { font-family: 'Permanent Marker', cursive; font-size: ${u(22)}; color: #fff; text-shadow: ${u(1.3)} ${u(1.3)} 0 ${INK}; }
.d-arrow { width: ${u(56)}; height: ${u(42)}; margin-top: ${u(10)}; }
.sticker { position: absolute; display: grid; place-items: center; text-align: center; }
.sticker svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.sticker span { position: relative; font-family: 'Anton', sans-serif; text-transform: uppercase; line-height: .98; }
.sticker.big { right: ${u(-2)}; top: ${u(-8)}; width: ${u(118)}; height: ${u(118)}; transform: rotate(12deg); }
.sticker.big span { font-size: ${u(19)}; }
.sticker.age { right: ${u(22)}; bottom: ${u(14)}; width: ${u(56)}; height: ${u(56)}; border-radius: 50%; background: ${INK}; border: ${u(2.4)} solid #fff; transform: rotate(-10deg); }
.sticker.age span { color: #fff; font-size: ${u(22)}; }
.route { width: 100%; margin-top: ${u(10)}; }
.route svg { width: ${u(520)}; height: ${u(92)}; display: block; margin: 0 auto; }
.route-labels { display: grid; grid-template-columns: 1fr 1fr 1fr; width: ${u(520)}; margin: ${u(2)} auto 0; font-weight: 700; font-size: ${u(11.5)}; line-height: 1.15; }
.route-labels span:first-child { text-align: left; } .route-labels span:last-child { text-align: right; }
.checkout { margin-top: ${u(9)}; background: #fff; border: ${u(1.6)} solid ${INK}; border-radius: ${u(99)}; padding: ${u(3.5)} ${u(14)}; font-size: ${u(11.5)}; box-shadow: ${u(1.5)} ${u(3)} 0 ${INK}; }
footer { position: absolute; left: 0; right: 0; bottom: 0; height: ${u(66)}; }
.zig { position: absolute; left: 0; top: 0; width: 100%; height: ${u(12)}; }
.foot-in { position: absolute; left: 0; right: 0; top: ${u(11.5)}; bottom: 0; background: ${INK}; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${u(2)}; padding: 0 ${u(24)}; text-align: center; }
.foot-in b { color: ${LIME}; font-size: ${u(17)}; letter-spacing: .01em; }
.foot-in span { font-size: ${u(10)}; font-weight: 600; }
.foot-in .legal { font-size: ${u(9)}; font-weight: 500; opacity: .9; }
`;
}

// ── Flyer back (A5, real mm) ────────────────────────────────────────────
function flyerBack() {
  const step = (n, title, text, icon) => `<div class="fb-step"><div class="fb-ic">${icon}<b>${n}</b></div><div><h3>${title}</h3><p>${text}</p></div></div>`;
  const phoneIc = `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10.5 18.5h3"/></svg>`;
  const bottleIc = `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M10 2h4v4.2l1.6 2.6V20a2 2 0 0 1-2 2h-3.2a2 2 0 0 1-2-2V8.8L10 6.2z"/></svg>`;
  const carIc = `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>`;
  return `<section class="page back">${background()}
  <div class="fb">
    <div class="fb-top"><div class="logo">${LOGO}</div><div class="fb-kick">How it works</div></div>
    <h2 class="fb-title">Three taps.<br><span>Ice-cold at your spot.</span></h2>
    ${step(1, 'Open the app', 'Scan the code or go to <b>ekoyini.co.za</b>. Free, light on data, Android and iPhone.', phoneIc)}
    ${step(2, 'Pick your drinks', 'Beer, ciders, spirits, mixers and ice from local taverns. Minimum order R300.', bottleIc)}
    ${step(3, 'We bring it', 'A partner tavern packs and seals it. Our driver brings it: show your ID, give your PIN, it’s yours.', carIc)}
    <div class="fb-spots"><h3>At the braai? We bring it there.</h3>
      <p>${venues.map((v) => esc(v.name)).join(' · ')}</p>
      <small>Tap your spot at checkout under “Chilling at a spot?”. Cash welcome there.</small></div>
    <div class="fb-pay">Card · Apple Pay · Google Pay · Instant EFT</div>
    <div class="fb-trust"><span>Sealed by your tavern</span><span>ID checked</span><span>Only you get the PIN</span></div>
  </div>
  <footer class="fb-foot"><b>www.ekoyini.co.za</b><span>Not for sale to persons under the age of 18. Drink responsibly. Never drink and drive.</span></footer>
</section>`;
}

const FLYER_BACK_CSS = `
.back .fb { position: relative; height: calc(100% - 17mm); padding: 7mm 8mm 6mm; display: flex; flex-direction: column; justify-content: space-between; gap: 3mm; }
.fb-top { display: flex; align-items: center; justify-content: space-between; }
.back .logo { padding: 1.6mm 3.6mm; border-radius: 6mm; box-shadow: .6mm 1.5mm 0 ${INK}; border-width: .4mm; }
.back .logo svg { width: 30mm; }
.fb-kick { background: ${INK}; color: ${LIME}; font-weight: 700; font-size: 3.2mm; letter-spacing: .14em; text-transform: uppercase; padding: 1mm 3.4mm; border-radius: 99mm; transform: rotate(2deg); }
.fb-title { font-family: 'Anton', sans-serif; font-weight: 400; text-transform: uppercase; font-size: 10.5mm; line-height: .98; margin-top: 1mm; }
.fb-title span { color: #fff; text-shadow: .3mm .3mm 0 ${INK}, .6mm .6mm 0 ${INK}, .9mm .9mm 0 ${INK}; -webkit-text-stroke: .25mm ${INK}; }
.fb-step { display: grid; grid-template-columns: 15mm 1fr; gap: 3mm; align-items: center; background: #fff; border: .5mm solid ${INK}; border-radius: 4mm; padding: 2.4mm 3mm; box-shadow: .6mm 1.4mm 0 ${INK}; }
.fb-ic { position: relative; width: 14mm; height: 14mm; border-radius: 50%; background: ${LIME}; border: .5mm solid ${INK}; display: grid; place-items: center; }
.fb-ic svg { width: 7mm; height: 7mm; }
.fb-ic b { position: absolute; right: -1.6mm; top: -1.6mm; width: 5.6mm; height: 5.6mm; border-radius: 50%; background: ${INK}; color: #fff; font-size: 3.2mm; display: grid; place-items: center; }
.fb-step h3 { font-family: 'Anton', sans-serif; font-weight: 400; text-transform: uppercase; font-size: 5mm; line-height: 1; }
.fb-step p { font-size: 3mm; line-height: 1.3; margin-top: .6mm; }
.fb-spots { background: ${INK}; color: #fff; border-radius: 4mm; padding: 2.8mm 3.4mm; transform: rotate(-1deg); }
.fb-spots h3 { font-family: 'Permanent Marker', cursive; font-weight: 400; font-size: 4.6mm; color: ${LIME}; }
.fb-spots p { font-weight: 700; font-size: 3.3mm; margin-top: .8mm; }
.fb-spots small { display: block; font-size: 2.6mm; opacity: .9; margin-top: .6mm; }
.fb-pay { text-align: center; font-weight: 700; font-size: 3.2mm; }
.fb-trust { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.6mm; }
.fb-trust span { background: rgba(255,255,255,.85); border: .4mm solid ${INK}; border-radius: 99mm; padding: .8mm 2.6mm; font-weight: 700; font-size: 2.7mm; }
.fb-foot { position: absolute; left: 0; right: 0; bottom: 0; height: 17mm; background: ${INK}; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .8mm; text-align: center; padding: 0 6mm; }
.fb-foot b { color: ${LIME}; font-size: 4.6mm; }
.fb-foot span { font-size: 2.5mm; }
`;

// Scale each headline line to fit the width (runs in the page before printing)
const FIT = `<script>document.fonts.ready.then(() => { document.querySelectorAll('h1').forEach((h) => { h.querySelectorAll('.fit').forEach((s) => { const max = h.clientWidth; const w = s.scrollWidth; if (w > max) s.style.fontSize = (parseFloat(getComputedStyle(s).fontSize) * max / w * 0.98) + 'px'; }); }); document.body.dataset.ready = '1'; });</script>`;

function spec(v) {
  return v
    ? { code: POSTER_PREFIX + slugify(v.name), kicker: `At ${v.name}`, line1: 'No long queues.', line2: 'Keep your spot.', note: 'ice-cold drinks, brought right here!', sticker: v.cash ? 'Cash<br>welcome<br>here' : 'Track<br>your<br>driver', endLabel: `You keep your<br>spot at ${esc(v.name)}`, checkout: v.name }
    : { code: 'poster', kicker: 'Drinks delivery · Nelson Mandela Bay', line1: 'No long queues.', line2: 'We bring it.', note: 'from your local tavern to your gate!', sticker: 'Free<br>app', endLabel: 'Delivered<br>to your gate', checkout: null };
}

// Tavern / car wash poster: nobody gets delivered TO these places, so the
// message is "next time, order from home". No cash claim (cash spots only).
function placeSpec(p) {
  const base = { code: POSTER_PREFIX + slugify(p.db), kicker: `At ${p.show}`, line1: 'No long queues.', endLabel: 'Delivered<br>to your gate', checkout: null };
  if (p.carwash) return { ...base, line2: 'We bring it.', note: 'ice-cold drinks, brought to your gate!', sticker: 'Track<br>your<br>driver' };
  return { ...base, line2: 'Order from home.', note: 'next time, we bring it to your gate!', sticker: p.signed ? 'Partner<br>tavern' : 'Free<br>app' };
}

async function render(browser, html, pdfPath, w, h, previewName) {
  // pdfPath null = previews only
  const tmp = path.join(OUT, '.tmp.html');
  fs.writeFileSync(tmp, html);
  const pxW = Math.round(w / 25.4 * 96), pxH = Math.round(h / 25.4 * 96);
  const pg = await browser.newPage({ viewport: { width: pxW, height: pxH } });
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.waitForFunction(() => document.body.dataset.ready === '1' || !document.querySelector('h1'), null, { timeout: 15000 }).catch(() => {});
  await pg.evaluate(() => document.fonts.ready);
  const bad = await pg.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => {
    const f = p.querySelector('footer').getBoundingClientRect();
    const items = [...p.querySelectorAll('.content > *, .fb > *')].map((e) => e.getBoundingClientRect().bottom);
    return Math.max(0, ...items) > f.top + 1 ? i + 1 : 0;
  }).filter(Boolean));
  if (bad.length) console.warn(`  ! ${path.basename(pdfPath || previewName)}: content runs into the footer on page(s) ${bad.join(', ')}`);
  if (pdfPath) await pg.pdf({ path: pdfPath, width: `${w}mm`, height: `${h}mm`, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  if (previewName) {
    const count = await pg.evaluate(() => document.querySelectorAll('.page').length);
    for (let i = 0; i < count; i++) {
      await pg.screenshot({ path: path.join(OUT, 'previews', `${previewName}-${i + 1}.jpg`), type: 'jpeg', quality: 82, fullPage: true, clip: { x: 0, y: i * pxH, width: pxW, height: pxH } });
    }
  }
  await pg.close();
  fs.rmSync(tmp, { force: true });
  console.log('built', pdfPath ? path.relative(ROOT, pdfPath) : `previews/${previewName}-*.jpg`);
}

(async () => {
  fs.mkdirSync(path.join(OUT, 'previews'), { recursive: true });
  for (const f of fs.readdirSync(path.join(OUT, 'previews'))) fs.rmSync(path.join(OUT, 'previews', f));
  const specs = [...venues.map(spec), ...PLACES.map(placeSpec)];
  const pages = [];
  for (const s of specs) pages.push(await poster(s));
  const general = await poster(spec(null));
  const browser = await chromium.launch();
  const doc = (css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}${FIT}</body></html>`;
  await render(browser, doc(posterCSS(1, 594, 841), pages.join('')), path.join(OUT, 'ekoyini-A1-posters-orange.pdf'), 594, 841, null);
  await render(browser, doc(posterCSS(0.25, 148.5, 210.25), pages.join('')), null, 148.5, 210.25, 'A1');
  await render(browser, doc(posterCSS(0.5, 297, 420), general), path.join(OUT, 'ekoyini-A3-poster-orange-app.pdf'), 297, 420, 'A3-app');
  fs.writeFileSync(path.join(OUT, 'qr-codes.txt'), [...specs, spec(null), { code: 'flyer' }].map((s) => `${BASE}/go/${s.code}`).join('\n') + '\n');
  // A5 flyer: front = the general poster at A5 scale with the flyer link; back = how it works
  const front = await poster({ ...spec(null), code: 'flyer' });
  const k5 = 148 / 594;
  await render(browser, doc(posterCSS(k5, 148, 210) + FLYER_BACK_CSS, front + flyerBack()), path.join(OUT, 'ekoyini-A5-flyer-orange.pdf'), 148, 210, 'A5-flyer');
  await browser.close();
})();

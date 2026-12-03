// Daily posts (founder, 3 Dec 2026): 14 catchy post cards in two sizes
// (story/ 1080x1920 for WhatsApp Status, TikTok and stories; feed/ 1080x1350
// for Facebook and Instagram posts) + a 4-week posting plan PDF with the
// caption to paste for every day (7 Dec 2026 to 3 Jan 2027).
//   node marketing/daily/build.js
// Alcohol advertising rules kept: 18+ line and "Drink responsibly" on every
// card, no people drinking, no discounts or "drink more" lines, alcohol is
// only linked with driving in "Never drink and drive".
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const INK = '#10190d', LIME = '#c6f432', ORANGE = '#ff6a1a', CREAM = '#faf6ee', GREEN = '#2f6c4b', BRAND_ORANGE = '#f4682a';
const LOGO = fs.readFileSync(path.join(ROOT, 'marketing', 'brand', 'ekoyini-logo-traced.svg'), 'utf8');

// ── Drawings ─────────────────────────────────────────────────────────────
const L = '#f2efe6';
const person = (c) => `<svg viewBox="0 0 60 130" class="d-person"><circle cx="30" cy="18" r="16" fill="${c}"/><rect x="8" y="40" width="44" height="88" rx="20" fill="${c}"/></svg>`;
const car = (body) => `<svg viewBox="0 0 260 120" class="d-car"><path fill="${body}" d="M20 70c0-10 8-18 18-20l34-6 30-28c6-5 13-8 21-8h52c9 0 17 4 22 11l22 26 26 6c9 2 15 10 15 19v18c0 6-5 11-11 11H31c-6 0-11-5-11-11z"/><path fill="#cfe9ff" opacity=".85" d="M112 22h32v30h-56zM152 22h20c5 0 9 2 12 6l18 24h-50z"/><circle cx="70" cy="100" r="20" fill="${INK}"/><circle cx="70" cy="100" r="8" fill="#ddd"/><circle cx="200" cy="100" r="20" fill="${INK}"/><circle cx="200" cy="100" r="8" fill="#ddd"/></svg>`;
const braai = (c) => `<svg viewBox="0 0 160 200" class="d-braai"><path d="M50 40c-8-12 8-18 0-32M80 40c-8-12 8-18 0-32M110 40c-8-12 8-18 0-32" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/><path fill="${c}" d="M12 70h136a68 68 0 0 1-136 0z"/><rect x="6" y="60" width="148" height="12" rx="6" fill="${c}"/><path d="M40 125l-18 70M120 125l18 70M80 138v58" stroke="${c}" stroke-width="9" stroke-linecap="round"/></svg>`;
const pSign = `<svg viewBox="0 0 100 160" class="d-psign"><rect x="10" y="0" width="80" height="80" rx="16" fill="#2563eb"/><text x="50" y="62" font-family="Space Grotesk" font-weight="700" font-size="60" fill="#fff" text-anchor="middle">P</text><rect x="44" y="80" width="12" height="80" fill="#9aa3ad"/></svg>`;
const bottle = (label, body = INK) => `<svg viewBox="0 0 100 300" class="d-bottle"><path fill="${body}" d="M38 0h24v44c0 12 20 28 20 54v188a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14V98c0-26 20-42 20-54z"/><rect x="22" y="150" width="56" height="70" rx="6" fill="${label}"/><rect x="28" y="104" width="7" height="150" rx="3.5" fill="#fff" opacity=".35"/></svg>`;
const can = (band, body = INK) => `<svg viewBox="0 0 120 220" class="d-can"><rect x="8" y="14" width="104" height="200" rx="14" fill="${body}"/><rect x="16" y="2" width="88" height="20" rx="8" fill="${body === INK ? '#2b3b27' : '#cfcabb'}"/><rect x="8" y="80" width="104" height="58" fill="${band}"/><rect x="20" y="30" width="9" height="168" rx="4.5" fill="#fff" opacity=".3"/></svg>`;
const ice = (r = 12) => `<svg viewBox="0 0 100 100" class="d-ice" style="transform:rotate(${r}deg)"><rect x="6" y="6" width="88" height="88" rx="18" fill="#fff" opacity=".6"/><rect x="6" y="6" width="88" height="88" rx="18" fill="none" stroke="#fff" stroke-width="4"/><path d="M24 30 Q30 22 44 22" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/></svg>`;
const NO = `<svg viewBox="0 0 24 24" class="d-no"><circle cx="12" cy="12" r="10.2" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M4.8 4.8l14.4 14.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const pin = (c) => `<svg viewBox="0 0 24 24" class="d-pin"><path fill="${c}" stroke="${INK}" stroke-width="1.2" d="M12 22s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="10" r="2.8" fill="#fff"/></svg>`;
const tv = `<svg viewBox="0 0 200 150" class="d-tv"><rect x="6" y="6" width="188" height="112" rx="14" fill="${INK}" stroke="${L}" stroke-width="6"/><rect x="20" y="20" width="160" height="84" rx="6" fill="#1f7a4d"/><path d="M100 30v64M20 62h160" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="100" cy="62" r="16" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><rect x="70" y="124" width="60" height="10" rx="5" fill="${L}"/></svg>`;
const cloud = `<svg viewBox="0 0 220 200" class="d-cloud"><path fill="#fff" d="M60 110a40 40 0 0 1 8-79 56 56 0 0 1 104 18 34 34 0 0 1-4 68H60z"/><path d="M70 140l-10 22M110 140l-10 22M150 140l-10 22M90 172l-8 18M130 172l-8 18" stroke="#3b82f6" stroke-width="8" stroke-linecap="round"/></svg>`;
const cardIcon = `<svg viewBox="0 0 220 150" class="d-cardicon"><rect x="6" y="6" width="208" height="138" rx="18" fill="${INK}"/><rect x="6" y="40" width="208" height="26" fill="${LIME}"/><rect x="24" y="96" width="70" height="14" rx="7" fill="#fff" opacity=".8"/><circle cx="168" cy="104" r="16" fill="${ORANGE}"/><circle cx="186" cy="104" r="16" fill="#ffc700" opacity=".9"/></svg>`;
const heart = `<svg viewBox="0 0 24 24" class="d-heart"><path fill="${BRAND_ORANGE}" d="M12 21s-8-5.3-8-11.2A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8 2.8C20 15.7 12 21 12 21z"/></svg>`;
const sealBadge = `<svg viewBox="0 0 120 120" class="d-seal"><circle cx="60" cy="60" r="54" fill="${LIME}" stroke="${INK}" stroke-width="6"/><path d="M36 62l16 16 32-34" stroke="${INK}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const digits = (ds) => `<div class="d-digits">${ds.split('').map((d) => `<span>${d}</span>`).join('')}</div>`;
const phone = `<div class="d-phone"><img src="${url('public/images/app/screenshot-shop.jpg')}" alt=""></div>`;

// ── The 14 cards ────────────────────────────────────────────────────────
const CARDS = [
  { id: '01-no-long-queues', theme: 'orange', kicker: 'Skip the queue', title: 'No long<br><span class="mark">queues.</span>', sub: 'Don’t wait at the bottle store. Order on your phone and we bring it to you.',
    art: `<div class="row noq">${[1, 2, 3, 4, 5].map(() => person(INK)).join('')}${NO}</div>`,
    caption: 'Long queue at the bottle store? Skip it. 🙌 Order on your phone and we bring ice-cold drinks to you.' },
  { id: '02-keep-your-parking-spot', theme: 'lime', kicker: 'At the braai', title: 'Keep your<br><span class="mark">parking spot.</span>', sub: 'Stay where you are. Your drinks come to you.',
    art: `<div class="row">${pSign}${car(INK)}${braai(INK)}</div>`,
    caption: 'Found a good parking spot at the braai? Don’t lose it. 🚗 Order your drinks from right where you are and we bring them to you.' },
  { id: '03-leave-the-car-parked', theme: 'night', kicker: 'Never drink and drive', title: 'Leave the car<br><span class="mark">parked.</span>', sub: 'We bring the drinks to your gate. Never drink and drive.',
    art: `<div class="row">${pSign}${car(L)}</div>`,
    caption: 'Friends coming over? Leave the car parked. 🅿️ We bring the drinks to your gate. Never drink and drive.' },
  { id: '04-braai-is-on', theme: 'orange', kicker: 'Weekend', title: 'The braai is on.<br><span class="mark">Drinks are coming.</span>', sub: 'Order on your phone and watch your driver come to you, live.',
    art: `<div class="row">${braai(INK)}${bottle(LIME)}${can(LIME)}</div>`,
    caption: 'The braai is on, the drinks are coming. 🔥 Order on your phone and watch your driver come to you, live on the map.' },
  { id: '05-ice-sorted', theme: 'lime', kicker: 'Stay cold', title: 'Ice?<br><span class="mark">Sorted.</span>', sub: 'Add a bag of ice to your order. We bring it cold.',
    art: `<div class="row">${ice(-14)}${can(ORANGE)}${ice(12)}</div>`,
    caption: 'Ice? Sorted. 🧊 Add a bag of ice to your order and we bring it cold, with your drinks.' },
  { id: '06-local-tavern', theme: 'cream', kicker: 'Local', title: 'Your local tavern,<br><span class="mark">at your gate.</span>', sub: 'Partner taverns near you pack every order.',
    art: `<div class="row">${pin(BRAND_ORANGE)}${bottle(BRAND_ORANGE)}${can(LIME)}</div>`,
    caption: 'Your local tavern, at your gate. 📍 Partner taverns near you pack every Ekoyini order. Support local.' },
  { id: '07-match-day', theme: 'night', kicker: 'Match day', title: 'Watching the game?<br><span class="mark">Don’t miss a minute.</span>', sub: 'Order from your couch. We bring it to you.',
    art: `<div class="row">${tv}${can(LIME, L)}</div>`,
    caption: 'Watching the game? Don’t miss a minute. ⚽ Order from your couch and we bring the drinks to you.' },
  { id: '08-raining-stay-in', theme: 'lime', kicker: 'Rainy day', title: 'Raining?<br><span class="mark">Stay in.</span>', sub: 'We bring the drinks to your door.',
    art: `<div class="row">${cloud}${can(ORANGE)}</div>`,
    caption: 'Raining outside? Stay in. 🌧️ We bring the drinks to your door.' },
  { id: '09-pay-your-way', theme: 'orange', kicker: 'Pay your way', title: 'Card, Apple Pay,<br>Google Pay or<br><span class="mark">instant EFT.</span>', sub: 'Cash welcome at our tshisanyama spots. You see every fee before you pay.',
    art: `<div class="row">${cardIcon}</div>`,
    caption: 'Pay your way: card, Apple Pay, Google Pay or instant EFT. 💳 Cash is welcome at our tshisanyama spots. You see every fee before you pay.' },
  { id: '10-only-you-get-the-pin', theme: 'cream', kicker: 'Safe delivery', title: 'Only you<br><span class="mark">get the PIN.</span>', sub: 'Your 4-digit delivery PIN means only you receive your order.',
    art: digits('2580'),
    caption: 'Only you get the PIN. 🔐 Your 4-digit delivery PIN means only you can receive your order. Our driver also checks that you are 18+.' },
  { id: '11-sealed-for-you', theme: 'night', kicker: 'Safety Seal', title: 'Sealed<br><span class="mark">for you.</span>', sub: 'Add a tamper-proof Safety Seal on spirits. You’ll know nothing was opened.',
    art: `<div class="row sealrow">${bottle(BRAND_ORANGE, L)}${sealBadge}</div>`,
    caption: 'Sealed for you. ✅ Add a tamper-proof Safety Seal to your spirits and you’ll know nothing was opened on the way.' },
  { id: '12-month-end-braai', theme: 'orange', kicker: 'Month-end', title: 'Month-end braai?<br><span class="mark">We’ve got you.</span>', sub: 'Beer, ciders, spirits, mixers and ice, delivered.',
    art: `<div class="row">${bottle(LIME)}${can(LIME)}${bottle(CREAM)}${ice(10)}</div>`,
    caption: 'Month-end braai? We’ve got you. 🍻 Beer, ciders, spirits, mixers and ice, delivered to your gate.' },
  { id: '13-get-the-app', theme: 'lime', kicker: 'Free app', title: 'Get the app.<br><span class="mark">It’s free.</span>', sub: 'Light on data. Android and iPhone. ekoyini.co.za/app',
    art: phone,
    caption: 'Get the Ekoyini app. It’s free and light on data. 📲 Android and iPhone.' },
  { id: '14-thank-you', theme: 'cream', kicker: 'Thank you', title: 'Thank you for<br><span class="mark">ordering local.</span>', sub: 'For every order and every share, Nelson Mandela Bay. Enjoy responsibly.',
    art: `<div class="row">${heart}</div>`,
    caption: 'Thank you, Nelson Mandela Bay. 🧡 For every order and every share this week. Enjoy responsibly.' },
];

const THEMES = {
  orange: { bg: `radial-gradient(ellipse 80% 55% at 50% 50%, #ff9a4d 0%, ${ORANGE} 60%, #e84f00 100%)`, text: INK, mark: LIME, pill: INK, pillText: '#ffb27a', cta: INK, ctaText: '#fff' },
  lime: { bg: `radial-gradient(ellipse 80% 55% at 50% 50%, #e2fb7a 0%, ${LIME} 60%, #a9d81f 100%)`, text: INK, mark: ORANGE, pill: INK, pillText: LIME, cta: INK, ctaText: '#fff' },
  night: { bg: 'radial-gradient(ellipse 80% 55% at 50% 50%, #2a3a24 0%, #162113 60%, #0b1209 100%)', text: '#fff', mark: ORANGE, pill: ORANGE, pillText: '#fff', cta: ORANGE, ctaText: '#fff' },
  cream: { bg: `radial-gradient(ellipse 80% 55% at 50% 45%, #fffdf8 0%, ${CREAM} 60%, #f1e9d5 100%)`, text: INK, mark: LIME, pill: GREEN, pillText: '#fff', cta: GREEN, ctaText: '#fff' },
};

const SIZES = { story: { w: 1080, h: 1920, top: 170, bottom: 230, h1: 118, sub: 46, art: 470, gap: 60 }, feed: { w: 1080, h: 1350, top: 60, bottom: 70, h1: 96, sub: 40, art: 330, gap: 34 },
  // Instagram's default square crop (3 Dec 2026): nothing gets cut off.
  square: { w: 1080, h: 1080, top: 40, bottom: 44, h1: 78, sub: 32, art: 220, gap: 16 } };

function cardHtml(c, size) {
  const t = THEMES[c.theme]; const s = SIZES[size];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${s.w}px; height: ${s.h}px; overflow: hidden; }
body { font-family: 'Space Grotesk', sans-serif; color: ${t.text}; background: ${t.bg}; display: flex; flex-direction: column; align-items: center; text-align: center; padding: ${s.top}px 70px ${s.bottom}px; position: relative; }
.bub { position: absolute; border-radius: 50%; border: 5px solid rgba(255,255,255,.35); background: rgba(255,255,255,.08); }
.logo { background: #fff; border-radius: 50px; padding: ${size === 'square' ? '12px 30px' : '18px 40px'}; box-shadow: 0 ${size === 'square' ? 8 : 12}px 0 ${INK}; }
.logo svg { width: ${size === 'story' ? 300 : size === 'feed' ? 250 : 200}px; height: auto; display: block; }
.kicker { margin-top: ${size === 'story' ? 46 : 28}px; background: ${t.pill}; color: ${t.pillText}; font-weight: 700; font-size: ${size === 'story' ? 34 : 30}px; letter-spacing: .14em; text-transform: uppercase; padding: 12px 30px; border-radius: 999px; }
h1 { font-family: 'Fraunces', serif; font-weight: 700; font-size: ${s.h1}px; line-height: 1; letter-spacing: -.025em; margin-top: ${size === 'story' ? 34 : 22}px; }
.mark { position: relative; display: inline-block; z-index: 0; isolation: isolate; }
.mark::after { content: ''; position: absolute; left: -2%; right: -2%; bottom: 6px; height: 22px; background: ${t.mark}; border-radius: 14px; z-index: -1; transform: rotate(-1.2deg); }
.sub { font-size: ${s.sub}px; line-height: 1.32; font-weight: 500; margin-top: ${size === 'story' ? 30 : 20}px; max-width: 900px; opacity: .95; }
.art { flex: 1; width: 100%; display: flex; align-items: center; justify-content: center; margin: ${s.gap}px 0 ${s.gap / 2}px; }
.row { display: flex; align-items: flex-end; justify-content: center; gap: 26px; height: ${s.art}px; }
.row > * { flex: none; }
.d-person { height: ${s.art * 0.62}px; width: ${s.art * 0.29}px; }
.noq { position: relative; }
.d-no { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); height: ${s.art * 0.98}px; width: ${s.art * 0.98}px; filter: drop-shadow(0 6px 0 rgba(16,25,13,.35)); }
.d-car { width: ${s.art * 1.05}px; height: ${s.art * 0.48}px; }
.d-braai { width: ${s.art * 0.45}px; height: ${s.art * 0.56}px; }
.d-psign { width: ${s.art * 0.24}px; height: ${s.art * 0.4}px; }
.d-bottle { width: ${s.art * 0.3}px; height: ${s.art * 0.9}px; }
.d-can { width: ${s.art * 0.36}px; height: ${s.art * 0.66}px; }
.d-ice { width: ${s.art * 0.3}px; height: ${s.art * 0.3}px; }
.d-pin { width: ${s.art * 0.45}px; height: ${s.art * 0.45}px; align-self: center; }
.d-tv { width: ${s.art * 0.95}px; height: ${s.art * 0.72}px; }
.d-cloud { width: ${s.art * 0.8}px; height: ${s.art * 0.73}px; align-self: center; }
.d-cardicon { width: ${s.art * 1.1}px; height: ${s.art * 0.75}px; align-self: center; }
.d-heart { width: ${s.art * 0.75}px; height: ${s.art * 0.75}px; align-self: center; }
.d-seal { width: ${s.art * 0.42}px; height: ${s.art * 0.42}px; align-self: center; }
.d-digits { display: flex; gap: 22px; }
.d-digits span { width: ${s.art * 0.32}px; height: ${s.art * 0.4}px; border-radius: 26px; background: #fff; border: 5px solid ${GREEN}; display: grid; place-items: center; font-weight: 700; font-size: ${s.art * 0.24}px; color: ${INK}; }
.d-phone { height: ${s.art * 1.1}px; aspect-ratio: 9 / 16; border-radius: 44px; background: ${INK}; padding: 12px; box-shadow: 0 30px 50px -30px rgba(0,0,0,.6); overflow: hidden; }
.d-phone img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 34px; display: block; }
.cta { background: ${t.cta}; color: ${t.ctaText}; border-radius: 999px; padding: ${size === 'square' ? '12px 34px' : '18px 44px'}; font-weight: 700; font-size: ${size === 'story' ? 44 : size === 'feed' ? 38 : 32}px; box-shadow: 0 8px 0 rgba(0,0,0,.25); }
.legal { margin-top: 18px; font-size: ${size === 'story' ? 26 : 23}px; opacity: .85; }
</style></head><body>
${[[60, 260, 70], [940, 340, 90], [90, 1100, 50], [960, 1250, 60], [500, 60, 40]].map(([x, y, r]) => `<i class="bub" style="left:${x}px;top:${y * s.h / 1920}px;width:${r}px;height:${r}px"></i>`).join('')}
<div class="logo">${LOGO}</div>
<div class="kicker">${c.kicker}</div>
<h1>${c.title}</h1>
<p class="sub">${c.sub}</p>
<div class="art">${c.art}</div>
<div class="cta">Order at ekoyini.co.za</div>
<div class="legal">18+ only. Not for sale to persons under the age of 18. Drink responsibly.</div>
</body></html>`;
}

// ── 4-week plan (Mon 7 Dec 2026 to Sun 3 Jan 2027) ──────────────────────
// Weekly rhythm: Mon app/how-it-works, Tue trust, Wed video, Thu light, Fri big weekend push + video,
// Sat at the tshisanyama, Sun thank you / responsible (no hard sell).
const VID = { queue: 'VIDEO ekoyini-no-long-queues.mp4', parking: 'VIDEO ekoyini-keep-your-parking-spot.mp4', parked: 'VIDEO ekoyini-leave-the-car-parked.mp4' };
const HIW = (n) => `How it works ${n === 0 ? 'cover' : 'step ' + n} (ekoyini-how-it-works-${n === 0 ? '0-cover' : n + '-step'}.png)`;
const PLAN = [
  // week 1
  ['13-get-the-app', HIW(0)], ['10-only-you-get-the-pin'], [VID.queue, 'Long queue at the bottle store? Skip it. 🙌 Watch how Ekoyini works.'], ['05-ice-sorted'], ['01-no-long-queues', VID.parking], ['02-keep-your-parking-spot', 'PHOTO of your poster at the tshisanyama'], ['14-thank-you'],
  // week 2
  [HIW(1), 'Step 1: get the free Ekoyini app.'], ['09-pay-your-way'], [VID.parking, 'Good spot at the braai? Don’t lose it. 🚗'], ['06-local-tavern'], ['04-braai-is-on', VID.queue], ['02-keep-your-parking-spot', 'PHOTO at the tshisanyama'], ['03-leave-the-car-parked'],
  // week 3 (16 Dec public holiday on Wednesday)
  [HIW(2), 'Step 2: pick your drinks.'], ['11-sealed-for-you'], [VID.parked, 'Festive season: leave the car parked. Never drink and drive. 🅿️'], ['08-raining-stay-in'], ['12-month-end-braai', VID.parking], ['01-no-long-queues', 'PHOTO at the tshisanyama'], ['03-leave-the-car-parked'],
  // week 4 (25 Dec Friday, 26 Dec Saturday: public holidays)
  [HIW(3), 'Step 3: pay your way.'], ['10-only-you-get-the-pin'], [VID.queue, 'Christmas shopping queues? Not for your drinks. 🙌'], ['07-match-day'], ['14-thank-you', 'Merry Christmas from Ekoyini. 🎄 Enjoy responsibly.'], ['03-leave-the-car-parked', VID.parked], ['13-get-the-app'],
];
const START = new Date('2026-12-07T12:00:00Z');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOLIDAYS = { '2026-12-16': 'Day of Reconciliation', '2026-12-25': 'Christmas Day', '2026-12-26': 'Day of Goodwill', '2027-01-01': 'New Year’s Day' };
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

function planRows() {
  return PLAN.map((entry, i) => {
    const d = new Date(START.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const label = `${DAYS[i % 7]} ${d.getUTCDate()} ${d.toLocaleString('en-ZA', { month: 'short', timeZone: 'UTC' })}`;
    const [first, second] = entry;
    const card = CARDS.find((c) => c.id === first);
    const post = card ? `Card <b>${card.id}</b>` : esc(first);
    const extra = second && (second.startsWith('VIDEO') || second.startsWith('How it works') || second.startsWith('PHOTO')) ? esc(second) : '';
    const caption = card ? card.caption : (second && !extra ? second : 'See the caption for this video in the list below.');
    return `<tr${i % 7 === 6 ? ' class="wk"' : ''}><td class="day">${label}${HOLIDAYS[iso] ? `<br><small class="hol">${HOLIDAYS[iso]}</small>` : ''}</td><td>${post}${extra ? `<br><small>+ ${extra}</small>` : ''}</td><td>${esc(caption)}</td></tr>`;
  }).join('');
}

const PLAN_CSS = `
@font-face { font-family: 'Fraunces'; src: url('${url('marketing/fonts/Fraunces-latin.woff2')}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Space Grotesk'; src: url('${url('marketing/fonts/SpaceGrotesk-latin.woff2')}') format('woff2'); font-weight: 300 700; }
@page { size: A4; margin: 16mm 14mm 16mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Space Grotesk', sans-serif; color: ${INK}; font-size: 10.5pt; line-height: 1.45; }
h1 { font-family: 'Fraunces', serif; font-size: 26pt; line-height: 1.1; margin: 4mm 0 2mm; }
h2 { font-family: 'Fraunces', serif; font-size: 15pt; margin: 7mm 0 2mm; color: ${GREEN}; break-after: avoid; }
p { margin: 0 0 2.5mm; }
.logo svg { width: 46mm; height: auto; }
.band { background: ${ORANGE}; color: #fff; border-radius: 4mm; padding: 4mm 5mm; margin: 3mm 0; }
.band b { color: ${INK}; }
table { width: 100%; border-collapse: collapse; margin: 2mm 0 4mm; }
td, th { border-bottom: .3mm solid #e2d6bb; padding: 2mm 2.4mm; vertical-align: top; text-align: left; }
th { font-size: 8.5pt; text-transform: uppercase; letter-spacing: .06em; color: #5c5446; }
td.day { white-space: nowrap; font-weight: 700; width: 24mm; }
tr.wk td { border-bottom: .8mm solid ${INK}; }
small { color: #5c5446; font-size: 8.5pt; } .hol { color: ${ORANGE}; font-weight: 700; }
ul { margin: 0 0 3mm 5mm; } li { margin: .8mm 0; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
.box { border: .4mm solid #e2d6bb; border-radius: 3mm; padding: 3mm 4mm; break-inside: avoid; }
.do b { color: ${GREEN}; } .dont b { color: #c2410c; }
.lines li { font-weight: 600; }
.pb { break-before: page; }
`;

function planHtml() {
  const rhythm = [['Mon', 'Get the app / How it works', 'Teach: how ordering works'], ['Tue', 'Trust: PIN, Safety Seal, pay your way', 'Why Ekoyini is safe'], ['Wed', 'A video', 'Most views mid-week'], ['Thu', 'Light: ice, rain, local tavern', 'Keep it friendly'], ['Fri', 'Big push: queues or parking + a video', 'Post at 15:00 to 17:00, before the weekend starts'], ['Sat', 'At the tshisanyama: a photo of your poster there + parking card', 'Post at 11:00 and again at 16:00'], ['Sun', 'Thank you or "Leave the car parked"', 'No hard selling on Sundays']];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${PLAN_CSS}</style></head><body>
<div class="logo">${LOGO}</div>
<h1>Daily posts: 4-week plan</h1>
<p>Monday 7 December 2026 to Sunday 3 January 2027. One post a day on <b>WhatsApp Status</b> (you, the drivers, admins and tavern staff), and the same post on the <b>Facebook Page</b> and <b>Instagram</b>. Every picture and video is ready in the Ekoyini marketing folder.</p>
<div class="band"><b>Always add the link that matches where you post</b> (so the Reports tab shows what works):<br>WhatsApp Status: <b>ekoyini.co.za/go/wa</b> &nbsp;·&nbsp; Facebook: <b>ekoyini.co.za/go/fb</b> &nbsp;·&nbsp; Instagram: write <b>“Link in bio”</b> (the bio link is ekoyini.co.za/go/ig)</div>
<h2>The weekly rhythm</h2>
<table><tr><th>Day</th><th>What to post</th><th>Why / when</th></tr>${rhythm.map((r) => `<tr><td class="day">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>
<div class="two">
  <div class="box do"><b>Do</b><ul><li>Post at the same times every day.</li><li>Use the story size for Status and stories, the feed size for Facebook and Instagram posts.</li><li>Add the caption, the link and “18+ only”.</li><li>Reply to every comment and message the same day.</li><li>Take real photos of your posters at the tshisanyama and the taverns (no faces of people drinking).</li></ul></div>
  <div class="box dont"><b>Don’t</b><ul><li>Show anyone under 25, or anyone drinking or drunk.</li><li>Mention driving except “Never drink and drive”.</li><li>Promise delivery times or prices that change.</li><li>Post “buy more” or binge messages.</li><li>Sell on TikTok until TikTok approves the business account.</li></ul></div>
</div>
<div class="box" style="margin-top:4mm"><b>Sundays and public holidays</b> (16, 25 and 26 December, 1 January): check your taverns’ trading hours first. Orders outside trading hours wait until the tavern opens (Terms 8.2), so on those days post the thank-you or “Leave the car parked” card, not a sales push.</div>

<h2>The calendar, day by day</h2>
<table><tr><th>Day</th><th>Post</th><th>Caption to paste (then add the link)</th></tr>${planRows()}</table>

<h2>Video captions</h2>
<table><tr><th>Video</th><th>Caption</th></tr>
<tr><td>ekoyini-no-long-queues.mp4</td><td>Long queue at the bottle store? Skip it. 🙌 Order on your phone and we bring ice-cold drinks to you. 18+ only.</td></tr>
<tr><td>ekoyini-keep-your-parking-spot.mp4</td><td>Good parking spot at the braai? Don’t lose it. 🚗 Order from right where you are and we bring your drinks to you. 18+ only.</td></tr>
<tr><td>ekoyini-leave-the-car-parked.mp4</td><td>Friends coming over? Leave the car parked. 🅿️ We bring the drinks to your gate. Never drink and drive. 18+ only.</td></tr></table>

<h2>Catchy lines bank (for captions and your own photos)</h2>
<div class="two"><ul class="lines">
<li>No long queues. Keep your spot.</li><li>Stay at the braai. We’ll bring the drinks.</li><li>Your spot, your vibe. We deliver.</li><li>Skip the queue, not the fun.</li><li>The cold ones come to you.</li><li>From your local tavern to your gate.</li><li>Order in a minute. Track your driver live.</li></ul>
<ul class="lines"><li>Leave the car parked. We’ve got it.</li><li>Never drink and drive. Ekoyini delivers.</li><li>Ice-cold, at your gate.</li><li>Don’t lose your parking spot.</li><li>Only you get the PIN.</li><li>Sealed for you, safe to you.</li><li>Local taverns. Local drivers. Ekoyini.</li></ul></div>
<p><b>Hashtags</b> (Facebook and Instagram): #Ekoyini #Gqeberha #NelsonMandelaBay #PE #Zwide #Motherwell #KwaZakhele #NewBrighton #Tshisanyama #Braai #DrinksDelivery</p>
<p><small>Every card and video carries “18+ only” and “Drink responsibly”. Ekoyini Holdings (Pty) Ltd · Not for sale to persons under the age of 18.</small></p>
</body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const tmp = path.join(__dirname, '.tmp.html');
  for (const size of Object.keys(SIZES)) {
    const out = path.join(__dirname, size); fs.mkdirSync(out, { recursive: true });
    const pg = await browser.newPage({ viewport: { width: SIZES[size].w, height: SIZES[size].h }, deviceScaleFactor: 1 });
    for (const c of CARDS) {
      fs.writeFileSync(tmp, cardHtml(c, size));
      await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
      await pg.evaluate(() => document.fonts.ready);
      const bad = await pg.evaluate(() => { const l = document.querySelector('.legal').getBoundingClientRect(); return l.bottom > window.innerHeight - 10; });
      if (bad) console.warn(`  ! ${size}/${c.id}: does not fit`);
      await pg.screenshot({ path: path.join(out, `ekoyini-post-${c.id}.png`) });
    }
    await pg.close();
    console.log(`built ${CARDS.length} ${size} cards`);
  }
  const pg = await browser.newPage();
  fs.writeFileSync(tmp, planHtml());
  await pg.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  const plan = path.join(__dirname, 'ekoyini-daily-posts-plan.pdf');
  await pg.pdf({ path: plan, format: 'A4', printBackground: true, margin: { top: '16mm', right: '14mm', bottom: '16mm', left: '14mm' } });
  await browser.close();
  fs.rmSync(tmp, { force: true });
  console.log('built', plan);
})();

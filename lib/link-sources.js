// Tracking links (founder approved 30 Nov 2026): which poster, flyer or advert
// brings orders.
//   www.ekoyini.co.za/go/<code>  counts the visit (per link per day, nobody's
//   identity), drops a small first-party cookie naming the link for 30 days,
//   then sends the visitor on (posters and flyers to /app, adverts to the home
//   page). When that phone orders, the link is saved on the order
//   (Order.source). Admin Reports tab shows visits, orders and sales per link.
// Codes: the fixed channels below, plus "poster-<place>" for every tavern and
// cash spot (public/venues.json), e.g. /go/poster-kwasiba, plus POSTER_PLACES.
const CHANNELS = [
  { code: "fb", label: "Facebook ads", landing: "/index.html" },
  { code: "ig", label: "Instagram ads", landing: "/index.html" },
  { code: "tiktok", label: "TikTok", landing: "/index.html" },
  { code: "wa", label: "WhatsApp (status and groups)", landing: "/index.html" },
  { code: "flyer", label: "Flyers", landing: "/app" },
  { code: "poster", label: "Posters (other places)", landing: "/app" },
];
const POSTER_PREFIX = "poster-";
// Other places with an Ekoyini poster that are not a tavern in the database or a
// spot in venues.json (founder, 5 Dec 2026). Deliveries do not go through them:
// the link only counts who scanned there. Never rename one once its poster is
// printed (the name makes the code on the QR).
const POSTER_PLACES = [
  { name: "Maxobho Tavern", area: "Zwide (21 Makhanda St, next to Gqalane Tavern)" },
  { name: "Melisizwe Carwash", area: "Nelson Mandela Bay" },
];
const CODE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_CODE = 48;
const COOKIE = "eko_src";
const SEEN_COOKIE = "eko_seen";
const COOKIE_DAYS = 30;

function isCode(code) {
  return typeof code === "string" && code.length > 0 && code.length <= MAX_CODE && CODE_RE.test(code);
}

// "Oom Cola's Place (Gqalane Tavern)" -> "oom-colas-place-gqalane-tavern"
function slugify(name) {
  return String(name || "")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, MAX_CODE - POSTER_PREFIX.length).replace(/-+$/g, "");
}

// Poster links for every tavern (signed ones first), every listed cash spot,
// then any extra poster places.
function placeLinks(taverns = [], venues = [], extra = []) {
  const out = [];
  const seen = new Set();
  const add = (name, signed) => {
    const slug = slugify(name);
    if (!slug) return;
    const code = POSTER_PREFIX + slug;
    if (seen.has(code)) return;
    seen.add(code);
    out.push({ code, label: `Poster at ${name}`, landing: "/app", place: true, signed });
  };
  const isSigned = (t) => String(t.phone == null ? "" : t.phone).trim() !== "";
  for (const t of taverns.filter(isSigned)) add(t.name, true);
  for (const v of venues.filter((x) => x && x.listed !== false)) add(v.name, true);
  for (const t of taverns.filter((x) => !isSigned(x))) add(t.name, false);
  for (const p of extra) if (p && p.name) add(p.name, false);
  return out;
}

function allLinks(taverns, venues) {
  return CHANNELS.map((c) => ({ ...c, place: false, signed: true })).concat(placeLinks(taverns, venues, POSTER_PLACES));
}

function findLink(code, links) {
  if (!isCode(code)) return null;
  return (links || []).find((l) => l.code === code) || null;
}

function readCookie(header, name) {
  for (const part of String(header || "").split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) {
      try { return decodeURIComponent(part.slice(i + 1).trim()); } catch (_) { return null; }
    }
  }
  return null;
}

function cookieHeader(name, value, { maxAgeDays, secure }) {
  return `${name}=${encodeURIComponent(value)}; Max-Age=${Math.round(maxAgeDays * 86400)}; Path=/; SameSite=Lax; HttpOnly${secure ? "; Secure" : ""}`;
}

// The link that brought this phone, from its cookie (format-checked only:
// a made-up cookie can at most label the sender's own order).
function sourceFromRequest(req) {
  const code = readCookie(req && req.headers && req.headers.cookie, COOKIE);
  return isCode(code) ? code : null;
}

// Link previews (WhatsApp, Facebook) and crawlers are not people.
function isBot(userAgent) {
  return /bot|crawl|spider|preview|facebookexternalhit|facebot|whatsapp|telegram|slack|discord|skype|linkedin|embedly|curl|wget|python|headless/i.test(String(userAgent || ""));
}

// rows per link: visits, orders (not cancelled), delivered, sales (delivered totals).
function buildSourceReport({ links = [], visits = [], orders = [] }) {
  const byCode = new Map();
  const row = (code) => {
    if (!byCode.has(code)) {
      const link = links.find((l) => l.code === code);
      const label = code === "direct" ? "No link (typed the address, shared link, search)"
        : link ? link.label : code.startsWith(POSTER_PREFIX) ? `Poster (${code.slice(POSTER_PREFIX.length)})` : code;
      byCode.set(code, { code, label, visits: 0, orders: 0, delivered: 0, sales: 0 });
    }
    return byCode.get(code);
  };
  for (const v of visits) row(v.source).visits += Number(v.visits) || 0;
  for (const o of orders) {
    const r = row(isCode(o.source) ? o.source : "direct");
    if (o.status !== "CANCELLED") r.orders += 1;
    if (o.status === "DELIVERED") { r.delivered += 1; r.sales = Math.round((r.sales + (Number(o.total) || 0)) * 100) / 100; }
  }
  return [...byCode.values()]
    .map((r) => ({ ...r, conversion: r.visits > 0 ? Math.round((r.orders / r.visits) * 1000) / 10 : null }))
    .sort((a, b) => (a.code === "direct") - (b.code === "direct") || b.orders - a.orders || b.visits - a.visits || a.label.localeCompare(b.label));
}

module.exports = {
  CHANNELS, POSTER_PREFIX, POSTER_PLACES, COOKIE, SEEN_COOKIE, COOKIE_DAYS,
  isCode, slugify, placeLinks, allLinks, findLink, readCookie, cookieHeader, sourceFromRequest, isBot, buildSourceReport,
};

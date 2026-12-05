// Tracking links (founder approved 30 Nov 2026): /go/<code> -> visit count + cookie -> Order.source.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const express = require('express');
const L = require('../lib/link-sources.js');
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');

const taverns = [
  { name: 'KwaSiba', phone: '27721234567' },
  { name: "Oom Cola's Place (Gqalane Tavern)", phone: '' },
];
const venues = [{ name: 'Lifa and Mafa', listed: true }, { name: 'Hidden Spot', listed: false }];

test('codes and place links', () => {
  assert.equal(L.slugify("Oom Cola's Place (Gqalane Tavern)"), 'oom-colas-place-gqalane-tavern');
  assert.equal(L.slugify('KwaSiba'), 'kwasiba');
  const places = L.placeLinks(taverns, venues);
  assert.deepEqual(places.map((p) => [p.code, p.signed]), [['poster-kwasiba', true], ['poster-lifa-and-mafa', true], ['poster-oom-colas-place-gqalane-tavern', false]]);
  const all = L.allLinks(taverns, venues);
  assert.deepEqual(all.slice(0, 6).map((l) => l.code), ['fb', 'ig', 'tiktok', 'wa', 'flyer', 'poster']);
  assert.equal(L.findLink('poster-kwasiba', all).landing, '/app', 'posters land on the download page');
  assert.equal(L.findLink('fb', all).landing, '/index.html', 'adverts land on the shop home');
  for (const bad of ['', 'FB', 'fb;drop', '../x', 'a'.repeat(49), 'poster-unknown', null]) assert.equal(L.findLink(bad, all), null, String(bad));
});

test('extra poster places (not taverns or spots) have working links', () => {
  const all = L.allLinks(taverns, venues);
  for (const code of ['poster-maxobho-tavern', 'poster-melisizwe-carwash']) {
    const link = L.findLink(code, all);
    assert.ok(link, code);
    assert.equal(link.landing, '/app');
    assert.equal(link.signed, false, 'a poster place is not a partner');
  }
  // A tavern added later under the same name keeps one code, listed once.
  const twice = L.allLinks([...taverns, { name: 'Maxobho Tavern', phone: '27720000000' }], venues);
  assert.equal(twice.filter((l) => l.code === 'poster-maxobho-tavern').length, 1);
  assert.equal(twice.find((l) => l.code === 'poster-maxobho-tavern').signed, true);
  for (const p of L.POSTER_PLACES) assert.ok(L.isCode(L.POSTER_PREFIX + L.slugify(p.name)), p.name);
});

test('cookie: read, write, and the order source is format-checked', () => {
  assert.equal(L.readCookie('a=1; eko_src=flyer; b=2', 'eko_src'), 'flyer');
  assert.equal(L.readCookie('', 'eko_src'), null);
  const c = L.cookieHeader('eko_src', 'fb', { maxAgeDays: 30, secure: true });
  assert.match(c, /^eko_src=fb; Max-Age=2592000; Path=\/; SameSite=Lax; HttpOnly; Secure$/);
  assert.equal(L.sourceFromRequest({ headers: { cookie: 'eko_src=poster-kwasiba' } }), 'poster-kwasiba');
  assert.equal(L.sourceFromRequest({ headers: { cookie: 'eko_src=%3Cscript%3E' } }), null);
  assert.equal(L.sourceFromRequest({ headers: {} }), null);
  assert.equal(L.isBot('WhatsApp/2.23.20.0'), true);
  assert.equal(L.isBot('facebookexternalhit/1.1'), true);
  assert.equal(L.isBot('Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile Safari/537.36'), false);
});

test('report: visits, orders, delivered sales per link, direct last', () => {
  const links = L.allLinks(taverns, venues);
  const rows = L.buildSourceReport({
    links,
    visits: [{ source: 'flyer', visits: 40 }, { source: 'flyer', visits: 10 }, { source: 'fb', visits: 200 }],
    orders: [
      { source: 'flyer', status: 'DELIVERED', total: 500 }, { source: 'flyer', status: 'PENDING', total: 300 },
      { source: 'flyer', status: 'CANCELLED', total: 900 }, { source: null, status: 'DELIVERED', total: 1230.7 },
      { source: 'fb', status: 'DELIVERED', total: 650 },
    ],
  });
  const flyer = rows.find((r) => r.code === 'flyer');
  assert.deepEqual([flyer.visits, flyer.orders, flyer.delivered, flyer.sales, flyer.conversion], [50, 2, 1, 500, 4]);
  assert.equal(rows[rows.length - 1].code, 'direct');
  assert.equal(rows[rows.length - 1].sales, 1230.7);
});

function fakeDb() {
  const db = { visits: new Map(), orders: [{ source: 'flyer', status: 'DELIVERED', total: 480 }] };
  return {
    db,
    tavern: { findMany: async () => taverns },
    linkVisit: {
      upsert: async ({ where, create }) => { const k = `${where.source_day.source}|${where.source_day.day}`; db.visits.set(k, (db.visits.get(k) || 0) + 1); return create; },
      update: async () => ({}),
      findMany: async () => [...db.visits].map(([k, v]) => ({ source: k.split('|')[0], visits: v })),
    },
    order: { findMany: async () => db.orders },
  };
}

async function withServer(prisma, fn) {
  const app = express();
  const noLimit = (req, res, next) => next();
  require('../routes/links.js')(app, {
    prisma, trackLimiter: noLimit, appBaseUrl: () => 'https://www.ekoyini.co.za',
    requireAdmin: (req, res, next) => (req.headers['x-admin'] === 'yes' ? next() : res.status(401).json({ error: 'no' })),
  });
  const server = app.listen(0);
  try { await fn(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); }
}

test('/go/<code>: counts once per phone per day, sets the cookie, sends the visitor on', async () => {
  const prisma = fakeDb();
  await withServer(prisma, async (B) => {
    const phone = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile' };
    const r1 = await fetch(`${B}/go/poster-kwasiba`, { redirect: 'manual', headers: phone });
    assert.equal(r1.status, 302);
    assert.equal(r1.headers.get('location'), '/app');
    const set = r1.headers.getSetCookie();
    assert.ok(set.some((c) => c.startsWith('eko_src=poster-kwasiba;')));
    const seen = set.find((c) => c.startsWith('eko_seen='));
    assert.ok(seen);
    const again = await fetch(`${B}/go/poster-kwasiba`, { redirect: 'manual', headers: { ...phone, cookie: seen.split(';')[0] } });
    assert.equal(again.status, 302);
    const bot = await fetch(`${B}/go/poster-kwasiba`, { redirect: 'manual', headers: { 'user-agent': 'WhatsApp/2.24' } });
    assert.equal(bot.status, 302);
    assert.equal(bot.headers.getSetCookie().length, 0, 'link previews get no cookie');
    assert.equal([...prisma.db.visits.values()].reduce((a, b) => a + b, 0), 1, 'refresh and link preview are not counted');
    const unknown = await fetch(`${B}/go/nonsense`, { redirect: 'manual', headers: phone });
    assert.equal(unknown.headers.get('location'), '/index.html');
    assert.equal(prisma.db.visits.size, 1);
  });
});

test('QR codes for print, and the admin report', async () => {
  const prisma = fakeDb();
  await withServer(prisma, async (B) => {
    const png = await fetch(`${B}/go/flyer/qr.png?download=1`);
    assert.equal(png.status, 200);
    assert.equal(png.headers.get('content-type'), 'image/png');
    assert.match(png.headers.get('content-disposition'), /ekoyini-qr-flyer\.png/);
    const buf = Buffer.from(await png.arrayBuffer());
    assert.equal(buf.readUInt32BE(16), 1200, 'big enough for an A1 poster');
    const svg = await fetch(`${B}/go/flyer/qr.svg`);
    assert.match(await svg.text(), /^<svg/);
    assert.equal((await fetch(`${B}/go/nonsense/qr.png`)).status, 404);
    assert.equal((await fetch(`${B}/admin/links`)).status, 401);
    const rep = await (await fetch(`${B}/admin/links?days=30`, { headers: { 'x-admin': 'yes' } })).json();
    assert.ok(rep.links.some((l) => l.code === 'poster-kwasiba' && l.url === 'https://www.ekoyini.co.za/go/poster-kwasiba'));
    assert.equal(rep.report.find((r) => r.code === 'flyer').sales, 480);
  });
});

test('every order path saves the link; database change is additive only', () => {
  const server = read('server.js');
  assert.match(server, /source: isLinkCode\(source\) \? source : null/);
  assert.equal((server.match(/source: sourceFromRequest\(req\)/g) || []).length, 2, 'cash/EFT order and card checkout');
  assert.match(server, /source: payload\.source,/, 'card order made from the Yoco payment');
  assert.match(server, /"Came from \(link\)"/);
  const sql = read('prisma', 'migrations', '20261130120000_add_link_tracking', 'migration.sql');
  assert.doesNotMatch(sql, /\bDROP\b|\bDELETE\b|\bTRUNCATE\b|ALTER COLUMN/i);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS "source" TEXT/);
  const schema = read('prisma', 'schema.prisma');
  assert.match(schema, /model LinkVisit \{[\s\S]*@@unique\(\[source, day\]\)/);
  assert.match(read('routes', 'index.js'), /links\.js/);
});

test('privacy policy explains the campaign-link cookie', () => {
  const p = read('public', 'privacy.html');
  assert.match(p, /9\.5<\/b> <b>Campaign links/);
  assert.match(p, /30 days/);
  assert.match(p, /Version 2\.1/);
});

test('Reports tab shows the links with QR downloads', () => {
  const r = read('admin', 'reports.js');
  assert.match(r, /\/admin\/links\?days=/);
  assert.match(r, /qr\.png\?download=1/);
  assert.match(r, /qr\.svg\?download=1/);
  assert.match(r, /Where customers come from/);
});

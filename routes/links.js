// Tracking links (founder approved 30 Nov 2026). See lib/link-sources.js.
//   GET /go/:code            count the visit, remember the link (cookie), send the visitor on
//   GET /go/:code/qr.png     QR code for a poster or flyer (?download=1 to save it)
//   GET /go/:code/qr.svg     the same QR as a vector, sharp at A1 size
//   GET /admin/links?days=30 every link with its visits, orders and sales (Reports tab)
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");
const L = require("../lib/link-sources.js");
const { saDay } = require("../lib/payouts.js");

const CACHE_MS = 5 * 60 * 1000;

function readVenues() {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "public", "venues.json"), "utf8"));
    return Array.isArray(raw.venues) ? raw.venues : [];
  } catch (_) {
    return [];
  }
}

module.exports = function mountLinks(app, { prisma, requireAdmin, trackLimiter, appBaseUrl }) {
  let cache = { at: 0, links: null };
  async function currentLinks(fresh) {
    if (!fresh && cache.links && Date.now() - cache.at < CACHE_MS) return cache.links;
    const taverns = await prisma.tavern.findMany({ select: { name: true, phone: true }, orderBy: { name: "asc" } });
    cache = { at: Date.now(), links: L.allLinks(taverns, readVenues()) };
    return cache.links;
  }

  async function countVisit(source, day) {
    try {
      await prisma.linkVisit.upsert({
        where: { source_day: { source, day } },
        create: { source, day, visits: 1 },
        update: { visits: { increment: 1 } },
      });
    } catch (err) {
      // Two first visits at the same moment: the row exists now, so add to it.
      try { await prisma.linkVisit.update({ where: { source_day: { source, day } }, data: { visits: { increment: 1 } } }); } catch (_) {
        console.error("[links] could not count a visit:", err.message);
      }
    }
  }

  app.get("/go/:code", trackLimiter, async (req, res) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex");
    let link = null;
    try {
      link = L.findLink(String(req.params.code || "").toLowerCase(), await currentLinks());
    } catch (err) {
      console.error("[links] lookup failed:", err.message);
    }
    if (!link) return res.redirect(302, "/index.html");
    if (!L.isBot(req.headers["user-agent"])) {
      const day = saDay(new Date());
      const secure = !!req.secure;
      const cookies = [L.cookieHeader(L.COOKIE, link.code, { maxAgeDays: L.COOKIE_DAYS, secure })];
      // One visit per phone per link per day, so refreshing does not inflate the count.
      if (L.readCookie(req.headers.cookie, L.SEEN_COOKIE) !== `${link.code}.${day}`) {
        await countVisit(link.code, day);
        cookies.push(L.cookieHeader(L.SEEN_COOKIE, `${link.code}.${day}`, { maxAgeDays: 1, secure }));
      }
      res.set("Set-Cookie", cookies);
    }
    res.redirect(302, link.landing);
  });

  async function qr(req, res, type) {
    try {
      const link = L.findLink(String(req.params.code || "").toLowerCase(), await currentLinks());
      if (!link) return res.status(404).send("Unknown link");
      const url = `${appBaseUrl(req)}/go/${link.code}`;
      res.set("Cache-Control", "public, max-age=3600");
      if (req.query.download) res.set("Content-Disposition", `attachment; filename="ekoyini-qr-${link.code}.${type}"`);
      if (type === "svg") {
        res.type("image/svg+xml").send(await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#17140e", light: "#ffffff" } }));
      } else {
        res.type("png").send(await QRCode.toBuffer(url, { type: "png", width: 1200, margin: 2, errorCorrectionLevel: "M", color: { dark: "#17140e", light: "#ffffff" } }));
      }
    } catch (err) {
      console.error("[links] QR failed:", err.message);
      res.status(500).send("Could not make the QR code");
    }
  }
  app.get("/go/:code/qr.png", trackLimiter, (req, res) => qr(req, res, "png"));
  app.get("/go/:code/qr.svg", trackLimiter, (req, res) => qr(req, res, "svg"));

  app.get("/admin/links", requireAdmin, async (req, res) => {
    try {
      const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
      const since = new Date(Date.now() - days * 86400000);
      const [links, visits, orders] = await Promise.all([
        currentLinks(true),
        prisma.linkVisit.findMany({ where: { day: { gte: saDay(since) } }, select: { source: true, visits: true } }),
        prisma.order.findMany({ where: { createdAt: { gte: since } }, select: { source: true, status: true, total: true } }),
      ]);
      const base = appBaseUrl(req);
      res.json({
        days,
        links: links.map((l) => ({ code: l.code, label: l.label, place: l.place, signed: l.signed, url: `${base}/go/${l.code}`, landing: l.landing })),
        report: L.buildSourceReport({ links, visits, orders }),
      });
    } catch (err) {
      console.error("[links] report failed:", err);
      res.status(500).json({ error: "Could not load the link report" });
    }
  });
};

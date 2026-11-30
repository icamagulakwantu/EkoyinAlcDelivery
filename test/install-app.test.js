// "Download the app" (founder, 30 Nov 2026): Ekoyini installs from the website
// like an app. These checks keep it installable: real icon sizes, a maskable
// icon for Android, a solid iPhone icon, screenshots, and the /app page.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const pub = (f) => path.join(__dirname, "..", "public", f.replace(/^\//, ""));
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

function pngInfo(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString("ascii", 1, 4), "PNG", `${file} is a PNG`);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), colorType: b[25] };
}
function jpgSize(file) {
  const b = fs.readFileSync(file);
  let i = 2;
  while (i < b.length) {
    const marker = b[i + 1];
    const len = b.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error("no JPEG size in " + file);
}

test("the app manifest has real 192 and 512 icons, a maskable icon and screenshots", () => {
  const m = JSON.parse(read("public/manifest.json"));
  assert.equal(m.display, "standalone");
  assert.ok(m.start_url && m.id && m.name && m.short_name);
  const sizes = new Set();
  for (const icon of m.icons) {
    const [w, h] = icon.sizes.split("x").map(Number);
    const real = pngInfo(pub(icon.src));
    assert.deepEqual([real.w, real.h], [w, h], `${icon.src} really is ${icon.sizes}`);
    sizes.add(`${icon.sizes}:${icon.purpose || "any"}`);
  }
  for (const need of ["192x192:any", "512x512:any", "512x512:maskable"]) assert.ok(sizes.has(need), need);
  assert.ok(m.screenshots.length >= 2);
  for (const s of m.screenshots) {
    const [w, h] = s.sizes.split("x").map(Number);
    assert.deepEqual(Object.values(jpgSize(pub(s.src))), [h, w], `${s.src} is ${s.sizes}`);
  }
  for (const sc of m.shortcuts) assert.ok(fs.existsSync(pub(sc.url.split("?")[0])), sc.url);
});

test("the iPhone icon has a solid background (no see-through on black)", () => {
  const info = pngInfo(pub("images/brand/apple-touch-icon.png"));
  assert.deepEqual([info.w, info.h], [180, 180]);
  assert.ok(info.colorType !== 4 && info.colorType !== 6, "no alpha channel");
  for (const f of fs.readdirSync(pub("")).filter((x) => x.endsWith(".html"))) {
    const s = fs.readFileSync(pub(f), "utf8");
    if (s.includes('rel="apple-touch-icon"')) assert.ok(s.includes("/images/brand/apple-touch-icon.png"), f);
  }
});

test("www.ekoyini.co.za/app is a download page that installs the app", () => {
  assert.match(read("server.js"), /app\.get\(\["\/app", "\/download"\]/);
  const page = read("public/app.html");
  assert.ok(page.includes('<script src="/install-app.js"></script>') && page.includes("serviceWorker.register"));
  assert.ok(page.includes('rel="manifest"') && page.includes('og:image') && page.includes("18+"));
  assert.ok(read("public/sitemap.xml").includes("https://www.ekoyini.co.za/app<"));
  const home = read("public/index.html");
  assert.ok(home.indexOf('src="install-app.js"') < home.indexOf('src="script.js"'), "home loads the install helper first");
  assert.ok(home.includes('href="/app"'), "footer links to the app page");
  const js = read("public/install-app.js");
  for (const k of ["beforeinstallprompt", "Add to Home Screen", "Open in Chrome", "Open in Safari"]) assert.ok(js.includes(k), k);
});

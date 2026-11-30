// Ekoyini service worker — makes the site installable and keeps the
// app shell loading on flaky township data. Deliberately NEVER caches
// API, order, admin or webhook requests: prices, stock and order status
// must always be live.
const CACHE = 'ekoyini-shell-v58';
const SHELL = ['/driver.html', '/tavern.html', '/index.html', '/shop.html', '/cart.html', '/track.html', '/profile.html', '/style.css', '/premium.css', '/home.css', '/home-app.css', '/app.css', '/script.js', '/auth.js', '/pricing.js', '/contact-links.js', '/receipt.js', '/order-updates.js', '/eft-box.js', '/shelf-order.js', '/install-app.js', '/push-channel.js', '/app.html', '/vendor/supabase-js-2.119.0.js', '/images/brand/ekoyini-icon.png'];

// The site-wide worker (scope /) pre-downloads the shell. The portal alert
// channels (/admin/, /driver, /tavern: public/push-channel.js) are the same
// worker with a narrower scope; they skip the bulk download to save data.
const IS_SITE_WORKER = self.registration.scope === self.location.origin + '/';

self.addEventListener('install', (e) => {
  e.waitUntil((IS_SITE_WORKER ? caches.open(CACHE).then((c) => c.addAll(SHELL)) : Promise.resolve()).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isLiveRequest(url) {
  return url.origin !== self.location.origin ||
    /^\/(api|order|orders|admin|webhooks|pay)(\/|$)/.test(url.pathname);
}

// Network first, cache as fallback — customers always get the newest
// version when online, and the last good copy when offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || isLiveRequest(url)) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match('/index.html')))
  );
});

// Order alerts from the server (web push, lib/push.js). They arrive even
// when the dashboard is closed or the phone is in another app. Every push
// must show a notification (iPhone cancels alerts that stay silent).
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) { data = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(data.title || 'Ekoyini', {
    body: data.body || '',
    tag: data.tag || 'ekoyini',
    renotify: true,
    requireInteraction: !!data.urgent,
    silent: false,
    vibrate: data.urgent ? [500, 150, 500, 150, 500, 150, 500, 150, 800] : [200, 100, 200, 100, 200],
    icon: '/images/brand/favicon-192.png',
    badge: '/images/brand/favicon-192.png',
    data: { url: data.url || '/admin/admin.html' },
  }));
});

// Tapping an order alert (admin dashboard) opens or focuses it.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/admin/admin.html';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const want = new URL(target, self.location.origin);
      // Same page, and for a tracking link the same order code.
      const open = list.find((c) => { const u = new URL(c.url); return u.pathname === want.pathname && (!want.search || u.search === want.search); });
      return open ? open.focus() : self.clients.openWindow(target);
    })
  );
});

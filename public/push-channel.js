// ═══════════════════════════════════════════════
// EKOYINI: one alert channel per portal (founder, 30 Nov 2026)
// Phone alerts (web push) belong to a service worker registration. Until now
// every portal used the site-wide one, so a phone that is both an admin
// dashboard and a driver app (the founder's) could only ring for one of them:
// whichever was switched on last took the channel over. Each portal now has
// its own registration (same /sw.js, its own scope), so one phone can get
// admin order alerts, driver job alerts and tavern alerts side by side.
//   EkoyiniPushChannel.register('admin' | 'driver' | 'tavern')  -> active registration
//   EkoyiniPushChannel.current(portal)                          -> registration or undefined
//   EkoyiniPushChannel.retireShared(unsubscribe)                 stop the old shared channel ringing for this role
// Customers (order updates on the track page) keep the site-wide channel.
// ═══════════════════════════════════════════════
(function () {
  const SCOPES = { admin: '/admin/', driver: '/driver', tavern: '/tavern' };

  // pushManager.subscribe needs an ACTIVE worker on this exact registration.
  function whenActive(reg) {
    if (reg.active) return Promise.resolve(reg);
    const w = reg.installing || reg.waiting;
    if (!w) return Promise.resolve(reg);
    return new Promise((resolve) => {
      const done = () => resolve(reg);
      w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') done(); });
      setTimeout(done, 15000); // never hang the switch; subscribe reports the error instead
    });
  }

  async function register(portal) {
    const scope = SCOPES[portal];
    if (!scope) throw new Error('unknown portal');
    return whenActive(await navigator.serviceWorker.register('/sw.js', { scope }));
  }

  function current(portal) {
    return navigator.serviceWorker.getRegistration(SCOPES[portal]);
  }

  // Phones that switched alerts on before 30 Nov 2026 did it on the shared
  // channel. Once this portal's own channel is saved, ask the server to drop
  // the shared one for THIS role only (the server deletes it only when it
  // belongs to the signed-in admin, driver or tavern), so nothing rings twice.
  async function retireShared(unsubscribe) {
    try {
      const root = await navigator.serviceWorker.getRegistration('/');
      if (!root || root.scope !== location.origin + '/') return;
      const old = await root.pushManager.getSubscription();
      if (old) await unsubscribe(old.endpoint);
    } catch (_) { /* best effort */ }
  }

  window.EkoyiniPushChannel = { SCOPES, register, current, retireShared, whenActive };
})();

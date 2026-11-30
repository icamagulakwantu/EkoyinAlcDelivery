// One alert channel per portal (founder, 30 Nov 2026): the same phone can be an
// admin dashboard and a driver app without one switching the other's alerts off.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');

function loadHelper() {
  const calls = [];
  const regs = { '/': { scope: 'https://www.ekoyini.co.za/', pushManager: { getSubscription: async () => ({ endpoint: 'https://push.example/old' }) } } };
  const window = {};
  const navigator = {
    serviceWorker: {
      register: async (url, opts) => { calls.push([url, opts && opts.scope]); return { active: {}, scope: opts.scope }; },
      getRegistration: async (s) => regs[s],
    },
  };
  new Function('window', 'navigator', 'location', 'setTimeout', read('public', 'push-channel.js'))(window, navigator, { origin: 'https://www.ekoyini.co.za' }, setTimeout);
  return { P: window.EkoyiniPushChannel, calls };
}

test('each portal registers its own scope, so the channels never collide', async () => {
  const { P, calls } = loadHelper();
  assert.deepEqual(P.SCOPES, { admin: '/admin/', driver: '/driver', tavern: '/tavern' });
  await P.register('admin'); await P.register('driver'); await P.register('tavern');
  assert.deepEqual(calls, [['/sw.js', '/admin/'], ['/sw.js', '/driver'], ['/sw.js', '/tavern']]);
  await assert.rejects(P.register('customer'));
});

test('the old shared channel is retired for this role only, through the server', async () => {
  const { P } = loadHelper();
  const asked = [];
  await P.retireShared(async (endpoint) => { asked.push(endpoint); });
  assert.deepEqual(asked, ['https://push.example/old']);
});

test('admin, driver and tavern pages use their own channel; customers keep the site-wide one', () => {
  const admin = read('admin', 'order-alerts.js');
  assert.match(admin, /EkoyiniPushChannel\.register\('admin'\)/);
  assert.match(admin, /EkoyiniPushChannel\.current\('admin'\)/);
  assert.match(admin, /retireShared/);
  assert.doesNotMatch(admin, /serviceWorker\.register\('\/sw\.js'\)/);
  const adminHtml = read('admin', 'admin.html');
  assert.ok(adminHtml.indexOf('/push-channel.js') > 0 && adminHtml.indexOf('/push-channel.js') < adminHtml.indexOf('order-alerts.js'));
  assert.match(adminHtml, /register\('\/sw\.js', \{ scope: '\/admin\/' \}\)/);
  for (const [page, portal] of [['driver.html', 'driver'], ['tavern.html', 'tavern']]) {
    const html = read('public', page);
    assert.ok(html.indexOf('/push-channel.js') > 0, `${page} loads the helper`);
    assert.match(html, new RegExp(`EkoyiniPushChannel\\.register\\('${portal}'\\)`));
    assert.match(html, new RegExp(`EkoyiniPushChannel\\.current\\('${portal}'\\)`));
    assert.match(html, /retireShared/);
    assert.doesNotMatch(html, /serviceWorker\.register\('\/sw\.js'\)/, `${page} must not take the site-wide channel`);
  }
  assert.match(read('public', 'order-updates.js'), /serviceWorker\.register\('\/sw\.js'\)/, 'customer order updates stay site-wide');
});

test('portal workers skip the bulk shell download', () => {
  const sw = read('public', 'sw.js');
  assert.match(sw, /IS_SITE_WORKER = self\.registration\.scope === self\.location\.origin \+ '\/'/);
  assert.match(sw, /IS_SITE_WORKER \? caches\.open\(CACHE\)\.then\(\(c\) => c\.addAll\(SHELL\)\)/);
  assert.match(sw, /'\/push-channel\.js'/);
});

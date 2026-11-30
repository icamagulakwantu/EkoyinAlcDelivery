// Only signed partner taverns take jobs and set the delivery distance (founder, 30 Nov 2026).
// A tavern is signed once it has a WhatsApp number (Taverns tab) and a location.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../lib/live-taverns.js');
const D = require('../lib/driver-app.js');
const { createQuoter } = require('../lib/delivery-quote.js');

const near = { id: 'near', name: 'Not signed', area: 'Zwide', latitude: -33.8670, longitude: 25.5660, phone: '' };
const far = { id: 'far', name: 'KwaSiba', area: 'Govan Mbeki', latitude: -33.9000, longitude: 25.6000, phone: '27721234567' };
const order = { id: 'o1', status: 'PENDING', deliveryLat: -33.8671, deliveryLng: 25.5661, items: [{ skuId: 's1', quantity: 1 }], createdAt: new Date() };

test('a tavern takes orders only with a WhatsApp number and a location', () => {
  assert.equal(L.isLiveTavern(far), true);
  assert.equal(L.isLiveTavern(near), false, 'no number');
  assert.equal(L.isLiveTavern({ ...far, phone: '   ' }), false, 'blank number');
  assert.equal(L.isLiveTavern({ ...far, latitude: null }), false, 'no location');
  assert.deepEqual(L.liveTaverns([near, far]).map((t) => t.id), ['far']);
});

test('the job board skips a nearer tavern that has not signed', () => {
  assert.equal(D.nearestTavern(order, [near, far]).id, 'far');
  assert.equal(D.boardView(order, [near, far]).tavern.name, 'KwaSiba');
  assert.equal(D.nearestTavern(order, [near]), null, 'nobody signed nearby: dispatch decides');
  assert.equal(D.nearestTavern({ ...order, tavernId: 'near' }, [near, far]).id, 'near', 'an order dispatch assigned by hand stays put');
});

test('the database query only returns signed taverns, and never their phone number', () => {
  assert.deepEqual(L.LIVE_TAVERN_WHERE, { latitude: { not: null }, longitude: { not: null }, NOT: { phone: '' } });
  assert.equal('phone' in L.ROUTING_SELECT, false);
  let seen = null;
  const prisma = { tavern: { findMany: async (q) => { seen = q; return []; } } };
  return L.findRoutingTaverns(prisma).then(() => {
    assert.deepEqual(seen.where, L.LIVE_TAVERN_WHERE);
    assert.deepEqual(seen.select, L.ROUTING_SELECT);
  });
});

test('the delivery fee is measured from the nearest SIGNED tavern', async () => {
  let where = null;
  const prisma = {
    deliverySettings: { findUnique: async () => ({ surgesEnabled: false }) },
    tavern: { findMany: async (q) => { where = q.where; return [far]; } },
  };
  const quote = createQuoter(prisma);
  const r = await quote({ subtotal: 500, deliveryLat: order.deliveryLat, deliveryLng: order.deliveryLng, priorityFee: 0, now: new Date('2026-11-30T10:00:00Z'), weightKg: 5, paymentMethod: 'card' });
  assert.deepEqual(where, L.LIVE_TAVERN_WHERE);
  assert.equal(r.tavern.id, 'far');
  assert.ok(r.quote.distanceKm > 3, 'distance comes from KwaSiba, not the unsigned tavern next door');
});

test('every routing query in the app uses the signed-taverns rule', () => {
  const root = path.join(__dirname, '..');
  const files = ['routes/drivers.js', 'routes/tavern-portal.js', 'lib/driver-push.js', 'lib/tavern-push.js', 'lib/delivery-quote.js'];
  for (const f of files) {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    assert.doesNotMatch(src, /tavern\.findMany\(\{\s*select:\s*\{\s*id: true, name: true, area: true, latitude/, `${f} still routes to every tavern`);
    assert.match(src, /findRoutingTaverns\(prisma\)|LIVE_TAVERN_WHERE/, `${f} must use lib/live-taverns.js`);
  }
});

test('admin Taverns tab says which taverns take orders', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'admin', 'taverns.js'), 'utf8');
  assert.match(src, /taking orders/);
  const assign = fs.readFileSync(path.join(__dirname, '..', 'admin', 'admin-api.js'), 'utf8');
  assert.match(assign, /Partner taverns \(signed\)/);
  assert.match(assign, /Not signed yet/);
});

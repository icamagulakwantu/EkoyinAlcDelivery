// Which taverns take orders (founder, 30 Nov 2026).
// Only partner taverns that have SIGNED with Ekoyini get jobs and set the
// delivery distance. A tavern counts as signed once it has a WhatsApp number
// in the admin Taverns tab (that is where its orders and the collection PIN
// go) and a location. The 16 taverns on the map that have not signed stay in
// the database (admin can still pick them by hand), but the job board, the
// tavern portal and the delivery fee ignore them until a number is added.
const LIVE_TAVERN_WHERE = { latitude: { not: null }, longitude: { not: null }, NOT: { phone: "" } };

// What routing needs. The phone is NOT selected: board and portal views must never carry it.
const ROUTING_SELECT = { id: true, name: true, area: true, latitude: true, longitude: true };

function isLiveTavern(t) {
  return !!t && t.latitude != null && t.longitude != null && String(t.phone == null ? "" : t.phone).trim() !== "";
}

// For callers that already hold full tavern rows.
function liveTaverns(taverns) {
  return (taverns || []).filter(isLiveTavern);
}

// The taverns that may take an order, from the database.
function findRoutingTaverns(prisma) {
  return prisma.tavern.findMany({ where: LIVE_TAVERN_WHERE, select: ROUTING_SELECT });
}

module.exports = { LIVE_TAVERN_WHERE, ROUTING_SELECT, isLiveTavern, liveTaverns, findRoutingTaverns };

// ============================================
// EKOYINI ADMIN DISPATCH DASHBOARD — real API version
// ============================================
//
// The old admin.js (kept for reference) stored orders in localStorage.
// This version calls the real backend (server.js) with the logged-in
// admin's Supabase session token, so the dashboard reflects real DB state,
// works across devices/browsers, and ties every admin action to a real
// person instead of a shared PIN.
// ============================================

// Every customer- or database-supplied value that goes into innerHTML
// passes through this. Without it, a customer could type HTML/script into
// their name or address at checkout and have it run inside an admin's
// logged-in dashboard session.
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const esc = escapeHtml;

function formatRand(amount) {
    return `R${Number(amount || 0).toFixed(2)}`;
}

// Google Maps link for the customer's optional delivery pin (null if none).
function deliveryMapsUrl(order) {
    if (order.deliveryLat == null || order.deliveryLng == null) return null;
    return `https://www.google.com/maps?q=${Number(order.deliveryLat)},${Number(order.deliveryLng)}`;
}

// ============================================
// ADMIN LOGIN — real Supabase Auth (per-person, server-verified)
// ============================================
// Login itself uses the same Supabase project as customer accounts
// (ekoyiniAuth from /auth.js). What makes an account an *admin* account is
// the server: server.js checks the logged-in user's email against the
// ADMIN_EMAILS allowlist on every /orders, /admin/* etc. request — a
// non-admin account can log in here but every API call will 401.

document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('adminLoginError');
    errEl.style.display = 'none';
    const btn = document.getElementById('adminLoginBtn');
    btn.disabled = true;
    btn.textContent = 'Logging in…';
    try {
        await signIn(document.getElementById('adminEmail').value.trim(), document.getElementById('adminPassword').value);
        await tryEnterDashboard();
    } catch (err) {
        errEl.textContent = err.message || 'Login failed. Check your email and password.';
        errEl.style.display = 'block';
    } finally {
        btn.disabled = false;
        btn.textContent = 'Log In';
    }
});

// After a successful Supabase login, confirm the account is actually on
// the ADMIN_EMAILS allowlist by hitting a real admin route — a customer
// account can authenticate with Supabase but isn't an admin.
let currentAdminRole = null;

// Auto-refresh every 30s, but only one timer ever (logging out and back in
// used to stack a second, third... timer), and skip refreshes while the tab
// is in the background so an idle dashboard doesn't keep hammering /orders.
const REFRESH_INTERVAL_MS = 30000;
// With order alerts on, check every 15s and keep checking while the tab is
// in the background, so a new order rings even when dispatch is in WhatsApp.
const ALERT_REFRESH_INTERVAL_MS = 15000;
let refreshTimer = null;

function startAutoRefresh() {
    const alerting = window.EkoyiniOrderAlerts && window.EkoyiniOrderAlerts.alertsOn();
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(() => {
        const on = window.EkoyiniOrderAlerts && window.EkoyiniOrderAlerts.alertsOn();
        if (on || !document.hidden) loadOrders();
    }, alerting ? ALERT_REFRESH_INTERVAL_MS : REFRESH_INTERVAL_MS);
}
window.startAutoRefresh = startAutoRefresh;

function stopAutoRefresh() {
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = null;
}

// Coming back to the tab refreshes immediately instead of waiting up to 30s.
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && refreshTimer) loadOrders();
});

async function tryEnterDashboard() {
    const errEl = document.getElementById('adminLoginError');
    const res = await adminFetch('/orders');
    if (res.status === 401) {
        errEl.textContent = 'Logged in, but this account is not on the admin list. Ask an existing admin to add your email to ADMIN_EMAILS.';
        errEl.style.display = 'block';
        await signOut();
        return;
    }
    grantAccess();

    try {
        const meRes = await adminFetch('/admin/me');
        const me = await meRes.json();
        currentAdminRole = me.role;
        if (currentAdminRole === 'SUPER_ADMIN') {
            document.getElementById('sectionTabAdmins').style.display = 'block';
            document.getElementById('sectionTabActivity').style.display = 'block';
            const staffTab = document.getElementById('sectionTabStaff');
            if (staffTab) staffTab.style.display = 'block';
        }
    } catch (err) {
        console.error('Failed to load admin role:', err);
    }

    loadOrders();
    startAutoRefresh();
}

function grantAccess() {
    const overlay = document.getElementById('authOverlay');
    if (overlay) overlay.style.display = 'none';
    document.body.classList.remove('admin-locked');
    document.body.classList.add('admin-unlocked');
}

async function logout() {
    stopAutoRefresh();
    await signOut();
    const overlay = document.getElementById('authOverlay');
    if (overlay) overlay.style.display = 'flex';
    document.body.classList.add('admin-locked');
    document.body.classList.remove('admin-unlocked');
    document.getElementById('adminEmail').value = '';
    document.getElementById('adminPassword').value = '';
}

// ============================================
// CHECK AUTH ON PAGE LOAD — resume an existing Supabase session
// ============================================
document.body.classList.add('admin-locked');
(async function() {
    const session = await getSession();
    if (session) await tryEnterDashboard();
})();

async function adminFetch(url, options = {}) {
    return authedFetch(url, { ...options, headers: { ...(options.headers || {}), 'Content-Type': 'application/json' } });
}

// ============================================
// LOAD & DISPLAY ORDERS (real backend)
// ============================================
// The list is shown 25 orders at a time with a "Show more" button. Building
// hundreds of order cards on every 30s refresh is what made the dashboard
// sluggish as orders grew. The header counts still use every order, so
// they stay accurate.
const ORDERS_PAGE_SIZE = 25;
let visibleOrderCount = ORDERS_PAGE_SIZE;
let allOrders = [];
let currentFilter = 'all';
let currentAssignOrderCode = null;

async function loadOrders() {
    const container = document.getElementById('ordersList');
    try {
        const res = await adminFetch('/orders');
        if (!res.ok) throw new Error('Failed to load orders');
        allOrders = await res.json();
    } catch (err) {
        console.error(err);
        if (container) container.innerHTML = '<div class="no-orders">Failed to load orders</div>';
        return;
    }

    updateStats(allOrders);
    renderOrders();
    if (window.EkoyiniOrderAlerts) window.EkoyiniOrderAlerts.onOrders(allOrders);
}

function renderOrders() {
    const container = document.getElementById('ordersList');
    if (!container) return;

    const filteredOrders = currentFilter === 'all'
        ? allOrders
        : allOrders.filter(o => o.status === currentFilter);

    if (filteredOrders.length === 0) {
        container.innerHTML = '<div class="no-orders">No orders found</div>';
        return;
    }

    const visible = filteredOrders.slice(0, visibleOrderCount);
    const remaining = filteredOrders.length - visible.length;

    container.innerHTML = visible.map(renderOrderCard).join('') + (remaining > 0 ? `
        <div class="load-more-row" style="grid-column:1/-1;text-align:center;padding:16px 0;">
            <p style="font-size:12px;opacity:.7;margin-bottom:8px;">Showing ${visible.length} of ${filteredOrders.length} orders</p>
            <button class="btn btn-assign" onclick="showMoreOrders()">Show ${Math.min(remaining, ORDERS_PAGE_SIZE)} more</button>
        </div>
    ` : '');
}

function showMoreOrders() {
    visibleOrderCount += ORDERS_PAGE_SIZE;
    renderOrders();
}
window.showMoreOrders = showMoreOrders;

function renderOrderCard(order) {
    const mapsUrl = deliveryMapsUrl(order);
    return `
        <div class="order-card">
            <div class="order-header">
                <span class="order-code">${esc(order.code)}</span>
                <span class="order-status status-${esc(order.status)}">${esc(formatStatus(order.status))}</span>
            </div>
            <div class="order-details">
                <p>${formatPaymentBadge(order)}${order.codFlagged ? formatCodFlagBadge(order) : ''}</p>
                <p><strong>Delivery:</strong> ${esc(order.address)}</p>
                ${order.landmark ? `<p><strong>Landmark:</strong> ${esc(order.landmark)}</p>` : ''}
                ${mapsUrl ? `<p><strong>Pin:</strong> <a href="${esc(mapsUrl)}" target="_blank" rel="noopener">Open in Google Maps</a></p>` : `<p class="no-pin-flag" style="color:#b45309"><strong>⚠ No GPS pin:</strong> base delivery fee charged. Call the customer to confirm the distance before sending a driver.</p>`}
                <p><strong>Customer:</strong> ${esc(order.customerName || 'N/A')} · ${esc(order.customerPhone || 'N/A')}</p>
                ${order.collectionPin && order.status === 'PENDING' ? `<p><strong>Collection PIN:</strong> ${esc(order.collectionPin)} <small>(tavern gives it to the driver)</small></p>` : ''}
                <p><strong>Date:</strong> ${esc(new Date(order.createdAt).toLocaleString())}</p>
                ${order.status === 'CANCELLED' && order.cancelReason ? `<p><strong>Cancel reason:</strong> ${esc(order.cancelReason)}</p>` : ''}
            </div>
            <div class="order-items">
                ${order.items.map(item => `
                    <div class="item-row">
                        <span>${esc(item.name)} x${esc(item.quantity)}</span>
                        <span>${formatRand(item.price * item.quantity)}</span>
                    </div>
                `).join('')}
                ${order.safetySealFee > 0 ? `
                    <div class="item-row">
                        <span><strong>Safety Seal stickers</strong> — seal the spirit bottles</span>
                        <span>${formatRand(order.safetySealFee)}</span>
                    </div>` : ''}
                ${order.bottleDepositFee > 0 ? `
                    <div class="item-row">
                        <span><strong>Bottles &amp; crates</strong> — returnable quarts, customer keeps them</span>
                        <span>${formatRand(order.bottleDepositFee)}</span>
                    </div>` : ''}
                <div class="total-row">
                    <span>Total</span>
                    <span>${formatRand(order.total)}</span>
                </div>
            </div>
            ${window.EkoyiniReceipt ? `<p class="order-times" style="font-size:12px;opacity:.8;margin:6px 0;">${esc(window.EkoyiniReceipt.timelineText(order))}</p>` : ''}
            ${order.tavern ? `
                <div class="assigned-info">
                    <p><strong>Tavern:</strong> ${esc(order.tavern.name)} (${esc(order.tavern.area)})</p>
                    <p><strong>Driver:</strong> ${esc(order.driverName || 'N/A')}</p>
                    ${order.driverPhone ? `<p><strong>Driver WhatsApp:</strong> ${esc(order.driverPhone)}</p>` : ''}
                </div>
            ` : ''}
            <div class="order-actions">
                ${getActionButtons(order)}
            </div>
        </div>
    `;
}

function getActionButtons(order) {
    // Order codes are generated by the server (EKO-XXXXXXXX), but escape
    // them anyway since they end up inside an onclick attribute.
    const code = esc(order.code);
    let buttons = '';
    // EFT is the one payment method that needs a human to actually check
    // the bank statement — COD is paid at the door and card is confirmed
    // automatically by the Yoco webhook, so neither ever needs this button.
    if (order.status === 'PAYMENT_PENDING' && order.paymentMethod === 'eft') {
        buttons += `<button class="btn btn-confirm-payment" onclick="confirmPayment('${code}')">Confirm Payment Received</button>`;
    }
    // Paid (or cash) orders without a driver: offer the job to the drivers'
    // WhatsApp group first, then assign whoever accepts.
    if (order.status === 'PENDING' && !order.driverName) {
        buttons += `<button class="btn btn-post-job" onclick="postDriverJob('${code}')">Post job to drivers group</button>`;
    }
    // Card payment by QR: for an order that is not paid yet (EFT waiting, or
    // cash on delivery). The customer scans, pays on Yoco, and the order is
    // marked paid by card automatically.
    if (['PAYMENT_PENDING', 'PENDING', 'DISPATCHED'].includes(order.status) && ['eft', 'cod'].includes(order.paymentMethod) && !order.paidAt) {
        buttons += `<button class="btn btn-assign" onclick="showPayQr('${code}', ${Number(order.total) || 0})">Card payment QR</button>`;
    }
    if (order.status === 'PAYMENT_PENDING' || order.status === 'PENDING') {
        buttons += `<button class="btn btn-assign" onclick="openAssignModal('${code}')">Assign</button>`;
    }
    if (order.status === 'PENDING' && order.tavern) {
        // Two buttons (founder, 11 Nov 2026): a phone opens only one WhatsApp
        // chat per tap, so one combined button only ever reached the tavern.
        buttons += `<button class="btn btn-dispatch" onclick="sendTavernOnly('${code}')">1. WhatsApp tavern (prepare)</button>`;
        if (order.driverName) buttons += `<button class="btn btn-dispatch" onclick="sendDriverOnly('${code}')">2. WhatsApp driver (collect & deliver)</button>`;
        buttons += `<button class="btn btn-assign" onclick="markPickedUpManually('${code}')" title="Only if the driver can't use their own confirm-pickup link">Mark Picked Up (Manual)</button>`;
    }
    if (order.status === 'DISPATCHED') {
        buttons += `<button class="btn btn-deliver" onclick="markDelivered('${code}')">Deliver</button>`;
    }
    // One-tap WhatsApp to the customer and the driver, and the driver's live position (22 Nov 2026).
    // The customer message carries the live tracking link; each button opens one chat per tap.
    if (order.status === 'PENDING' || order.status === 'DISPATCHED') {
        if (order.customerPhone) buttons += `<button class="btn btn-dispatch" onclick="whatsAppCustomer('${code}')">WhatsApp customer</button>`;
        if (order.driverPhone) buttons += `<button class="btn btn-dispatch" onclick="whatsAppDriverCheckIn('${code}')">WhatsApp driver</button>`;
        const live = window.EkoyiniContact && window.EkoyiniContact.driverMapUrl(order);
        if (live) buttons += `<a class="btn btn-assign" href="${esc(live)}" target="_blank" rel="noopener" style="text-decoration:none;">Driver live location</a>`;
    }
    // Cancellation restores stock atomically — available at any stage up
    // to DELIVERED/CANCELLED themselves, for any admin (not super-admin
    // only), since it's recoverable (unlike delete) and dispatchers are
    // the ones actually fielding "please cancel my order" calls.
    if (order.status !== 'DELIVERED' && order.status !== 'CANCELLED') {
        buttons += `<button class="btn btn-cancel-order" onclick="cancelOrder('${code}')">Cancel Order</button>`;
    }
    // Deleting an order is a super-admin-only action (also enforced
    // server-side) — a dispatcher shouldn't be able to erase order history.
    // Only possible once an order is CANCELLED or DELIVERED (server enforces
    // this too), so stock is never silently lost by deleting a live order.
    if (currentAdminRole === 'SUPER_ADMIN' && (order.status === 'CANCELLED' || order.status === 'DELIVERED')) {
        buttons += `<button class="btn btn-delete" onclick="deleteOrder('${code}')">Delete</button>`;
    }
    return buttons;
}

// Payment method is captured at checkout but was never surfaced here —
// the admin had no way to tell a COD order (cash collected at the door,
// nothing to verify) from an EFT order (needs the bank statement checked
// before dispatch) without opening the DB directly.
function formatPaymentBadge(order) {
    const method = (order.paymentMethod || 'cod').toLowerCase();
    if (method === 'eft') {
        return '<span class="payment-badge eft">EFT — verify bank statement before dispatching</span>';
    }
    if (method === 'card') {
        return '<span class="payment-badge">Card</span>';
    }
    return '<span class="payment-badge cod">Pay on Delivery</span>';
}

// COD orders that deviate sharply from the customer's own purchase history
// (see assessCodEligibility in server.js) get flagged, not blocked — this
// is the "worth a second look before dispatch" signal for that.
function formatCodFlagBadge(order) {
    const reason = esc(order.codFlagReason || 'Unusual order for this customer');
    return ` <span class="payment-badge cod-flag" title="${reason}">⚠ Review before dispatch</span>`;
}

function formatStatus(status) {
    const map = {
        PAYMENT_PENDING: 'Awaiting EFT Payment',
        PENDING: 'Packing',
        DISPATCHED: 'Dispatched',
        DELIVERED: 'Delivered',
        CANCELLED: 'Cancelled',
    };
    return map[status] || status;
}

function updateStats(orders) {
    document.getElementById('pendingCount').innerText = orders.filter(o => o.status === 'PAYMENT_PENDING' || o.status === 'PENDING').length;
    document.getElementById('dispatchedCount').innerText = orders.filter(o => o.status === 'DISPATCHED').length;
    document.getElementById('deliveredCount').innerText = orders.filter(o => o.status === 'DELIVERED').length;
}

// ============================================
// FILTER
// ============================================
// Switching tabs only re-renders what's already loaded — no extra network
// round-trip — and starts the new tab back at the first page.
function filterOrders(filter, tabEl) {
    currentFilter = filter;
    visibleOrderCount = ORDERS_PAGE_SIZE;
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    if (tabEl) tabEl.classList.add('active');
    renderOrders();
}

// ============================================
// ASSIGN MODAL (real taverns from the DB)
// ============================================
let taverns = [];

async function openAssignModal(orderCode) {
    currentAssignOrderCode = orderCode;
    document.getElementById('assignOrderCode').innerText = orderCode;
    const select = document.getElementById('tavernSelect');
    select.innerHTML = '<option value="">Loading taverns…</option>';
    document.getElementById('driverName').value = '';
    document.getElementById('driverPhone').value = '';
    document.getElementById('driverVehicle').value = '';
    document.getElementById('assignModal').style.display = 'flex';
    loadDriverPicker();

    try {
        const res = await adminFetch('/admin/taverns');
        taverns = await res.json();
        // Signed partners first (they have a WhatsApp number); the rest only by hand (founder, 30 Nov 2026).
        const opt = t => `<option value="${esc(t.id)}">${esc(t.name)} (${esc(t.area)})</option>`;
        const signed = taverns.filter(t => String(t.phone || '').trim());
        const notSigned = taverns.filter(t => !String(t.phone || '').trim());
        select.innerHTML = '<option value="">-- Choose Tavern --</option>' +
            (signed.length ? `<optgroup label="Partner taverns (signed)">${signed.map(opt).join('')}</optgroup>` : '') +
            (notSigned.length ? `<optgroup label="Not signed yet (no WhatsApp number)">${notSigned.map(opt).join('')}</optgroup>` : '');
    } catch (err) {
        console.error(err);
        select.innerHTML = '<option value="">Failed to load taverns</option>';
    }
}

// Drivers added in the Drivers tab can be picked instead of typed. Typing still works.
let pickableDrivers = [];
async function loadDriverPicker() {
    const pick = document.getElementById('driverPick');
    if (!pick) return;
    pick.style.display = 'none';
    try {
        const res = await adminFetch('/admin/drivers');
        if (!res.ok) return;
        pickableDrivers = (await res.json()).filter(d => d.active);
        if (!pickableDrivers.length) return;
        pick.innerHTML = '<option value="">-- Pick a driver from the app --</option>' +
            pickableDrivers.map(d => `<option value="${esc(d.id)}">${esc(d.name)}${d.vehicle ? ' (' + esc(d.vehicle) + ')' : ''}</option>`).join('');
        pick.style.display = 'block';
    } catch (err) { /* typing the driver in still works */ }
}

function pickDriver() {
    const d = pickableDrivers.find(x => x.id === document.getElementById('driverPick').value);
    if (!d) return;
    document.getElementById('driverName').value = d.name;
    document.getElementById('driverPhone').value = d.phone;
    document.getElementById('driverVehicle').value = d.vehicle || '';
}
window.pickDriver = pickDriver;

function closeAssignModal() {
    document.getElementById('assignModal').style.display = 'none';
    currentAssignOrderCode = null;
}

async function dispatchOrder() {
    const tavernId = document.getElementById('tavernSelect').value;
    const driverName = document.getElementById('driverName').value.trim();
    const driverPhone = document.getElementById('driverPhone').value.trim();
    const driverVehicle = document.getElementById('driverVehicle').value.trim();

    if (!tavernId) { alert('Please select a tavern'); return; }
    if (!driverName) { alert('Please enter driver name'); return; }
    if (!driverPhone) { alert('Please enter driver WhatsApp number'); return; }

    try {
        const res = await adminFetch(`/order/${encodeURIComponent(currentAssignOrderCode)}/assign`, {
            method: 'PATCH',
            body: JSON.stringify({ tavernId, driverName, driverPhone, driverVehicle }),
        });
        if (!res.ok) throw new Error('Assign failed');
        closeAssignModal();
        loadOrders();
        alert('Order assigned! On the order card tap "1. WhatsApp tavern", then "2. WhatsApp driver".');
    } catch (err) {
        console.error(err);
        alert('Failed to assign order');
    }
}

// ============================================
// WHATSAPP MESSAGES
// ============================================
// WhatsApp links need the full international number with no 0, + or spaces:
// "071 973 6683" and "+27 71 973 6683" both become 27719736683.
function waNumber(phone) {
    const d = String(phone || '').replace(/\D/g, '');
    if (d.length === 10 && d.startsWith('0')) return '27' + d.slice(1);
    if (d.length === 9) return '27' + d;
    return d;
}
window.waNumber = waNumber;
// These are plain-text messages passed through encodeURIComponent, so no
// HTML escaping is needed here — only consistent 2-decimal money.
function sendTavernWhatsApp(orderCode, tavern, order) {
    const itemList = order.items.map(item => `${item.name} (x${item.quantity})`).join('\n');
    // The tavern only needs what to pack and who collects it: no customer
    // address or phone (POPIA), no order total.
    const collector = order.driverName ? `${order.driverName}${order.driverVehicle ? ` (${order.driverVehicle})` : ''}` : 'our driver';
    // Collection PIN (18 Nov 2026): the tavern reads it to the driver at the
    // counter; the driver can't confirm pickup without it.
    const pinLine = order.collectionPin
        ? `\n*Collection PIN: ${order.collectionPin}*\nOnly give this PIN to ${collector} when you hand over the order. Never send it to anyone else.\n`
        : '';
    const message = `*Ekoyini Order - ${orderCode}* (for ${tavern.name})\n\n*Please pack this order:*\n${itemList}\n\n*Collected by:* ${collector}\n${pinLine}\nPlease have it packed and cold within 10 minutes. Thank you!`;
    window.open(`https://wa.me/${waNumber(tavern.phone)}?text=${encodeURIComponent(message)}`, '_blank');
}

function sendDriverWhatsApp(orderCode, driverName, driverPhone, order) {
    const tavern = order.tavern;
    // driverShareToken is generated at assign time (see PATCH /order/:code/assign)
    // and is the only thing authorizing driver-track.html to post live location
    // updates for this order — no driver account exists, so the link itself is
    // the credential. Only include it if it's actually there.
    const shareLink = order.driverShareToken
        ? `${window.location.origin}/driver-track.html?code=${encodeURIComponent(orderCode)}&token=${encodeURIComponent(order.driverShareToken)}`
        : null;
    const mapsUrl = deliveryMapsUrl(order);
    const findIt = `${order.landmark ? `*Landmark:* ${order.landmark}\n` : ''}${mapsUrl ? `*Customer's pin:* ${mapsUrl}\n` : ''}`;
    const message = `*Ekoyini Delivery - ${orderCode}*\n\nHi ${driverName}!\n\n*Pickup:* ${tavern.name} (${tavern.area})\n*Deliver to:* ${order.address}\n${findIt}\n*Order:*\n${order.items.map(item => `${item.name} x${item.quantity}`).join('\n')}\n\n*Total:* ${formatRand(order.total)}\n*Order Code:* ${orderCode}\n${shareLink ? `\n*Your job link:*\n${shareLink}\n` : ''}\n*At the tavern:* ask for the 4-digit *collection PIN*, open your link, switch on location and confirm pickup. Your live location then goes to the customer.\n*At the gate:* check ID (18+), then ask the customer for their 4-digit *delivery PIN* and enter it to finish the job.`;
    window.open(`https://wa.me/${waNumber(driverPhone)}?text=${encodeURIComponent(message)}`, '_blank');
}

// Job post for the drivers' WhatsApp group. Deliberately NO customer name,
// phone, street or pin: a group of drivers sees it (POPIA, customer safety).
// The driver who accepts gets the full job privately via "Send WhatsApp to
// Tavern & Driver" after you assign them.
function driverJobText(order) {
    const area = window.EkoyiniOrderAlerts ? window.EkoyiniOrderAlerts.areaOf(order) : 'area on acceptance';
    const fee = (Number(order.deliveryFee) || 0) + (Number(order.surgeFee) || 0) + (Number(order.priorityFee) || 0);
    const units = order.items.reduce((n, i) => n + (Number(i.quantity) || 0), 0);
    const lines = [
        `*Ekoyini job ${order.code}*`,
        '',
        `*Pickup:* ${order.tavern ? `${order.tavern.name} (${order.tavern.area})` : 'nearest Ekoyini tavern (confirmed when you accept)'}`,
        `*Drop-off area:* ${area}`,
        order.distanceKm != null ? `*Distance:* about ${Number(order.distanceKm).toFixed(1)} km` : null,
        `*Load:* ${order.items.length} product${order.items.length === 1 ? '' : 's'}, ${units} unit${units === 1 ? '' : 's'}`,
        fee > 0 ? `*Your fee:* ${formatRand(fee)} (100% yours)` : null,
        order.priorityFee > 0 ? '*Super Priority:* customer paid to be first' : null,
        order.paymentMethod === 'cod' ? `*Cash to collect:* ${formatRand(order.total)}` : '*Payment:* already paid, nothing to collect',
        '',
        'Reply *TAKE* to accept. First reply gets it; we then send you the pickup and the customer details privately.',
        'Customer must be 18+: check ID at the door.',
    ];
    return lines.filter((l) => l !== null).join('\n');
}

function postDriverJob(orderCode) {
    const order = allOrders.find((o) => o.code === orderCode);
    if (!order) return;
    const text = driverJobText(order);
    // Copy as well, for pasting into WhatsApp Web or another app.
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).catch(() => {});
    // No phone number: WhatsApp opens its chat picker so you can choose the drivers group.
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}
window.postDriverJob = postDriverJob;

function sendTavernOnly(orderCode) {
    const order = allOrders.find(o => o.code === orderCode);
    if (!order || !order.tavern) { alert('Please assign a tavern first'); return; }
    if (!order.tavern.phone) { alert(`${order.tavern.name} has no phone number saved. Add it in the Taverns tab.`); return; }
    sendTavernWhatsApp(orderCode, order.tavern, order);
}

function whatsAppCustomer(orderCode) {
    const order = allOrders.find(o => o.code === orderCode);
    const C = window.EkoyiniContact;
    if (!order || !order.customerPhone || !C) { alert('No customer cell number on this order'); return; }
    const url = C.waLink(order.customerPhone, C.dispatchToCustomer({ customerName: order.customerName, code: orderCode, driverName: order.driverName, driverVehicle: order.driverVehicle, origin: window.location.origin }));
    if (!url) { alert('That customer cell number is not a valid South African number'); return; }
    window.open(url, '_blank');
}

function whatsAppDriverCheckIn(orderCode) {
    const order = allOrders.find(o => o.code === orderCode);
    const C = window.EkoyiniContact;
    if (!order || !order.driverPhone || !C) { alert('No driver number on this order'); return; }
    const url = C.waLink(order.driverPhone, C.dispatchToDriver({ driverName: order.driverName, code: orderCode }));
    if (!url) { alert('That driver number is not valid'); return; }
    window.open(url, '_blank');
}
Object.assign(window, { whatsAppCustomer, whatsAppDriverCheckIn });

function sendDriverOnly(orderCode) {
    const order = allOrders.find(o => o.code === orderCode);
    if (!order || !order.tavern || !order.driverName) { alert('Please assign a tavern and driver first'); return; }
    sendDriverWhatsApp(orderCode, order.driverName, order.driverPhone, order);
    // The order moves to DISPATCHED when the driver taps "Confirm Pickup" on their link.
}

// Fallback for a driver who can't use the driver-track.html link (no
// smartphone, bad signal) — an admin can still move the order forward
// manually instead of it being stuck waiting on a confirmation that will
// never come.
async function markPickedUpManually(orderCode) {
    if (!confirm('Mark this order as picked up / dispatched manually?')) return;
    try {
        const res = await adminFetch(`/order/${encodeURIComponent(orderCode)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'DISPATCHED' }),
        });
        if (!res.ok) throw new Error('Failed to update status');
        loadOrders();
    } catch (err) {
        console.error(err);
        alert('Failed to update status');
    }
}

// EFT-only — check the bank statement for this order's amount before
// clicking. This is the one alert the customer actually asked for: it
// moves PAYMENT_PENDING → PENDING and triggers the "payment received,
// order being packed" email server-side.
async function confirmPayment(orderCode) {
    if (!confirm('Confirm you\'ve verified this EFT payment in the bank statement?')) return;
    try {
        const res = await adminFetch(`/order/${encodeURIComponent(orderCode)}/confirm-payment`, { method: 'PATCH' });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || 'Failed to confirm payment');
        }
        loadOrders();
    } catch (err) {
        console.error(err);
        alert(err.message || 'Failed to confirm payment');
    }
}

// ============================================
// MARK DELIVERED / DISPATCHED / DELETE
// ============================================
async function markDelivered(orderCode) {
    if (!confirm('Mark this order as delivered?')) return;
    try {
        const res = await adminFetch(`/order/${encodeURIComponent(orderCode)}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'DELIVERED' }),
        });
        if (!res.ok) throw new Error('Failed to update status');
        loadOrders();
    } catch (err) {
        console.error(err);
        alert('Failed to mark as delivered');
    }
}

async function deleteOrder(orderCode) {
    if (!confirm('Delete this order permanently?')) return;
    try {
        const res = await adminFetch(`/order/${encodeURIComponent(orderCode)}`, { method: 'DELETE' });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || 'Failed to delete order');
        }
        loadOrders();
    } catch (err) {
        console.error(err);
        alert(err.message || 'Failed to delete order');
    }
}

// Restores stock atomically server-side (cancelOrderTransaction in
// server.js) — safe at any stage before DELIVERED/CANCELLED. The reason
// is optional and stored on the order (Order.cancelReason) for later
// reference, same as the activity log records who did it and when.
async function cancelOrder(orderCode) {
    if (!confirm(`Cancel order ${orderCode}? This restores its stock.`)) return;
    const reason = prompt('Reason for cancelling (optional):') || '';
    try {
        const res = await adminFetch(`/order/${encodeURIComponent(orderCode)}/admin-cancel`, {
            method: 'POST',
            body: JSON.stringify({ reason }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || 'Failed to cancel order');
        }
        loadOrders();
    } catch (err) {
        console.error(err);
        alert(err.message || 'Failed to cancel order');
    }
}
window.cancelOrder = cancelOrder;

// ============================================
// SECTION SWITCHING (Orders / Inventory / Admins)
// ============================================
let inventoryLoaded = false;
let adminsLoaded = false;
let activityLoaded = false;

function showSection(name, tabEl) {
    document.querySelectorAll('.section-tab').forEach(t => t.classList.remove('active'));
    if (tabEl) tabEl.classList.add('active');
    document.getElementById('ordersSection').style.display = name === 'orders' ? 'block' : 'none';
    document.getElementById('inventorySection').style.display = name === 'inventory' ? 'block' : 'none';
    document.getElementById('adminsSection').style.display = name === 'admins' ? 'block' : 'none';
    document.getElementById('activitySection').style.display = name === 'activity' ? 'block' : 'none';

    if (name === 'inventory' && !inventoryLoaded) { inventoryLoaded = true; loadInventory(); }
    if (name === 'admins' && !adminsLoaded) { adminsLoaded = true; loadAdmins(); }
    if (name === 'activity' && !activityLoaded) { activityLoaded = true; loadActivity(); }
}
window.showSection = showSection;

// ============================================
// ACTIVITY LOG (super-admin only — who did what, when)
// ============================================
async function loadActivity() {
    const list = document.getElementById('activityList');
    list.innerHTML = '<div class="no-orders">Loading…</div>';
    try {
        const res = await adminFetch('/admin/audit-log');
        if (!res.ok) throw new Error('Failed to load activity');
        const logs = await res.json();
        if (logs.length === 0) {
            list.innerHTML = '<div class="no-orders">No admin activity yet</div>';
            return;
        }
        list.innerHTML = logs.map(l => `
            <div class="activity-row">
                <div class="activity-row-top">
                    <span class="activity-action">${esc(l.action.replace(/_/g, ' '))}</span>
                    <span class="activity-time">${esc(new Date(l.createdAt).toLocaleString())}</span>
                </div>
                ${l.targetId ? `<div class="activity-detail">${esc(l.targetId)}${l.detail ? ` — ${esc(l.detail)}` : ''}</div>` : ''}
                <div class="activity-admin">by ${esc(l.adminEmail)}</div>
            </div>
        `).join('');
    } catch (err) {
        console.error(err);
        list.innerHTML = '<div class="no-orders">Failed to load activity</div>';
    }
}

// ============================================
// INVENTORY (view: any admin; edit: super-admin only)
// ============================================
let inventoryProducts = [];

async function loadInventory() {
    const list = document.getElementById('inventoryList');
    list.innerHTML = '<div class="no-orders">Loading…</div>';
    try {
        const res = await adminFetch('/admin/products');
        if (!res.ok) throw new Error('Failed to load products');
        inventoryProducts = await res.json();
        renderInventory();
    } catch (err) {
        console.error(err);
        list.innerHTML = '<div class="no-orders">Failed to load inventory</div>';
    }
}

function renderInventory() {
    const list = document.getElementById('inventoryList');
    const q = (document.getElementById('invSearch').value || '').trim().toLowerCase();
    const filtered = q
        ? inventoryProducts.filter(p => p.name.toLowerCase().includes(q))
        : inventoryProducts;

    if (filtered.length === 0) {
        list.innerHTML = '<div class="no-orders">No products match that search</div>';
        return;
    }

    const canEdit = currentAdminRole === 'SUPER_ADMIN';
    list.innerHTML = filtered.map(p => `
        <div class="inv-row${p.stock <= 0 ? ' zero-stock' : ''}">
            <div class="inv-row-info">
                <div class="inv-row-name">${esc(p.name)}</div>
                <div class="inv-row-meta">${esc(typeof categoryLabel === 'function' ? categoryLabel(p.category) : p.category.replace(/_/g, ' '))} · ${esc(p.bottleFormat)}</div>
            </div>
            <div class="inv-row-stock">
                <input type="number" min="0" id="stock-${esc(p.id)}" value="${esc(p.stock)}" ${canEdit ? '' : 'disabled'}>
                ${canEdit ? `<button onclick="saveStock('${esc(p.id)}')">Save</button>` : ''}
            </div>
        </div>
    `).join('');
}
window.renderInventory = renderInventory;

async function saveStock(id) {
    const input = document.getElementById(`stock-${id}`);
    const stock = parseInt(input.value, 10);
    if (!Number.isInteger(stock) || stock < 0) {
        alert('Stock must be a non-negative whole number');
        return;
    }
    try {
        const res = await adminFetch(`/admin/products/${encodeURIComponent(id)}/stock`, {
            method: 'PATCH',
            body: JSON.stringify({ stock }),
        });
        if (!res.ok) throw new Error('Failed to save');
        const product = inventoryProducts.find(p => p.id === id);
        if (product) product.stock = stock;
        renderInventory();
    } catch (err) {
        console.error(err);
        alert('Failed to save stock');
    }
}
window.saveStock = saveStock;

// ============================================
// MANAGE ADMINS (super-admin only — page already hides the tab, server
// still enforces requireSuperAdmin on every /admin/admins route)
// ============================================
async function loadAdmins() {
    const list = document.getElementById('adminsList');
    list.innerHTML = '<div class="no-orders">Loading…</div>';
    try {
        const res = await adminFetch('/admin/admins');
        if (!res.ok) throw new Error('Failed to load admins');
        const data = await res.json();
        let counts = {};
        try { const d = await adminFetch('/admin/push/devices'); if (d.ok) counts = (await d.json()).counts || {}; } catch {}
        renderAdmins(data.admins, data.bootstrapped, counts);
    } catch (err) {
        console.error(err);
        list.innerHTML = '<div class="no-orders">Failed to load admins</div>';
    }
}

function alertBadge(counts, email) {
    const n = (counts || {})[String(email).toLowerCase()] || 0;
    return n
        ? `<span style="font-size:11px;color:#1a7f37;margin-left:8px;">🔔 rings on ${n} device${n === 1 ? '' : 's'}</span>`
        : '<span style="font-size:11px;color:#b42318;margin-left:8px;">⚠ no phone rings yet (they must tap "Turn on order alerts")</span>';
}

async function sendTestRing() {
    const btn = document.getElementById('testRingBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    try {
        const res = await adminFetch('/admin/push/test', { method: 'POST', body: '{}' });
        const d = await res.json().catch(() => ({}));
        alert(res.ok ? `Test sent to ${d.sent} device${d.sent === 1 ? '' : 's'}. Each phone should ring and vibrate now.` : (d.error || 'Could not send the test'));
    } catch { alert('Could not send the test'); }
    if (btn) { btn.disabled = false; btn.textContent = '🔔 Send test ring to all dispatchers'; }
}
window.sendTestRing = sendTestRing;

function renderAdmins(admins, bootstrapped, counts) {
    const list = document.getElementById('adminsList');
    const bootstrappedRows = bootstrapped.map(email => `
        <div class="admin-row">
            <span class="admin-row-email">${esc(email)}<span class="admin-role-badge super">Super Admin</span></span>
            <span>${alertBadge(counts, email)}</span><span style="font-size:10px;color:#999;">via ADMIN_EMAILS</span>
        </div>
    `).join('');
    const dbRows = admins.map(a => `
        <div class="admin-row">
            <span class="admin-row-email">${esc(a.email)}<span class="admin-role-badge${a.role === 'SUPER_ADMIN' ? ' super' : ''}">${a.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Dispatcher'}</span>${alertBadge(counts, a.email)}</span>
            <button onclick="removeAdmin('${esc(a.id)}')">Remove</button>
        </div>
    `).join('');
    const testBtn = '<div style="margin:0 0 10px;"><button type="button" id="testRingBtn" onclick="sendTestRing()">🔔 Send test ring to all dispatchers</button></div>';
    list.innerHTML = (bootstrappedRows + dbRows) ? testBtn + bootstrappedRows + dbRows : '<div class="no-orders">No admins yet</div>';
}

async function addAdmin() {
    const email = document.getElementById('newAdminEmail').value.trim();
    const role = document.getElementById('newAdminRole').value;
    if (!email) { alert('Please enter an email'); return; }
    try {
        const res = await adminFetch('/admin/admins', {
            method: 'POST',
            body: JSON.stringify({ email, role }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || 'Failed to add admin');
        }
        document.getElementById('newAdminEmail').value = '';
        loadAdmins();
    } catch (err) {
        console.error(err);
        alert(err.message || 'Failed to add admin');
    }
}
window.addAdmin = addAdmin;

async function removeAdmin(id) {
    if (!confirm('Remove this admin\'s access?')) return;
    try {
        const res = await adminFetch(`/admin/admins/${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to remove admin');
        loadAdmins();
    } catch (err) {
        console.error(err);
        alert('Failed to remove admin');
    }
}
window.removeAdmin = removeAdmin;


// Shows the QR a customer scans to pay this one order by card (Yoco).
function showPayQr(orderCode, total) {
    const old = document.getElementById('payQrOverlay');
    if (old) old.remove();
    const code = encodeURIComponent(orderCode);
    const url = `${location.origin}/pay/${code}`;
    const o = document.createElement('div');
    o.id = 'payQrOverlay';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';
    o.innerHTML = `<div style="background:#fff;color:#17140e;border-radius:20px;padding:24px;max-width:340px;width:100%;text-align:center">
        <div style="font-weight:800;font-size:18px">Pay by card</div>
        <div style="font-size:13px;opacity:.7;margin:4px 0 12px">${esc(orderCode)} · R${(Number(total) || 0).toFixed(2)}</div>
        <img src="/pay/${code}/qr.png" alt="QR code to pay ${esc(orderCode)} by card" width="260" height="260" style="max-width:100%">
        <div style="font-size:12px;opacity:.7;margin:10px 0">The customer scans this with their camera and pays on Yoco. The order is marked paid automatically.</div>
        <input readonly value="${esc(url)}" onclick="this.select()" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:8px;font-size:12px;margin-bottom:12px">
        <button class="btn btn-assign" onclick="document.getElementById('payQrOverlay').remove()">Close</button>
    </div>`;
    o.addEventListener('click', (e) => { if (e.target === o) o.remove(); });
    document.body.appendChild(o);
}

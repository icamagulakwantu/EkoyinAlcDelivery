// ============================================
// ADMIN: REPORTS TAB
// ============================================
// Sales, best sellers, busiest times, top areas and payment mix, plus CSV
// downloads (super admins only; every download is written to the activity
// log). Wraps showSection like driver-reports.js and delivery-settings.js.

let reportsDays = 30;

function reportBars(list, valueKey, fmt) {
    if (!list || !list.length) return '<div class="no-orders" style="padding:12px">No data yet</div>';
    const max = Math.max(...list.map((r) => Number(r[valueKey]) || 0), 1);
    return list.map((r) => `
        <div class="rep-bar-row">
            <span class="rep-bar-name">${esc(r.name)}</span>
            <span class="rep-bar-track"><span class="rep-bar-fill" style="width:${Math.round(((Number(r[valueKey]) || 0) / max) * 100)}%"></span></span>
            <span class="rep-bar-val">${esc(fmt(r))}</span>
        </div>`).join('');
}

// ── Tracking links (founder, 30 Nov 2026): which poster, flyer or advert brings orders ──
function linkRow(l) {
    const code = esc(l.code);
    return `
        <div class="rep-link">
            <div class="rep-link-main"><b>${esc(l.label)}</b><span>${esc(l.url.replace(/^https?:\/\//, ''))}</span></div>
            <div class="rep-link-actions">
                <button type="button" class="secondary-btn" onclick="copyTrackingLink('${esc(l.url)}', this)">Copy link</button>
                <a class="secondary-btn" href="/go/${code}/qr.png?download=1" download="ekoyini-qr-${code}.png">QR (Canva)</a>
                <a class="secondary-btn" href="/go/${code}/qr.svg?download=1" download="ekoyini-qr-${code}.svg">QR (print)</a>
            </div>
        </div>`;
}

function linksCard(data) {
    if (!data) return '<section class="rep-card rep-links"><h3>Where customers come from</h3><div class="no-orders" style="padding:12px">Could not load the tracking links</div></section>';
    const rows = data.report || [];
    const table = rows.length ? `
        <div class="rep-table-wrap"><table class="rep-table">
            <thead><tr><th>Link</th><th>Visits</th><th>Orders</th><th>Delivered</th><th>Sales</th><th>Orders per 100 visits</th></tr></thead>
            <tbody>${rows.map((r) => `<tr><td>${esc(r.label)}</td><td>${r.code === 'direct' ? '–' : r.visits}</td><td>${r.orders}</td><td>${r.delivered}</td><td>${formatRand(r.sales)}</td><td>${r.conversion == null ? '–' : r.conversion}</td></tr>`).join('')}</tbody>
        </table></div>` : '<div class="no-orders" style="padding:12px">No visits or orders yet</div>';
    const links = data.links || [];
    const online = links.filter((l) => !l.place && ['fb', 'ig', 'tiktok', 'wa'].includes(l.code));
    const print = links.filter((l) => !l.place && !['fb', 'ig', 'tiktok', 'wa'].includes(l.code));
    const places = links.filter((l) => l.place && l.signed);
    const later = links.filter((l) => l.place && !l.signed);
    return `
        <section class="rep-card rep-links">
            <h3>Where customers come from</h3>
            <p class="rep-note">Use a different link for every poster, flyer and advert. A visit is one phone opening the link on a day; an order counts when that phone orders within 30 days. Link previews and bots are not counted.</p>
            ${table}
            <h3 style="margin-top:16px">Your links</h3>
            <p class="rep-note">Adverts and WhatsApp: copy the link into the advert or message. Posters and flyers: put the QR code on them, plus the short link in small print. "QR (print)" stays sharp at A1 size; "QR (Canva)" is a picture for your phone or Canva.</p>
            <h4>Adverts and WhatsApp</h4>${online.map(linkRow).join('')}
            <h4>Flyers and posters anywhere</h4>${print.map(linkRow).join('')}
            <h4>Posters at partner taverns and spots</h4>${places.length ? places.map(linkRow).join('') : '<p class="rep-note">Save a tavern\'s WhatsApp number in the Taverns tab and its poster link appears here.</p>'}
            ${later.length ? `<details><summary>Taverns not signed yet (${later.length})</summary>${later.map(linkRow).join('')}</details>` : ''}
        </section>`;
}

async function copyTrackingLink(url, btn) {
    try {
        await navigator.clipboard.writeText(url);
        const was = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = was; }, 1500);
    } catch {
        window.prompt('Copy this link:', url);
    }
}
window.copyTrackingLink = copyTrackingLink;

async function loadReports() {
    const body = document.getElementById('reportsBody');
    body.innerHTML = '<div class="no-orders">Building report…</div>';
    try {
        const [res, linksRes] = await Promise.all([
            adminFetch(`/admin/reports?days=${reportsDays}`),
            adminFetch(`/admin/links?days=${reportsDays}`).catch(() => null),
        ]);
        if (!res.ok) throw new Error('Failed');
        const r = await res.json();
        const links = linksRes && linksRes.ok ? await linksRes.json().catch(() => null) : null;
        const isSuper = currentAdminRole === 'SUPER_ADMIN';
        body.innerHTML = `
            <div class="rep-range">
                ${[7, 30, 90, 365].map((d) => `<button type="button" class="rep-range-btn${d === reportsDays ? ' active' : ''}" onclick="setReportDays(${d})">${d === 365 ? '12 months' : `${d} days`}</button>`).join('')}
            </div>
            <div class="rep-tiles">
                <div class="rep-tile"><b>${formatRand(r.revenue)}</b><span>Sales</span></div>
                <div class="rep-tile"><b>${r.orders}</b><span>Orders</span></div>
                <div class="rep-tile"><b>${formatRand(r.averageOrder)}</b><span>Average order</span></div>
                <div class="rep-tile"><b>${r.repeatRate}%</b><span>Repeat customers (${r.repeatCustomers}/${r.customers})</span></div>
                <div class="rep-tile"><b>${r.marketingOptIns}</b><span>Opted in to specials</span></div>
                <div class="rep-tile"><b>${r.cancelled}</b><span>Cancelled · ${r.awaitingPayment} awaiting EFT</span></div>
            </div>
            <div class="rep-grid">
                <section class="rep-card"><h3>Best sellers (by sales)</h3>${reportBars(r.topProducts, 'revenue', (x) => `${formatRand(x.revenue)} · ${x.count} sold`)}</section>
                <section class="rep-card"><h3>Top areas</h3>${reportBars(r.topAreas, 'count', (x) => `${x.count} orders · ${formatRand(x.revenue)}`)}</section>
                <section class="rep-card"><h3>Orders by day</h3>${reportBars(r.byDay, 'count', (x) => `${x.count}`)}</section>
                <section class="rep-card"><h3>Busiest hours (SA time)</h3>${reportBars(r.busiestHours, 'count', (x) => `${x.count} orders`)}</section>
                <section class="rep-card"><h3>Payment methods</h3>${reportBars(r.payments.map((p) => ({ ...p, name: { card: 'Card', eft: 'EFT', cod: 'Cash on delivery' }[p.name] || p.name })), 'count', (x) => `${x.count}`)}</section>
            </div>
            ${linksCard(links)}
            <section class="rep-card rep-exports">
                <h3>Downloads</h3>
                ${isSuper ? `
                    <p>Opens in Excel or Google Sheets. Every download is recorded in the Activity log.</p>
                    <button type="button" class="dispatch-btn" onclick="downloadExport('/admin/export/marketing.csv')">Marketing list (opted-in customers only)</button>
                    <button type="button" class="secondary-btn" onclick="downloadExport('/admin/export/orders.csv?days=${reportsDays}')">Orders, last ${reportsDays === 365 ? '12 months' : `${reportsDays} days`}</button>
                    <p class="rep-note">POPIA: only message people on the marketing list, and only about Ekoyini. Never share or sell the list. Each row has an unsubscribe link to include in your messages.</p>`
                    : '<p>Downloads are for super admins only.</p>'}
            </section>`;
    } catch (err) {
        console.error(err);
        body.innerHTML = '<div class="no-orders">Failed to load the report</div>';
    }
}

function setReportDays(d) { reportsDays = d; loadReports(); }
window.setReportDays = setReportDays;

async function downloadExport(url) {
    try {
        const res = await adminFetch(url);
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            alert(data.error || 'Download failed');
            return;
        }
        const blob = await res.blob();
        const name = (res.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/)?.[1] || 'ekoyini-export.csv';
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (err) {
        console.error(err);
        alert('Download failed');
    }
}
window.downloadExport = downloadExport;

const baseShowSectionForReports = window.showSection;
window.showSection = function (name, tabEl) {
    baseShowSectionForReports(name, tabEl);
    const section = document.getElementById('reportsSection');
    if (section) section.style.display = name === 'sales' ? 'block' : 'none';
    if (name === 'sales') loadReports();
};

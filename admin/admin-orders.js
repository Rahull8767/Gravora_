/**
 * GRAVORA — ADMIN ORDER REQUESTS & CUSTOM DESIGN REQUESTS (Phase 7)
 */
(function() {
  'use strict';

  const ORDER_STATUSES = ['Requested', 'Confirmed', 'Paid', 'In production', 'Shipped', 'Delivered'];
  let ordersList = [];
  let customList = [];

  function escapeHtml(str) {
    if (!str && str !== 0) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function loadOrders() {
    const container = document.getElementById('ordersManagerContainer');
    if (!container) return;
    const supabase = await window.GravoraAdminSecurity?.assert().catch(() => null);
    if (!supabase) {
      container.innerHTML = '<div class="admin-panel-card">Sign in as administrator to view order requests.</div>';
      return;
    }

    container.innerHTML = '<div class="admin-panel-card">Loading order &amp; custom design requests...</div>';
    try {
      const [ordRes, custRes] = await Promise.all([
        supabase.from('order_requests').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('custom_requests').select('*').order('created_at', { ascending: false }).limit(50)
      ]);
      ordersList = Array.isArray(ordRes.data) ? ordRes.data : [];
      customList = Array.isArray(custRes.data) ? custRes.data : [];
      renderOrders();
    } catch (err) {
      container.innerHTML = `<div class="admin-panel-card">Could not load orders yet (${err.message || 'apply Phase 4/7 migration in supabase/SETUP.md'}).</div>`;
    }
  }

  function renderOrders() {
    const container = document.getElementById('ordersManagerContainer');
    if (!container) return;

    const ordersHtml = ordersList.length === 0
      ? '<p style="color:var(--admin-muted);">No WhatsApp order requests logged yet.</p>'
      : ordersList.map(o => {
          const items = Array.isArray(o.items) ? o.items : [];
          const firstProd = items[0] || {};
          const siteUrl = window.GRAVORA_CONFIG?.siteUrl || 'https://rahull8767.github.io/Gravora_';
          const reviewLink = firstProd.slug ? `${siteUrl}/products/${firstProd.slug}/#customerReviewsSection` : `${siteUrl}/#homeReviewsSection`;
          const reviewMsg = `Hi ${o.customer_name || 'there'}! Thank you for your GRAVORA order (${o.order_ref}). We hope you loved your handcrafted piece! If you have a minute, please share a quick review here: ${reviewLink}`;

          return `
            <div style="border:1px solid var(--admin-border); border-radius:10px; padding:14px; margin-bottom:12px; background:#fff;">
              <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <div>
                  <strong>${escapeHtml(o.order_ref)}</strong> · <b>${escapeHtml(o.customer_name || 'Customer')}</b>
                  <span style="font-size:0.75rem; color:var(--admin-muted);">(${escapeHtml(o.city || '')}, ${escapeHtml(o.pin_code || '')})</span>
                </div>
                <div style="font-weight:700; color:var(--admin-walnut);">Est. ₹${Number(o.estimated_subtotal) || 0}</div>
              </div>
              <div style="font-size:0.8125rem; color:var(--admin-muted); margin-bottom:10px;">
                ${items.map(i => `${Number(i.quantity) || 1}× ${escapeHtml(i.name)}${i.assemblyLabel ? ` (${escapeHtml(i.assemblyLabel)})` : ''}`).join(', ')}
              </div>
              <div style="display:grid; grid-template-columns: 160px 1fr 1fr auto; gap:8px; align-items:center;">
                <select id="ord_status_${escapeHtml(o.order_ref)}" class="table-input" aria-label="Order status for ${escapeHtml(o.order_ref)}">
                  ${ORDER_STATUSES.map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>
                <input id="ord_track_${escapeHtml(o.order_ref)}" type="text" class="table-input" placeholder="Tracking link" aria-label="Tracking link" value="${escapeHtml(o.tracking_link || '')}">
                <input id="ord_notes_${escapeHtml(o.order_ref)}" type="text" class="table-input" placeholder="Admin notes" aria-label="Admin notes" value="${escapeHtml(o.admin_notes || '')}">
                <button type="button" class="admin-action-btn primary" onclick="GravoraAdminOrders.saveOrder('${escapeHtml(o.order_ref)}')" style="padding:6px 12px; font-size:0.75rem;">Save</button>
              </div>
              ${o.status === 'Delivered' ? `
                <div style="margin-top:8px;">
                  <button type="button" class="tab-btn" onclick="navigator.clipboard?.writeText(${escapeHtml(JSON.stringify(reviewMsg))}); GravoraAdminProducts?.showToast?.('Review request message copied!');" style="font-size:0.75rem; padding:5px 10px;">
                    📋 Copy Review Request Message
                  </button>
                </div>
              ` : ''}
            </div>
          `;
        }).join('');

    const customHtml = customList.length === 0
      ? '<p style="color:var(--admin-muted);">No custom design requests yet.</p>'
      : customList.map(c => `
          <div style="border:1px solid var(--admin-border); border-radius:8px; padding:10px 12px; margin-bottom:8px; background:#fff;">
            <strong>${escapeHtml(c.customer_name)}</strong> · ${escapeHtml(c.whatsapp)} ${c.occasion ? `· ${escapeHtml(c.occasion)}` : ''} ${c.budget ? `· Budget: ${escapeHtml(c.budget)}` : ''}
            <p style="margin:4px 0 0; font-size:0.85rem;">${escapeHtml(c.idea)}</p>
          </div>
        `).join('');

    container.innerHTML = `
      <div class="admin-panel-card" style="margin-bottom:18px;">
        <h3 style="margin-top:0;">WhatsApp Order Requests (${ordersList.length})</h3>
        ${ordersHtml}
      </div>
      <div class="admin-panel-card">
        <h3 style="margin-top:0;">Custom Design Requests (${customList.length})</h3>
        ${customHtml}
      </div>
    `;
  }

  async function saveOrder(orderRef) {
    const supabase = await window.GravoraAdminSecurity?.assert().catch(() => null);
    if (!supabase) return;
    const status = document.getElementById(`ord_status_${orderRef}`)?.value || 'Requested';
    const tracking_link = document.getElementById(`ord_track_${orderRef}`)?.value.trim() || '';
    const admin_notes = document.getElementById(`ord_notes_${orderRef}`)?.value.trim() || '';
    const { error } = await supabase
      .from('order_requests')
      .update({ status, tracking_link, admin_notes, updated_at: new Date().toISOString() })
      .eq('order_ref', orderRef);
    if (error) {
      alert('Failed to update order: ' + error.message);
      return;
    }
    const row = ordersList.find(o => o.order_ref === orderRef);
    if (row) { row.status = status; row.tracking_link = tracking_link; row.admin_notes = admin_notes; }
    renderOrders();
    window.GravoraAdminProducts?.showToast?.(`Updated ${orderRef} → ${status}`);
  }

  window.GravoraAdminOrders = { loadOrders, saveOrder };
})();

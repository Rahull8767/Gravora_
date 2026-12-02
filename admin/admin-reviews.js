/**
 * GRAVORA — ADMIN REVIEW MODERATION DASHBOARD CONTROLLER
 * Full management of customer reviews, photos, approvals, rejections,
 * spam deletion, verified buyer tagging, and official team replies.
 */

(function() {
  'use strict';

  // State
  let allReviews = [];
  let currentTab = 'pending'; // 'pending' | 'approved' | 'rejected' | 'all'
  let filterProduct = 'all';
  let filterRating = 'all';
  let searchQuery = '';

  // DOM Elements cache
  let loginSection, dashboardSection;

  async function init() {
    loginSection = document.getElementById('loginSection');
    dashboardSection = document.getElementById('dashboardSection');
    setupEventListeners();

    try {
      const access = await checkAdminAccess();
      if (access.isAdmin) {
        showDashboard();
      } else {
        if (access.user) await window.GravoraSupabase.getClient().auth.signOut();
        showLogin();
      }
    } catch (error) {
      showLogin();
      setLoginError('Could not verify administrator access. Apply the database migration and try again.');
      console.error('[Gravora Admin] Auth verification failed:', error);
    }
  }

  async function checkAdminAccess() {
    const supabase = window.GravoraSupabase?.getClient();
    if (!supabase) return { isAdmin: false, user: null };

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData?.session) return { isAdmin: false, user: null };

    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    const user = authData?.user || null;
    if (!user) return { isAdmin: false, user: null };

    const { data: membership, error: membershipError } = await supabase
      .from('gravora_admins')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (membershipError) throw membershipError;
    return { isAdmin: !!membership, user };
  }

  window.GravoraAdminSecurity = {
    assert: async function() {
      const access = await checkAdminAccess();
      if (!access.isAdmin) throw new Error('This Supabase Auth account is not authorized as a Gravora administrator.');
      return window.GravoraSupabase.getClient();
    }
  };

  function setLoginError(message) {
    const errorEl = document.getElementById('loginErrorNotice');
    if (!errorEl) return;
    errorEl.textContent = message || '';
    errorEl.style.display = message ? 'block' : 'none';
  }

  function showLogin() {
    if (loginSection) loginSection.style.display = 'flex';
    if (dashboardSection) dashboardSection.style.display = 'none';
  }

  function showDashboard() {
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';
    updateConnectionStatusBadge(true);
    populateProductFilterDropdown();
    loadAllReviews();
    window.GravoraAdminProducts?.loadCatalogData?.();
  }

  function setupEventListeners() {
    document.getElementById('adminLoginForm')?.addEventListener('submit', handleLogin);
    document.getElementById('adminLogoutBtn')?.addEventListener('click', handleLogout);

    const searchInput = document.getElementById('adminSearchInput');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderFilteredReviews();
    });
    document.getElementById('adminProductSelect')?.addEventListener('change', (e) => {
      filterProduct = e.target.value;
      renderFilteredReviews();
    });
    document.getElementById('adminRatingSelect')?.addEventListener('change', (e) => {
      filterRating = e.target.value;
      renderFilteredReviews();
    });
  }

  async function handleLogin(e) {
    e.preventDefault();
    const submitButton = document.querySelector('#adminLoginForm button[type="submit"]');
    const email = document.getElementById('adminEmailInput')?.value?.trim();
    const password = document.getElementById('adminPasswordInput')?.value;
    if (submitButton) { submitButton.disabled = true; submitButton.textContent = 'Signing in?'; }
    setLoginError('');

    try {
      const supabase = window.GravoraSupabase?.getClient();
      if (!supabase) throw new Error('Supabase is not configured for this site.');
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data?.session || !data?.user) throw new Error('Supabase did not create an authenticated session.');

      const access = await checkAdminAccess();
      if (!access.isAdmin) {
        await supabase.auth.signOut();
        throw new Error('This account is not in the Gravora administrator allowlist.');
      }
      document.getElementById('adminPasswordInput').value = '';
      showDashboard();
    } catch (error) {
      setLoginError(error.message || 'Administrator sign-in failed.');
    } finally {
      if (submitButton) { submitButton.disabled = false; submitButton.textContent = 'Sign in securely'; }
    }
  }

  async function handleLogout() {
    try { await window.GravoraSupabase?.getClient()?.auth.signOut(); }
    finally { allReviews = []; showLogin(); }
  }

  function updateConnectionStatusBadge(ready) {
    const badge = document.getElementById('connectionStatusPill');
    if (!badge) return;
    const active = ready && window.GravoraSupabase?.isCloudActive();
    badge.className = active ? 'connection-pill online' : 'connection-pill local';
    badge.textContent = active ? 'Supabase database verified' : 'Supabase database unavailable';
  }

  function populateProductFilterDropdown() {
    const select = document.getElementById('adminProductSelect');
    if (!select) return;

    const products = window.GRAVORA_PRODUCTS || [];
    let html = `<option value="all">All Products (${products.length})</option>`;
    products.forEach(p => {
      html += `<option value="${p.id}">${escapeHtml(p.name)}</option>`;
    });
    select.innerHTML = html;
  }

  // =========================================================================
  // DATA FETCHING & SYNCHRONIZATION
  // =========================================================================
  async function loadAllReviews() {
    const listContainer = document.getElementById('adminReviewsList');
    const setupBanner = document.getElementById('supabaseSetupBanner');
    if (listContainer) listContainer.innerHTML = '<div style="text-align:center;padding:40px;color:var(--admin-muted)">Loading reviews from Supabase?</div>';

    try {
      const supabase = await window.GravoraAdminSecurity.assert();
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;

      allReviews = await Promise.all((data || []).map(async (row) => {
        const photoPaths = Array.isArray(row.photo_urls) ? row.photo_urls : [];
        const signedUrls = await window.GravoraSupabase.signStoragePaths('review-photos', photoPaths, 3600);
        const photos = photoPaths
          .map((path, index) => ({ path, url: signedUrls[index] }))
          .filter(photo => !!photo.url);
        return {
          id: row.id,
          productId: row.product_id,
          author: row.customer_name,
          city: row.city || '',
          variant: row.variant || '',
          rating: Number(row.rating) || 0,
          headline: row.headline || '',
          comment: row.comment || '',
          photoPaths,
          photos,
          status: row.status,
          isVerified: !!row.is_verified_purchase,
          adminReply: row.admin_reply || '',
          adminReplyAt: row.admin_reply_at,
          createdAt: row.created_at,
          approvedAt: row.approved_at || null
        };
      }));

      if (setupBanner) setupBanner.style.display = 'none';
      updateConnectionStatusBadge(true);
      updateKpiStats();
      renderFilteredReviews();
      return true;
    } catch (error) {
      allReviews = [];
      if (setupBanner) {
        setupBanner.style.display = 'block';
        const reason = document.getElementById('supabaseSetupReason');
        if (reason) reason.textContent = `Supabase could not load the review queue (${error.message || 'database request failed'}). Apply the Gravora migration, then check Auth membership and RLS policies.`;
      }
      updateConnectionStatusBadge(false);
      ['statTotalReviews', 'statPendingCount', 'statApprovedCount', 'statRejectedCount', 'statCustomerPhotos', 'statAvgRating'].forEach(id => setElText(id, '?'));
      if (listContainer) listContainer.innerHTML = '<div class="empty-admin-queue"><h3>Review data is unavailable</h3><p>The dashboard did not load customer records. No local browser copy was used.</p></div>';
      console.error('[Gravora Admin] Supabase review fetch failed:', error);
      return false;
    }
  }

  // Dashboard totals are computed only from the authenticated database result.
  function updateKpiStats() {
    const pendingCount = allReviews.filter(review => review.status === 'pending').length;
    const approved = allReviews.filter(review => review.status === 'approved');
    const rejectedCount = allReviews.filter(review => review.status === 'rejected').length;
    const ratingSum = approved.reduce((sum, review) => sum + (Number(review.rating) || 0), 0);
    const average = approved.length ? (ratingSum / approved.length).toFixed(1) : 'No ratings yet';
    const approvedPhotoCount = approved.reduce((sum, review) => sum + (review.photoPaths?.length || 0), 0);

    setElText('statTotalReviews', allReviews.length);
    setElText('statPendingCount', pendingCount);
    setElText('statApprovedCount', approved.length);
    setElText('statRejectedCount', rejectedCount);
    setElText('statAvgRating', average);
    setElText('statCustomerPhotos', approvedPhotoCount);
    setElText('tabBadgePending', pendingCount);
    setElText('tabBadgeApproved', approved.length);
    setElText('tabBadgeRejected', rejectedCount);
    setElText('tabBadgeAll', allReviews.length);
    setElText('viewBadgePendingReviews', `${pendingCount} pending`);
  }

  function setElText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  // =========================================================================
  // FILTERING & RENDERING
  // =========================================================================
  window.switchAdminTab = function(tabName, btnEl) {
    currentTab = tabName;
    document.querySelectorAll('.status-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    renderFilteredReviews();
  };

  function renderFilteredReviews() {
    const container = document.getElementById('adminReviewsList');
    if (!container) return;

    let filtered = [...allReviews];

    // Status filter
    if (currentTab !== 'all') {
      filtered = filtered.filter(r => r.status === currentTab);
    }

    // Product filter
    if (filterProduct !== 'all') {
      filtered = filtered.filter(r => r.productId === filterProduct);
    }

    // Rating filter
    if (filterRating !== 'all') {
      const star = parseInt(filterRating, 10);
      filtered = filtered.filter(r => r.rating === star);
    }

    // Search query
    if (searchQuery) {
      filtered = filtered.filter(r => {
        const prod = getProductName(r.productId).toLowerCase();
        return (
          (r.author && r.author.toLowerCase().includes(searchQuery)) ||
          (r.city && r.city.toLowerCase().includes(searchQuery)) ||
          (r.headline && r.headline.toLowerCase().includes(searchQuery)) ||
          (r.comment && r.comment.toLowerCase().includes(searchQuery)) ||
          prod.includes(searchQuery)
        );
      });
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-admin-queue">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 12px; color: var(--admin-muted);">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
          <h3>No reviews found in this view</h3>
          <p>There are no ${currentTab} reviews matching your filters.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(r => {
      const prodName = getProductName(r.productId);
      const isPending = r.status === 'pending';
      const isApproved = r.status === 'approved';
      const isRejected = r.status === 'rejected';

      return `
        <article class="moderation-card is-${r.status}" id="rev_card_${r.id}">
          <!-- Top Row -->
          <div class="card-top-row">
            <div class="reviewer-meta">
              <div class="reviewer-avatar">${r.author ? escapeHtml(r.author.charAt(0).toUpperCase()) : 'G'}</div>
              <div>
                <div class="reviewer-name">${escapeHtml(r.author || 'Anonymous Buyer')}</div>
                <div class="reviewer-loc">${escapeHtml(r.city || 'India')} • Submitted ${formatDate(r.createdAt)}</div>
              </div>
            </div>

            <div class="card-status-badges">
              <span class="status-badge ${r.status}">${r.status}</span>
              ${r.isVerified ? `
                <span class="verified-buyer-badge">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Verified Buyer
                </span>
              ` : ''}
            </div>
          </div>

          <!-- Product & Variant Pill -->
          <div class="product-pill">
            <span>📦 ${escapeHtml(prodName)}</span>
            ${r.variant ? `<span>• Variant: <b>${escapeHtml(r.variant)}</b></span>` : ''}
          </div>

          <!-- Rating & Title -->
          <div class="review-rating-line">
            ${renderStarsHtml(r.rating, 18)}
            <span style="font-weight: 700; color: var(--admin-charcoal);">${r.rating}.0 / 5.0</span>
          </div>

          ${r.headline ? `<h4 class="review-headline">${escapeHtml(r.headline)}</h4>` : ''}
          ${r.comment ? `<p class="review-comment">${escapeHtml(r.comment)}</p>` : '<p style="color: var(--admin-muted); font-size: 0.8125rem; font-style: italic; margin-bottom: 12px;">(Star rating submitted without written comment)</p>'}

          <!-- Uploaded Customer Photos Preview -->
          ${r.photos && r.photos.length > 0 ? `
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--admin-muted); text-transform: uppercase; margin-bottom: 6px;">Customer Uploaded Photos (${r.photos.length})</div>
            <div class="customer-photos-admin-row">
              ${r.photos.map(photo => `
                <div class="customer-photo-item" onclick="zoomCustomerPhoto('${escapeHtml(photo.url)}')" title="Click to enlarge photo">
                  <img src="${escapeHtml(photo.url)}" alt="Customer photo" loading="lazy">
                  <button type="button" class="customer-photo-remove" onclick="event.stopPropagation(); removeReviewPhoto('${r.id}', '${escapeHtml(photo.path)}', this)">Remove photo</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <!-- Admin Official Reply Box -->
          <div class="admin-reply-section" id="replySection_${r.id}">
            <div class="reply-head">
              <span>Official Gravora Team Reply</span>
              ${r.adminReplyAt ? `<span>Replied ${formatDate(r.adminReplyAt)}</span>` : ''}
            </div>
            <textarea class="reply-textarea" id="replyInput_${r.id}" rows="2" placeholder="Write a public response as Gravora Handcrafted Team...">${escapeHtml(r.adminReply || '')}</textarea>
            <div style="text-align: right;">
              <button class="reply-btn" onclick="saveAdminReply('${r.id}', this)">Save Official Reply</button>
            </div>
          </div>

          <!-- Actions Toolbar -->
          <div class="moderation-actions-row">
            <!-- Verified Buyer Toggle -->
            <label class="verified-toggle-wrap">
              <input type="checkbox" id="verifyCheck_${r.id}" ${r.isVerified ? 'checked' : ''} onchange="toggleVerifiedBuyer('${r.id}', this.checked, this)">
              <span>Mark as Verified Buyer</span>
            </label>

            <!-- Status Buttons Group -->
            <div class="moderation-buttons-group">
              ${!isApproved ? `
                <button class="btn-approve" onclick="updateReviewStatus('${r.id}', 'approved', this)">
                  Approve Review ✓
                </button>
              ` : `
                <button class="btn-reject" onclick="updateReviewStatus('${r.id}', 'rejected', this)">
                  Revoke Approval ✕
                </button>
              `}

              ${!isRejected ? `
                <button class="btn-reject" onclick="updateReviewStatus('${r.id}', 'rejected', this)">
                  Reject ✕
                </button>
              ` : `
                <button class="btn-approve" onclick="updateReviewStatus('${r.id}', 'approved', this)">
                  Restore & Approve ✓
                </button>
              `}

              <button class="btn-delete" onclick="deleteReview('${r.id}', this)" title="Permanently delete spam review">
                Delete Spam 🗑
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // =========================================================================
  // MODERATION ACTIONS
  // =========================================================================
  async function persistReviewChanges(reviewId, changes) {
    const supabase = await window.GravoraAdminSecurity.assert();
    const { data, error } = await supabase
      .from('reviews')
      .update(changes)
      .eq('id', reviewId)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('No database review matched this review ID.');
    return data;
  }

  function setCardBusy(reviewId, button, label) {
    const card = document.getElementById(`rev_card_${reviewId}`);
    const controls = card ? Array.from(card.querySelectorAll('button, input, textarea')) : [];
    const oldButtonHtml = button?.innerHTML;
    controls.forEach(control => { control.disabled = true; });
    if (button) button.textContent = label;
    return () => {
      if (button && button.isConnected) button.innerHTML = oldButtonHtml;
      controls.forEach(control => { if (control.isConnected) control.disabled = false; });
    };
  }

  function actionError(action, error) {
    showAdminToast(`${action} failed. The database change was not confirmed: ${error.message || 'Try again.'}`);
  }

  window.updateReviewStatus = async function(reviewId, newStatus, button) {
    const review = allReviews.find(item => item.id === reviewId);
    if (!review || !['approved', 'rejected', 'pending'].includes(newStatus)) return;
    const restore = setCardBusy(reviewId, button, newStatus === 'approved' ? 'Approving?' : 'Saving?');
    try {
      const row = await persistReviewChanges(review.id, { status: newStatus });
      if (row.status !== newStatus) throw new Error('Supabase did not return the requested review status.');
      const refreshed = await loadAllReviews();
      if (!refreshed) {
        showAdminToast(`Supabase confirmed the review as ${newStatus}, but the queue refresh failed. Reload the page to verify.`);
        return;
      }
      showAdminToast(newStatus === 'approved' ? 'Review approved and confirmed in Supabase.' : `Review marked ${newStatus} in Supabase.`);
    } catch (error) {
      actionError(newStatus === 'approved' ? 'Approval' : 'Review update', error);
    } finally {
      restore();
    }
  };

  window.toggleVerifiedBuyer = async function(reviewId, isChecked, checkbox) {
    const review = allReviews.find(item => item.id === reviewId);
    if (!review) return;
    if (checkbox) checkbox.disabled = true;
    try {
      const row = await persistReviewChanges(review.id, { is_verified_purchase: !!isChecked });
      if (!!row.is_verified_purchase !== !!isChecked) throw new Error('Supabase did not confirm the verified-purchase value.');
      const refreshed = await loadAllReviews();
      if (!refreshed) showAdminToast('Verified-purchase status saved, but the dashboard refresh failed. Reload to verify.');
      else showAdminToast(isChecked ? 'Verified-purchase status saved.' : 'Verified-purchase status removed.');
    } catch (error) {
      if (checkbox) checkbox.checked = review.isVerified;
      actionError('Verified-purchase update', error);
    } finally {
      if (checkbox?.isConnected) checkbox.disabled = false;
    }
  };

  window.saveAdminReply = async function(reviewId, button) {
    const review = allReviews.find(item => item.id === reviewId);
    const textarea = document.getElementById(`replyInput_${reviewId}`);
    if (!review || !textarea) return;
    const reply = textarea.value.trim();
    const restore = setCardBusy(reviewId, button, 'Saving reply?');
    try {
      const timestamp = reply ? new Date().toISOString() : null;
      const row = await persistReviewChanges(review.id, {
        admin_reply: reply || null,
        admin_reply_at: timestamp
      });
      if ((row.admin_reply || '') !== reply) throw new Error('Supabase did not confirm the official reply.');
      const refreshed = await loadAllReviews();
      if (!refreshed) showAdminToast('Reply saved in Supabase, but the dashboard refresh failed. Reload to verify.');
      else showAdminToast('Official Gravora reply saved in Supabase.');
    } catch (error) {
      actionError('Official reply update', error);
    } finally {
      restore();
    }
  };

  window.removeReviewPhoto = async function(reviewId, photoPath, button) {
    const review = allReviews.find(item => item.id === reviewId);
    if (!review || !review.photoPaths?.includes(photoPath)) return;
    if (!confirm('Remove this photo from the customer review?')) return;
    const restore = setCardBusy(reviewId, button, 'Removing?');
    try {
      const remaining = review.photoPaths.filter(path => path !== photoPath);
      const row = await persistReviewChanges(review.id, { photo_urls: remaining });
      const savedPaths = Array.isArray(row.photo_urls) ? row.photo_urls : [];
      if (savedPaths.includes(photoPath)) throw new Error('Supabase still lists this photo on the review.');
      let cleanupFailed = false;
      if (!/^https?:\/\//i.test(photoPath) && !photoPath.startsWith('data:')) {
        const supabase = await window.GravoraAdminSecurity.assert();
        const { error } = await supabase.storage.from('review-photos').remove([photoPath]);
        cleanupFailed = !!error;
      }
      const refreshed = await loadAllReviews();
      if (!refreshed) showAdminToast('Photo removal is saved in Supabase, but the dashboard refresh failed.');
      else showAdminToast(cleanupFailed ? 'Photo removed from the review; private file cleanup needs retry.' : 'Customer photo removed and confirmed in Supabase.');
    } catch (error) {
      actionError('Photo moderation', error);
    } finally {
      restore();
    }
  };

  window.deleteReview = async function(reviewId, button) {
    if (!confirm('Are you sure you want to permanently delete this review? This action cannot be undone.')) return;
    const review = allReviews.find(item => item.id === reviewId);
    if (!review) return;
    const restore = setCardBusy(reviewId, button, 'Deleting?');
    try {
      const supabase = await window.GravoraAdminSecurity.assert();
      const { data, error } = await supabase.from('reviews').delete().eq('id', review.id).select('id').maybeSingle();
      if (error) throw error;
      if (!data || data.id !== review.id) throw new Error('Supabase did not confirm deletion of this review ID.');

      let cleanupFailed = false;
      const paths = (review.photoPaths || []).filter(path => !/^https?:\/\//i.test(path) && !path.startsWith('data:'));
      if (paths.length) {
        const { error: cleanupError } = await supabase.storage.from('review-photos').remove(paths);
        cleanupFailed = !!cleanupError;
      }
      const refreshed = await loadAllReviews();
      if (!refreshed) showAdminToast('Review deletion is confirmed in Supabase, but the dashboard refresh failed.');
      else showAdminToast(cleanupFailed ? 'Review deleted; private photo cleanup needs retry.' : 'Review deletion confirmed in Supabase.');
    } catch (error) {
      actionError('Review deletion', error);
    } finally {
      restore();
    }
  };

  // =========================================================================
  // SETTINGS & PHOTO ZOOM MODALS
  // =========================================================================
  window.zoomCustomerPhoto = function(url) {
    const modal = document.getElementById('adminZoomModal');
    const img = document.getElementById('adminZoomImg');
    if (modal && img) {
      img.src = url;
      modal.classList.add('active');
    }
  };

  window.closeAdminZoom = function() {
    const modal = document.getElementById('adminZoomModal');
    if (modal) modal.classList.remove('active');
    const img = document.getElementById('adminZoomImg');
    if (img) img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E";
  };

  // Toast Helper
  function showAdminToast(msg) {
    const toast = document.getElementById('adminToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 2500);
  }

  function getProductName(productId) {
    const products = window.GRAVORA_PRODUCTS || [];
    const prod = products.find(p => p.id === productId);
    return prod ? prod.name : productId;
  }

  function renderStarsHtml(rating, size = 16) {
    let html = `<div style="display: inline-flex; gap: 2px;">`;
    for (let i = 1; i <= 5; i++) {
      const fill = i <= rating ? '#d49a37' : '#e2d8cd';
      html += `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="${fill}"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
    }
    html += '</div>';
    return html;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(isoOrDateStr) {
    if (!isoOrDateStr) return 'Recent';
    try {
      const d = new Date(isoOrDateStr);
      if (isNaN(d.getTime())) return isoOrDateStr;
      return d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (e) {
      return isoOrDateStr;
    }
  }

  window.copySupabaseSetupSql = async function() {
    try {
      const res = await fetch('../supabase/schema.sql');
      if (!res.ok) throw new Error('Could not load supabase/schema.sql');
      const sql = await res.text();
      await navigator.clipboard.writeText(sql);
      showAdminToast('✔ Setup SQL copied! Paste & Run in Supabase SQL Editor.');
    } catch (err) {
      alert('Open supabase/schema.sql in your repository, copy all contents, and run it in your Supabase SQL Editor.');
    }
  };

  document.addEventListener('DOMContentLoaded', init);
})();

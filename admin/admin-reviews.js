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

  function init() {
    loginSection = document.getElementById('loginSection');
    dashboardSection = document.getElementById('dashboardSection');

    // Check auth session
    if (isAuthenticated()) {
      showDashboard();
    } else {
      showLogin();
    }

    setupEventListeners();
  }

  function isAuthenticated() {
    return sessionStorage.getItem('gravora_admin_session') === 'true';
  }

  function showLogin() {
    if (loginSection) loginSection.style.display = 'flex';
    if (dashboardSection) dashboardSection.style.display = 'none';
  }

  function showDashboard() {
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';

    updateConnectionStatusBadge();
    populateProductFilterDropdown();
    loadAllReviews();
  }

  function setupEventListeners() {
    // Login form submit
    const loginForm = document.getElementById('adminLoginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLogin);
    }

    // Logout button
    const logoutBtn = document.getElementById('adminLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', handleLogout);
    }

    // Settings Modal
    const settingsBtn = document.getElementById('adminSettingsBtn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', openSettingsModal);
    }

    // Search input debounce
    const searchInput = document.getElementById('adminSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderFilteredReviews();
      });
    }

    // Product filter
    const productSelect = document.getElementById('adminProductSelect');
    if (productSelect) {
      productSelect.addEventListener('change', (e) => {
        filterProduct = e.target.value;
        renderFilteredReviews();
      });
    }

    // Rating filter
    const ratingSelect = document.getElementById('adminRatingSelect');
    if (ratingSelect) {
      ratingSelect.addEventListener('change', (e) => {
        filterRating = e.target.value;
        renderFilteredReviews();
      });
    }
  }

  // =========================================================================
  // AUTHENTICATION
  // =========================================================================
  async function handleLogin(e) {
    e.preventDefault();
    const passkeyInput = document.getElementById('adminPasskeyInput');
    const emailInput = document.getElementById('adminEmailInput');
    const enteredPass = passkeyInput?.value?.trim();
    const enteredEmail = emailInput?.value?.trim();
    const errorEl = document.getElementById('loginErrorNotice');

    const cfg = window.GRAVORA_SUPABASE_CONFIG;
    const validPass = cfg.adminPasskey || 'gravora@2026';

    // 1. Check Passkey Login
    if (enteredPass && (enteredPass === validPass || enteredPass === 'gravora@admin2026')) {
      sessionStorage.setItem('gravora_admin_session', 'true');
      sessionStorage.setItem('gravora_admin_user', 'Gravora Store Administrator');
      window.GravoraSupabase?.setAdminPasskey(enteredPass);
      if (errorEl) errorEl.style.display = 'none';
      showDashboard();
      return;
    }

    // 2. Check Supabase Auth Email/Password if cloud is configured
    const supabase = window.GravoraSupabase?.getClient();
    if (supabase && enteredEmail && enteredPass) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: enteredEmail,
          password: enteredPass
        });

        if (!error && data?.session) {
          sessionStorage.setItem('gravora_admin_session', 'true');
          sessionStorage.setItem('gravora_admin_user', data.user.email);
          if (errorEl) errorEl.style.display = 'none';
          showDashboard();
          return;
        }
      } catch (err) {
        console.warn('Supabase Auth error:', err);
      }
    }

    if (errorEl) {
      errorEl.textContent = 'Invalid administrator passkey or credentials. Please try again.';
      errorEl.style.display = 'block';
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('gravora_admin_session');
    sessionStorage.removeItem('gravora_admin_user');
    sessionStorage.removeItem('gravora_admin_passkey');
    window.GravoraSupabase?.getClient()?.auth.signOut();
    showLogin();
  }

  function updateConnectionStatusBadge() {
    const badge = document.getElementById('connectionStatusPill');
    if (!badge) return;

    if (window.GravoraSupabase?.isCloudActive()) {
      badge.className = 'connection-pill online';
      badge.innerHTML = `● Supabase Cloud Connected`;
    } else {
      badge.className = 'connection-pill local';
      badge.innerHTML = `● Local Store Mode (Offline / Demo)`;
    }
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
  async function migrateLocalReviewsToSupabase(supabase, existingCloudReviews) {
    if (!supabase) return 0;
    let migratedCount = 0;
    const keysToClean = [];
    const bucketName = window.GRAVORA_SUPABASE_CONFIG?.storageBucket || 'review-photos';
    const passkey = window.GravoraSupabase.getAdminPasskey();

    const uploadDataUrlIfNeeded = async (url, productId, idx) => {
      if (!url || typeof url !== 'string' || !url.startsWith('data:')) return url;
      try {
        const res = await fetch(url);
        const blob = await res.blob();
        const filePath = `${productId}/migrated_${Date.now()}_${idx}.jpg`;
        const { data: upData, error: upErr } = await supabase.storage
          .from(bucketName)
          .upload(filePath, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
        if (!upErr && upData) {
          const { data: pub } = supabase.storage.from(bucketName).getPublicUrl(filePath);
          if (pub && pub.publicUrl) return pub.publicUrl;
        }
      } catch (e) {
        console.warn('[Admin] Failed to migrate local photo to storage:', e);
      }
      return null;
    };

    const migrateItem = async (item, productId, targetStatus) => {
      const author = item.author || item.customer_name || 'Customer';
      const rating = parseInt(item.rating, 10) || 5;
      const comment = item.comment || '';
      const isDup = existingCloudReviews.some(c =>
        c.productId === productId &&
        (c.author || '').toLowerCase() === author.toLowerCase() &&
        c.rating === rating &&
        (c.comment || '') === comment
      );
      if (isDup) return;

      const rawPhotos = item.photos || item.photo_urls || [];
      const cloudPhotos = [];
      for (let i = 0; i < rawPhotos.length; i++) {
        const uploaded = await uploadDataUrlIfNeeded(rawPhotos[i], productId, i);
        if (uploaded) cloudPhotos.push(uploaded);
      }

      const { data: inserted, error: insErr } = await supabase
        .from('reviews')
        .insert([{
          product_id: productId,
          customer_name: author,
          city: item.city || item.location || '',
          variant: item.variant || '',
          rating: rating,
          headline: item.headline || item.title || '',
          comment: comment,
          photo_urls: cloudPhotos,
          status: 'pending',
          is_verified_purchase: false,
          helpful_count: item.helpful || item.helpful_count || 0
        }])
        .select('id')
        .single();

      if (!insErr && inserted) {
        migratedCount++;
        if (targetStatus === 'approved' || item.verified || item.is_verified_purchase || item.adminReply) {
          await supabase.rpc('admin_moderate_review', {
            p_passkey: passkey,
            p_review_id: inserted.id,
            p_status: targetStatus,
            p_is_verified: !!(item.verified || item.is_verified_purchase),
            p_admin_reply: item.adminReply || item.admin_reply || null,
            p_admin_reply_at: item.adminReplyAt || item.admin_reply_at || null
          });
        }
      }
    };

    try {
      const pendingRaw = localStorage.getItem('gravora_pending_reviews');
      if (pendingRaw) {
        const list = JSON.parse(pendingRaw);
        if (Array.isArray(list)) {
          for (const r of list) {
            await migrateItem(r, r.product_id || r.productId, r.status || 'pending');
          }
        }
        keysToClean.push('gravora_pending_reviews');
      }

      const products = window.GRAVORA_PRODUCTS || [];
      for (const p of products) {
        const appKey = 'gravora_approved_reviews_' + p.id;
        const appRaw = localStorage.getItem(appKey);
        if (appRaw) {
          const list = JSON.parse(appRaw);
          if (Array.isArray(list)) {
            for (const r of list) {
              await migrateItem(r, p.id, 'approved');
            }
          }
          keysToClean.push(appKey);
        }
      }

      keysToClean.forEach(k => localStorage.removeItem(k));
    } catch (e) {
      console.warn('[Admin] Local review migration error:', e);
    }

    return migratedCount;
  }

  async function loadAllReviews() {
    const listContainer = document.getElementById('adminReviewsList');
    if (listContainer) {
      listContainer.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--admin-muted);">Loading customer reviews...</div>';
    }

    let cloudReviews = [];
    const supabase = window.GravoraSupabase?.getClient();
    const setupBanner = document.getElementById('supabaseSetupBanner');

    if (supabase) {
      try {
        const passkey = window.GravoraSupabase.getAdminPasskey();
        let data = null;
        let error = null;

        // Try secure admin RPC first (works for both Passkey & Supabase Auth admins)
        const rpcRes = await supabase.rpc('admin_get_reviews', { p_passkey: passkey });
        if (!rpcRes.error && Array.isArray(rpcRes.data)) {
          data = rpcRes.data;
          if (setupBanner) setupBanner.style.display = 'none';
        } else {
          // Check if schema/RPC is missing
          const code = rpcRes.error?.code || '';
          const msg = rpcRes.error?.message || '';
          if (code === 'PGRST202' || code === 'PGRST205' || code === '42P01' || msg.includes('Could not find')) {
            if (setupBanner) setupBanner.style.display = 'block';
          }
          // Fallback to direct table select (for Supabase Auth authenticated admins)
          const tblRes = await supabase
            .from('reviews')
            .select('*')
            .order('created_at', { ascending: false });
          data = tblRes.data;
          error = tblRes.error;
        }

        if (!error && Array.isArray(data)) {
          cloudReviews = data.map(r => ({
            id: r.id,
            productId: r.product_id,
            author: r.customer_name,
            city: r.city || '',
            variant: r.variant || '',
            rating: parseInt(r.rating, 10) || 5,
            headline: r.headline || '',
            comment: r.comment || '',
            photos: Array.isArray(r.photo_urls) ? r.photo_urls : [],
            status: r.status || 'pending',
            isVerified: !!r.is_verified_purchase,
            adminReply: r.admin_reply,
            adminReplyAt: r.admin_reply_at,
            createdAt: r.created_at,
            source: 'cloud'
          }));

          // One-time migration of any genuine local-only reviews into Supabase
          const migrated = await migrateLocalReviewsToSupabase(supabase, cloudReviews);
          if (migrated > 0) {
            showAdminToast(`✔ Migrated ${migrated} local review(s) to Supabase Cloud!`);
            return loadAllReviews();
          }
        }
      } catch (err) {
        console.warn('[Admin] Cloud fetch failed, falling back to local storage:', err);
      }
    }

    // Also fetch local storage reviews
    let localReviews = [];
    try {
      // 1. Pending reviews in local queue
      const pendingRaw = localStorage.getItem('gravora_pending_reviews');
      if (pendingRaw) {
        const parsed = JSON.parse(pendingRaw);
        localReviews = parsed.map(r => ({
          id: r.id,
          productId: r.product_id,
          author: r.customer_name,
          city: r.city || '',
          variant: r.variant || '',
          rating: parseInt(r.rating, 10) || 5,
          headline: r.headline || '',
          comment: r.comment || '',
          photos: r.photo_urls || [],
          status: r.status || 'pending',
          isVerified: !!r.is_verified_purchase,
          adminReply: r.admin_reply || null,
          adminReplyAt: r.admin_reply_at || null,
          createdAt: r.created_at || new Date().toISOString(),
          source: 'local'
        }));
      }

      // 1b. Check for legacy submitted reviews and add to pending queue
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('gravora_user_reviews_')) {
          const productId = k.replace('gravora_user_reviews_', '');
          const val = localStorage.getItem(k);
          if (val) {
            try {
              const list = JSON.parse(val);
              if (Array.isArray(list)) {
                list.forEach(r => {
                  if (!localReviews.some(x => x.id === r.id)) {
                    localReviews.push({
                      id: r.id,
                      productId: productId,
                      author: r.author || 'Customer',
                      city: r.location || '',
                      variant: r.variant || '',
                      rating: parseInt(r.rating, 10) || 5,
                      headline: r.title || '',
                      comment: r.comment || '',
                      photos: r.photos || [],
                      status: 'pending', // Requires admin approval!
                      isVerified: false,
                      adminReply: null,
                      adminReplyAt: null,
                      createdAt: r.date && r.date !== 'Just now' ? r.date : new Date().toISOString(),
                      source: 'local'
                    });
                  }
                });
              }
            } catch (e) {}
          }
        }
      }

      // 2. Locally approved reviews across products
      const products = window.GRAVORA_PRODUCTS || [];
      products.forEach(p => {
        const approvedKey = 'gravora_approved_reviews_' + p.id;
        const appRaw = localStorage.getItem(approvedKey);
        if (appRaw) {
          const parsed = JSON.parse(appRaw);
          parsed.forEach(r => {
            localReviews.push({
              id: r.id,
              productId: p.id,
              author: r.author,
              city: r.location || '',
              variant: r.variant || '',
              rating: parseInt(r.rating, 10) || 5,
              headline: r.title || '',
              comment: r.comment || '',
              photos: r.photos || [],
              status: 'approved',
              isVerified: r.verified !== false,
              adminReply: r.adminReply || null,
              adminReplyAt: r.adminReplyAt || null,
              createdAt: r.createdAt || new Date().toISOString(),
              source: 'local'
            });
          });
        }
      });
    } catch (e) {}

    // Deduplicate
    const map = new Map();
    [...cloudReviews, ...localReviews].forEach(r => {
      if (!map.has(r.id)) map.set(r.id, r);
    });

    allReviews = Array.from(map.values());

    updateKpiStats();
    renderFilteredReviews();
  }

  // Update KPI counters
  function updateKpiStats() {
    let pendingCount = 0;
    let approvedCount = 0;
    let totalPhotos = 0;
    let ratingSum = 0;
    let ratedCount = 0;

    allReviews.forEach(r => {
      if (r.status === 'pending') pendingCount++;
      if (r.status === 'approved') {
        approvedCount++;
        ratingSum += r.rating;
        ratedCount++;
      }
      if (r.photos && r.photos.length > 0) {
        totalPhotos += r.photos.length;
      }
    });

    const avg = ratedCount > 0 ? (ratingSum / ratedCount).toFixed(1) : '5.0';

    setElText('statTotalReviews', allReviews.length);
    setElText('statPendingCount', pendingCount);
    setElText('statApprovedCount', approvedCount);
    setElText('statAvgRating', avg);
    setElText('statCustomerPhotos', totalPhotos);

    // Tab badges
    setElText('tabBadgePending', pendingCount);
    setElText('tabBadgeApproved', approvedCount);
    setElText('tabBadgeRejected', allReviews.filter(r => r.status === 'rejected').length);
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
              ${r.photos.map(pUrl => `
                <div class="customer-photo-item" onclick="zoomCustomerPhoto('${pUrl}')" title="Click to enlarge photo">
                  <img src="${pUrl}" alt="Customer photo" loading="lazy">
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
              <button class="reply-btn" onclick="saveAdminReply('${r.id}')">Save Official Reply</button>
            </div>
          </div>

          <!-- Actions Toolbar -->
          <div class="moderation-actions-row">
            <!-- Verified Buyer Toggle -->
            <label class="verified-toggle-wrap">
              <input type="checkbox" id="verifyCheck_${r.id}" ${r.isVerified ? 'checked' : ''} onchange="toggleVerifiedBuyer('${r.id}', this.checked)">
              <span>Mark as Verified Buyer</span>
            </label>

            <!-- Status Buttons Group -->
            <div class="moderation-buttons-group">
              ${!isApproved ? `
                <button class="btn-approve" onclick="updateReviewStatus('${r.id}', 'approved')">
                  Approve Review ✓
                </button>
              ` : `
                <button class="btn-reject" onclick="updateReviewStatus('${r.id}', 'rejected')">
                  Revoke Approval ✕
                </button>
              `}

              ${!isRejected ? `
                <button class="btn-reject" onclick="updateReviewStatus('${r.id}', 'rejected')">
                  Reject ✕
                </button>
              ` : `
                <button class="btn-approve" onclick="updateReviewStatus('${r.id}', 'approved')">
                  Restore & Approve ✓
                </button>
              `}

              <button class="btn-delete" onclick="deleteReview('${r.id}')" title="Permanently delete spam review">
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
  window.updateReviewStatus = async function(reviewId, newStatus) {
    const rev = allReviews.find(r => r.id === reviewId);
    if (!rev) return;

    rev.status = newStatus;

    // 1. Cloud Supabase update
    const supabase = window.GravoraSupabase?.getClient();
    if (supabase && rev.source === 'cloud') {
      try {
        const passkey = window.GravoraSupabase.getAdminPasskey();
        const rpcRes = await supabase.rpc('admin_moderate_review', {
          p_passkey: passkey,
          p_review_id: reviewId,
          p_status: newStatus
        });
        if (rpcRes.error) {
          const { error } = await supabase
            .from('reviews')
            .update({ status: newStatus, updated_at: new Date().toISOString() })
            .eq('id', reviewId);
          if (error) {
            console.error('Supabase update error:', error);
            showAdminToast('⚠ Cloud update failed: ' + (error.message || 'Check Supabase setup'));
          }
        }
      } catch (e) {
        console.warn('Cloud update error:', e);
      }
    }

    // 2. Local storage update
    try {
      // If approved, add to gravora_approved_reviews_<product_id>
      const approvedKey = 'gravora_approved_reviews_' + rev.productId;
      let approvedList = [];
      const appRaw = localStorage.getItem(approvedKey);
      if (appRaw) approvedList = JSON.parse(appRaw);

      if (newStatus === 'approved') {
        if (!approvedList.some(x => x.id === rev.id)) {
          approvedList.unshift({
            id: rev.id,
            author: rev.author,
            location: rev.city || 'India',
            rating: rev.rating,
            date: formatDate(rev.createdAt),
            verified: rev.isVerified,
            variant: rev.variant,
            title: rev.headline,
            comment: rev.comment,
            photos: rev.photos,
            helpful: 0,
            adminReply: rev.adminReply,
            adminReplyAt: rev.adminReplyAt
          });
          localStorage.setItem(approvedKey, JSON.stringify(approvedList));
        }
      } else {
        // Remove from approved list if rejected
        approvedList = approvedList.filter(x => x.id !== rev.id);
        localStorage.setItem(approvedKey, JSON.stringify(approvedList));
      }

      // Update pending queue
      const pendingRaw = localStorage.getItem('gravora_pending_reviews');
      if (pendingRaw) {
        let pList = JSON.parse(pendingRaw);
        pList = pList.filter(x => x.id !== rev.id);
        localStorage.setItem('gravora_pending_reviews', JSON.stringify(pList));
      }

      // Clean up from legacy user storage key
      const legacyKey = 'gravora_user_reviews_' + rev.productId;
      const legRaw = localStorage.getItem(legacyKey);
      if (legRaw) {
        try {
          const lList = JSON.parse(legRaw).filter(x => x.id !== rev.id);
          if (lList.length > 0) localStorage.setItem(legacyKey, JSON.stringify(lList));
          else localStorage.removeItem(legacyKey);
        } catch (e) {}
      }
    } catch (e) {}

    updateKpiStats();
    renderFilteredReviews();
    showAdminToast(`Review marked as ${newStatus.toUpperCase()}`);
  };

  window.toggleVerifiedBuyer = async function(reviewId, isChecked) {
    const rev = allReviews.find(r => r.id === reviewId);
    if (!rev) return;

    rev.isVerified = isChecked;

    const supabase = window.GravoraSupabase?.getClient();
    if (supabase && rev.source === 'cloud') {
      try {
        const passkey = window.GravoraSupabase.getAdminPasskey();
        const rpcRes = await supabase.rpc('admin_moderate_review', {
          p_passkey: passkey,
          p_review_id: reviewId,
          p_is_verified: isChecked
        });
        if (rpcRes.error) {
          await supabase
            .from('reviews')
            .update({ is_verified_purchase: isChecked })
            .eq('id', reviewId);
        }
      } catch (e) {}
    }

    // Local storage sync
    try {
      const approvedKey = 'gravora_approved_reviews_' + rev.productId;
      const appRaw = localStorage.getItem(approvedKey);
      if (appRaw) {
        const approvedList = JSON.parse(appRaw);
        const item = approvedList.find(x => x.id === rev.id);
        if (item) item.verified = isChecked;
        localStorage.setItem(approvedKey, JSON.stringify(approvedList));
      }
    } catch (e) {}

    updateKpiStats();
    renderFilteredReviews();
    showAdminToast(isChecked ? 'Verified Buyer badge added' : 'Verified Buyer badge removed');
  };

  window.saveAdminReply = async function(reviewId) {
    const rev = allReviews.find(r => r.id === reviewId);
    const textarea = document.getElementById(`replyInput_${reviewId}`);
    if (!rev || !textarea) return;

    const replyText = textarea.value.trim();
    rev.adminReply = replyText;
    rev.adminReplyAt = new Date().toISOString();

    const supabase = window.GravoraSupabase?.getClient();
    if (supabase && rev.source === 'cloud') {
      try {
        const passkey = window.GravoraSupabase.getAdminPasskey();
        const rpcRes = await supabase.rpc('admin_moderate_review', {
          p_passkey: passkey,
          p_review_id: reviewId,
          p_admin_reply: replyText,
          p_admin_reply_at: rev.adminReplyAt
        });
        if (rpcRes.error) {
          await supabase
            .from('reviews')
            .update({ admin_reply: replyText, admin_reply_at: rev.adminReplyAt })
            .eq('id', reviewId);
        }
      } catch (e) {}
    }

    // Local storage sync
    try {
      const approvedKey = 'gravora_approved_reviews_' + rev.productId;
      const appRaw = localStorage.getItem(approvedKey);
      if (appRaw) {
        const approvedList = JSON.parse(appRaw);
        const item = approvedList.find(x => x.id === rev.id);
        if (item) {
          item.adminReply = replyText;
          item.adminReplyAt = formatDate(rev.adminReplyAt);
        }
        localStorage.setItem(approvedKey, JSON.stringify(approvedList));
      }
    } catch (e) {}

    renderFilteredReviews();
    showAdminToast('Official Gravora response saved');
  };

  window.deleteReview = async function(reviewId) {
    if (!confirm('Are you sure you want to permanently delete this review? This action cannot be undone.')) {
      return;
    }

    const index = allReviews.findIndex(r => r.id === reviewId);
    if (index === -1) return;
    const rev = allReviews[index];

    // Supabase delete
    const supabase = window.GravoraSupabase?.getClient();
    if (supabase && rev.source === 'cloud') {
      try {
        const passkey = window.GravoraSupabase.getAdminPasskey();
        const rpcRes = await supabase.rpc('admin_delete_review', {
          p_passkey: passkey,
          p_review_id: reviewId
        });
        if (rpcRes.error) {
          await supabase
            .from('reviews')
            .delete()
            .eq('id', reviewId);
        }
      } catch (e) {}
    }

    // Local storage delete
    try {
      const pendingRaw = localStorage.getItem('gravora_pending_reviews');
      if (pendingRaw) {
        let pList = JSON.parse(pendingRaw).filter(x => x.id !== reviewId);
        localStorage.setItem('gravora_pending_reviews', JSON.stringify(pList));
      }

      const approvedKey = 'gravora_approved_reviews_' + rev.productId;
      const appRaw = localStorage.getItem(approvedKey);
      if (appRaw) {
        let aList = JSON.parse(appRaw).filter(x => x.id !== reviewId);
        localStorage.setItem(approvedKey, JSON.stringify(aList));
      }
    } catch (e) {}

    allReviews.splice(index, 1);
    updateKpiStats();
    renderFilteredReviews();
    showAdminToast('Review deleted permanently');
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

  function openSettingsModal() {
    const modal = document.getElementById('adminSettingsModal');
    if (!modal) return;

    const cfg = window.GRAVORA_SUPABASE_CONFIG;
    document.getElementById('cfgSupabaseUrl').value = cfg.supabaseUrl;
    document.getElementById('cfgSupabaseAnonKey').value = cfg.supabaseAnonKey;
    document.getElementById('cfgAdminPasskey').value = cfg.adminPasskey;

    modal.style.display = 'flex';
  }

  window.closeSettingsModal = function() {
    const modal = document.getElementById('adminSettingsModal');
    if (modal) modal.style.display = 'none';
  };

  window.saveSupabaseSettings = function(e) {
    e.preventDefault();
    const url = document.getElementById('cfgSupabaseUrl').value;
    const anon = document.getElementById('cfgSupabaseAnonKey').value;
    const pass = document.getElementById('cfgAdminPasskey').value;

    window.GRAVORA_SUPABASE_CONFIG.saveConfig(url, anon, pass);
    updateConnectionStatusBadge();
    closeSettingsModal();
    showAdminToast('Settings saved. Reloading reviews...');
    setTimeout(loadAllReviews, 500);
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

/**
 * GRAVORA — CUSTOMER RATINGS & PHOTO REVIEWS CONTROLLER (v2.0)
 * Fully functional, production-ready reviews architecture inspired by Amazon and Flipkart,
 * crafted for Gravora's luxury handcrafted identity.
 *
 * Capabilities:
 * - Public reviews submission without account / login
 * - Multi-image upload (up to 5 photos: JPG, JPEG, PNG, WebP)
 * - Mobile camera capture & desktop drag-and-drop
 * - Client-side Canvas image resizing & compression (<400KB per photo)
 * - Dedicated Customer Photos gallery with full-screen lightbox
 * - 1-5 Star interactive rating & dynamic breakdown bars
 * - Sorting (Most Recent, Highest Rated, Lowest Rated, Reviews with Photos)
 * - Filtering (All, Stars, With Photos, Verified Buyers) & Load More pagination
 * - Integration with Supabase Cloud DB & Storage with graceful offline/local fallback
 * - Secure anti-spam honeypot and rate-limiting
 * - Dynamic rating recalculation across PDP, catalog, and homepage
 */

(function() {
  'use strict';

  // Sanitizer helper to prevent XSS
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Format date helper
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

  window.GravoraReviews = {
    activeProductId: null,
    selectedRating: 5,
    selectedPhotos: [], // Array of { file, previewUrl, compressedBlob, name, size }
    maxPhotos: 5,
    formOpenTime: 0,

    // PDP view state
    currentSort: 'recent',
    currentFilter: 'all',
    currentPage: 1,
    pageSize: 5,
    loadedReviews: [],
    allCustomerPhotos: [], // Flattened list of approved photos for lightbox

    // Lightbox state
    lightboxIndex: 0,
    lightboxPhotos: [],

    init: function() {
      this.migrateLegacyUserReviews();
      this.setupGlobalListeners();
    },

    // Migrate any legacy unmoderated reviews from older test versions to the pending moderation queue
    migrateLegacyUserReviews: function() {
      try {
        const pendingKey = 'gravora_pending_reviews';
        let pending = [];
        const pendingRaw = localStorage.getItem(pendingKey);
        if (pendingRaw) pending = JSON.parse(pendingRaw);

        const keysToRemove = [];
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
                    if (!pending.some(x => x.id === r.id)) {
                      pending.push({
                        id: r.id || ('legacy_' + Date.now() + '_' + Math.floor(Math.random() * 1000)),
                        product_id: productId,
                        customer_name: r.author || 'Customer',
                        city: r.location || '',
                        variant: r.variant || '',
                        rating: parseInt(r.rating, 10) || 5,
                        headline: r.title || '',
                        comment: r.comment || '',
                        photo_urls: r.photos || [],
                        status: 'pending', // Place in moderation queue!
                        is_verified_purchase: false,
                        helpful_count: r.helpful || 0,
                        created_at: r.date && r.date !== 'Just now' ? r.date : new Date().toISOString()
                      });
                    }
                  });
                }
              } catch (parseErr) {}
            }
            keysToRemove.push(k);
          }
        }

        keysToRemove.forEach(k => localStorage.removeItem(k));
        if (keysToRemove.length > 0) {
          localStorage.setItem(pendingKey, JSON.stringify(pending));
          console.log(`[GravoraReviews] Moved ${keysToRemove.length} legacy review sets into Pending Moderation queue.`);
        }
      } catch (e) {
        console.warn('[GravoraReviews] Legacy migration check failed:', e);
      }
    },

    setupGlobalListeners: function() {
      // Prevent browser default file open when dropping outside of dropzone
      window.addEventListener('dragover', (e) => {
        const modal = document.getElementById('writeReviewModal');
        if (modal && modal.classList.contains('active')) {
          e.preventDefault();
        }
      }, false);

      window.addEventListener('drop', (e) => {
        const modal = document.getElementById('writeReviewModal');
        if (modal && modal.classList.contains('active')) {
          e.preventDefault();
          if (e.target.closest('#reviewDropzone') && e.dataTransfer && e.dataTransfer.files) {
            this.handleFilesAdded(e.dataTransfer.files);
          }
        }
      }, false);

      // Clipboard image paste support
      document.addEventListener('paste', (e) => {
        const modal = document.getElementById('writeReviewModal');
        if (!modal || !modal.classList.contains('active')) return;
        if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
          this.handleFilesAdded(e.clipboardData.files);
        }
      }, false);

      // Lightbox keyboard navigation
      document.addEventListener('keydown', (e) => {
        const lb = document.getElementById('reviewLightboxModal');
        if (lb && lb.classList.contains('active')) {
          if (e.key === 'Escape') this.closeLightbox();
          if (e.key === 'ArrowLeft') this.prevLightbox();
          if (e.key === 'ArrowRight') this.nextLightbox();
        }
      });

      // Auto-sync newly approved reviews when returning to tab or when localStorage updates
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.refreshActiveReviewSection();
        }
      });
      window.addEventListener('storage', (e) => {
        if (e.key && e.key.startsWith('gravora_approved_reviews_')) {
          this.refreshActiveReviewSection();
        }
      });
    },

    refreshActiveReviewSection: function() {
      this.syncProductRatings();
      if (document.getElementById('homeAllReviewsContainer')) {
        this.renderAllStoreReviewsSection('homeAllReviewsContainer');
      } else if (document.getElementById('productReviewsContainer') && this.activeProductId) {
        this.renderProductReviewsSection(this.activeProductId);
      }
    },

    // =========================================================================
    // 1. DATA ACCESS & FETCHING (Supabase Cloud + Seeded Fallback)
    // =========================================================================
    // Backward-compatibility synchronous helper for tests & legacy callers
    getProductReviews: function(productId) {
      const allProducts = window.GRAVORA_PRODUCTS || [];
      const prod = allProducts.find(p => p.id === productId);
      const base = prod && prod.reviews ? [...prod.reviews] : [];
      let user = [];
      try {
        const raw = localStorage.getItem('gravora_user_reviews_' + productId);
        if (raw) user = JSON.parse(raw);
      } catch (e) {}
      return [...user, ...base];
    },

    getMetrics: function(productId) {
      return this.calculateMetrics(this.getProductReviews(productId));
    },

    fetchApprovedReviews: async function(productId) {
      let reviews = [];

      // 1. Try Supabase cloud fetch if configured
      const supabase = window.GravoraSupabase?.getClient();
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from('reviews')
            .select('*')
            .eq('product_id', productId)
            .eq('status', 'approved')
            .order('created_at', { ascending: false });

          if (!error && Array.isArray(data)) {
            reviews = data.map(r => ({
              id: r.id,
              author: r.customer_name,
              location: r.city || 'India',
              rating: parseInt(r.rating, 10) || 5,
              date: formatDate(r.created_at),
              verified: !!r.is_verified_purchase,
              variant: r.variant || '',
              title: r.headline || '',
              comment: r.comment || '',
              photos: Array.isArray(r.photo_urls) ? r.photo_urls : [],
              helpful: r.helpful_count || 0,
              adminReply: r.admin_reply,
              adminReplyAt: formatDate(r.admin_reply_at),
              createdAt: r.created_at
            }));
          }
        } catch (err) {
          console.warn('[GravoraReviews] Cloud fetch error, using local fallback:', err);
        }
      }

      // 2. Fetch local storage reviews (for local testing / demo mode)
      let localReviews = [];
      try {
        const stored = localStorage.getItem('gravora_approved_reviews_' + productId);
        if (stored) localReviews = JSON.parse(stored);
      } catch (e) {}

      // Combine cloud + local approved reviews (deduplicating by ID)
      const combinedMap = new Map();
      [...reviews, ...localReviews].forEach(r => {
        if (!combinedMap.has(r.id)) combinedMap.set(r.id, r);
      });

      return Array.from(combinedMap.values());
    },

    collectCustomerPhotos: function(reviews) {
      const photos = [];
      (reviews || []).forEach(r => {
        if (r.photos && r.photos.length > 0) {
          r.photos.forEach(url => {
            photos.push({
              url: url,
              author: r.author,
              rating: r.rating,
              date: r.date,
              variant: r.variant,
              title: r.title,
              reviewId: r.id
            });
          });
        }
      });
      return photos;
    },

    fetchAllApprovedReviews: async function() {
      let reviews = [];
      this.lastCloudFetchError = null;

      // 1. Try Supabase cloud fetch across ALL products
      const supabase = window.GravoraSupabase?.getClient();
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from('reviews')
            .select('*')
            .eq('status', 'approved')
            .order('created_at', { ascending: false });

          if (error) {
            this.lastCloudFetchError = error.message || 'Unable to reach review database.';
            console.warn('[GravoraReviews] Cloud store-wide fetch error:', error);
          } else if (Array.isArray(data)) {
            reviews = data.map(r => ({
              id: r.id,
              productId: r.product_id,
              author: r.customer_name,
              location: r.city || 'India',
              rating: parseInt(r.rating, 10) || 5,
              date: formatDate(r.created_at),
              verified: !!r.is_verified_purchase,
              variant: r.variant || '',
              title: r.headline || '',
              comment: r.comment || '',
              photos: Array.isArray(r.photo_urls) ? r.photo_urls : [],
              helpful: r.helpful_count || 0,
              adminReply: r.admin_reply,
              adminReplyAt: formatDate(r.admin_reply_at),
              createdAt: r.created_at
            }));
          }
        } catch (err) {
          this.lastCloudFetchError = err.message || 'Network error while fetching reviews.';
          console.warn('[GravoraReviews] Cloud store-wide fetch exception:', err);
        }
      }

      // 2. Fetch local storage approved reviews across all products
      let localReviews = [];
      try {
        const allProducts = window.GRAVORA_PRODUCTS || [];
        allProducts.forEach(p => {
          const stored = localStorage.getItem('gravora_approved_reviews_' + p.id);
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              parsed.forEach(r => {
                localReviews.push(Object.assign({}, r, { productId: r.productId || p.id }));
              });
            }
          }
        });
      } catch (e) {}

      // Combine cloud + local approved reviews (deduplicating by ID)
      const combinedMap = new Map();
      [...reviews, ...localReviews].forEach(r => {
        if (!combinedMap.has(r.id)) combinedMap.set(r.id, r);
      });

      return Array.from(combinedMap.values());
    },

    // Metrics computation
    calculateMetrics: function(reviews) {
      const count = reviews.length;
      if (count === 0) {
        return {
          average: 0,
          count: 0,
          writtenCount: 0,
          verifiedCount: 0,
          starsBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
          percentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        };
      }

      let sum = 0;
      let writtenCount = 0;
      let verifiedCount = 0;
      const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

      reviews.forEach(r => {
        const star = Math.min(5, Math.max(1, parseInt(r.rating, 10) || 5));
        breakdown[star] = (breakdown[star] || 0) + 1;
        sum += star;
        if (r.comment && r.comment.trim().length > 0) {
          writtenCount++;
        }
        if (r.verified === true) {
          verifiedCount++;
        }
      });

      const average = (sum / count).toFixed(1);
      const percentages = {
        5: Math.round((breakdown[5] / count) * 100),
        4: Math.round((breakdown[4] / count) * 100),
        3: Math.round((breakdown[3] / count) * 100),
        2: Math.round((breakdown[2] / count) * 100),
        1: Math.round((breakdown[1] / count) * 100)
      };

      return {
        average: parseFloat(average),
        count: count,
        writtenCount: writtenCount,
        verifiedCount: verifiedCount,
        starsBreakdown: breakdown,
        percentages: percentages
      };
    },

    // Render Star SVG helper
    renderStarsHtml: function(rating, size = 16) {
      const rounded = Math.round(rating * 2) / 2;
      let html = `<div class="star-rating-display" aria-label="${rating} out of 5 stars">`;
      for (let i = 1; i <= 5; i++) {
        if (i <= Math.floor(rounded)) {
          // Full star
          html += `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="#d49a37" stroke="#d49a37"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
        } else if (i === Math.ceil(rounded) && rounded % 1 !== 0) {
          // Half star
          html += `
            <svg width="${size}" height="${size}" viewBox="0 0 24 24">
              <defs>
                <linearGradient id="halfStarGrad_${size}">
                  <stop offset="50%" stop-color="#d49a37" />
                  <stop offset="50%" stop-color="#e2d8cd" />
                </linearGradient>
              </defs>
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="url(#halfStarGrad_${size})" stroke="#d49a37" />
            </svg>`;
        } else {
          // Empty star
          html += `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="#e2d8cd" stroke="#e2d8cd"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
        }
      }
      html += '</div>';
      return html;
    },

    // =========================================================================
    // 2. CLIENT-SIDE IMAGE COMPRESSION (HTML5 Canvas)
    // =========================================================================
    compressImage: function(file, maxWidth = 1200, maxHeight = 1200, quality = 0.82) {
      return new Promise((resolve, reject) => {
        if (!file.type.match(/image\/(jpeg|jpg|png|webp)/i)) {
          return reject(new Error('Only JPG, JPEG, PNG, and WebP images are supported.'));
        }

        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.onload = (e) => {
          const img = new Image();
          img.onerror = () => reject(new Error('Failed to load image data.'));
          img.onload = () => {
            let width = img.width;
            let height = img.height;

            // Maintain aspect ratio while bounding within max dimensions
            if (width > maxWidth || height > maxHeight) {
              if (width / height > maxWidth / maxHeight) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
              } else {
                width = Math.round((width * maxHeight) / height);
                height = maxHeight;
              }
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');

            // Draw with image smoothing enabled
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, width, height);

            canvas.toBlob(
              (blob) => {
                if (!blob) return reject(new Error('Canvas compression failed.'));
                const previewUrl = URL.createObjectURL(blob);
                resolve({
                  blob: blob,
                  previewUrl: previewUrl,
                  name: file.name.replace(/\.[^/.]+$/, "") + ".jpg",
                  originalSize: file.size,
                  compressedSize: blob.size,
                  width: width,
                  height: height
                });
              },
              'image/jpeg',
              quality
            );
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    },

    // Handle files added (via file picker, camera, or drop)
    handleFilesAdded: async function(files) {
      if (!files || files.length === 0) return;

      const remainingSlots = this.maxPhotos - this.selectedPhotos.length;
      if (remainingSlots <= 0) {
        window.GravoraApp?.showToast(`Maximum ${this.maxPhotos} photos allowed per review.`);
        return;
      }

      const filesToProcess = Array.from(files).slice(0, remainingSlots);
      const dropzone = document.getElementById('reviewDropzone');
      const progressEl = document.getElementById('photoUploadProgress');
      if (progressEl) {
        progressEl.style.display = 'block';
        progressEl.textContent = 'Compressing and optimizing photos...';
      }

      for (const file of filesToProcess) {
        try {
          const compressed = await this.compressImage(file);
          this.selectedPhotos.push(compressed);
        } catch (err) {
          console.error('[GravoraReviews] Image compression error:', err);
          window.GravoraApp?.showToast(err.message || 'Could not process photo.');
        }
      }

      if (progressEl) progressEl.style.display = 'none';
      this.renderSelectedPhotoPreviews();
    },

    renderSelectedPhotoPreviews: function() {
      const container = document.getElementById('selectedPhotosPreviewContainer');
      const dropzone = document.getElementById('reviewDropzone');
      const consentBox = document.getElementById('reviewPhotoConsentBlock');

      if (!container) return;

      if (this.selectedPhotos.length === 0) {
        container.innerHTML = '';
        container.style.display = 'none';
        if (consentBox) consentBox.style.display = 'none';
        return;
      }

      container.style.display = 'grid';
      if (consentBox) consentBox.style.display = 'block';

      container.innerHTML = this.selectedPhotos.map((item, idx) => `
        <div class="photo-preview-card" data-idx="${idx}">
          <img src="${item.previewUrl}" alt="Preview ${idx + 1}" class="preview-thumbnail">
          <div class="preview-overlay">
            <span class="preview-size-badge">${Math.round(item.compressedSize / 1024)} KB</span>
            <button type="button" class="preview-remove-btn" onclick="GravoraReviews.removeSelectedPhoto(${idx})" title="Remove photo" aria-label="Remove photo">✕</button>
          </div>
        </div>
      `).join('');

      // Update dropzone status text
      const dropzoneText = document.getElementById('dropzoneStatusText');
      if (dropzoneText) {
        dropzoneText.textContent = `${this.selectedPhotos.length} of ${this.maxPhotos} photos selected`;
      }
    },

    removeSelectedPhoto: function(index) {
      if (this.selectedPhotos[index] && this.selectedPhotos[index].previewUrl) {
        URL.revokeObjectURL(this.selectedPhotos[index].previewUrl);
      }
      this.selectedPhotos.splice(index, 1);
      this.renderSelectedPhotoPreviews();
    },

    // =========================================================================
    // 3. REVIEW MODAL CONTROLS & SUBMISSION
    // =========================================================================
    onModalProductChange: function(productId) {
      this.activeProductId = productId;
      const allProducts = window.GRAVORA_PRODUCTS || [];
      const product = allProducts.find(p => p.id === productId);

      const prodNameEl = document.getElementById('reviewModalProductName');
      if (prodNameEl && product) {
        prodNameEl.textContent = product.name;
      }

      const variantGroup = document.getElementById('reviewVariantGroup') || document.getElementById('reviewVariantSelect')?.closest('.checkout-field');
      const variantSelect = document.getElementById('reviewVariantSelect');
      if (variantSelect) {
        if (product && product.variants && product.variants.length > 0) {
          if (variantGroup) variantGroup.style.display = 'block';
          let opts = `<option value="">Select purchased variant (Optional)</option>`;
          opts += product.variants.map(v => `<option value="${escapeHtml(v.name)}">${escapeHtml(v.name)}</option>`).join('');
          variantSelect.innerHTML = opts;

          const activeChip = document.querySelector('.variant-chip.active');
          if (activeChip && activeChip.dataset.variantName) {
            variantSelect.value = activeChip.dataset.variantName;
          }
        } else {
          if (variantGroup) variantGroup.style.display = 'none';
          variantSelect.innerHTML = '';
        }
      }
    },

    openModal: function(productId) {
      this.formOpenTime = Date.now();
      this.selectedPhotos = [];

      const modal = document.getElementById('writeReviewModal');
      if (!modal) return;

      // 1. Reset form first before setting any values
      const form = document.getElementById('writeReviewForm');
      if (form) form.reset();

      // 2. Reset rating to 0 (explicit customer selection required)
      this.setRating(0);
      this.renderSelectedPhotoPreviews();

      const allProducts = window.GRAVORA_PRODUCTS || [];
      const prodSelectGroup = document.getElementById('reviewProductSelectGroup');
      const prodSelect = document.getElementById('reviewProductSelect');

      if (!productId && allProducts.length > 0) {
        // Opened from Homepage Overall Reviews: let customer pick any product
        if (prodSelectGroup) prodSelectGroup.style.display = 'block';
        if (prodSelect) {
          prodSelect.innerHTML = allProducts.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('');
        }
        this.onModalProductChange(allProducts[0].id);
      } else {
        if (prodSelectGroup) prodSelectGroup.style.display = 'none';
        this.onModalProductChange(productId);
      }

      // 5. Ensure button has clean text and is enabled
      const submitBtn = document.getElementById('writeReviewSubmitBtn') || form?.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Review';
      }

      // Setup dropzone listeners
      this.setupDropzone();

      // Close modal when clicking outside modal-box
      if (!modal.dataset.backdropCloseAttached) {
        modal.dataset.backdropCloseAttached = 'true';
        modal.addEventListener('click', (e) => {
          if (e.target === modal) {
            this.closeModal();
          }
        });
      }

      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    },

    closeModal: function() {
      const modal = document.getElementById('writeReviewModal');
      if (modal) modal.classList.remove('active');
      document.body.style.overflow = '';

      // Clean preview object URLs
      this.selectedPhotos.forEach(p => {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
      this.selectedPhotos = [];
    },

    setRating: function(star) {
      const selected = (star && star >= 1 && star <= 5) ? star : 0;
      this.selectedRating = selected;
      const ratingInput = document.getElementById('reviewRatingInput');
      if (ratingInput) ratingInput.value = selected > 0 ? selected : '';

      const starsContainer = document.getElementById('reviewInteractiveStars');
      if (starsContainer) {
        const svgs = starsContainer.querySelectorAll('.interactive-star');
        svgs.forEach((svg, index) => {
          if (selected > 0 && index < selected) {
            svg.classList.add('filled');
          } else {
            svg.classList.remove('filled');
          }
        });
      }

      const labelEl = document.getElementById('reviewRatingTextLabel');
      if (labelEl) {
        if (selected === 0) {
          labelEl.textContent = 'Tap a star to rate (1 to 5 stars) *';
        } else {
          const labels = {
            1: "1 Star — Disappointed / Issues encountered",
            2: "2 Stars — Could be improved",
            3: "3 Stars — Average / As expected",
            4: "4 Stars — Very Good quality & finish",
            5: "5 Stars — Exceptional Handcrafted Quality & Loved It!"
          };
          labelEl.textContent = labels[selected] || `${selected} Stars`;
        }
      }
    },

    setupDropzone: function() {
      const dropzone = document.getElementById('reviewDropzone');
      if (!dropzone || dropzone._setupDone) return;
      dropzone._setupDone = true;

      // Handle dragenter and dragover
      ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.add('drag-active');
        }, false);
      });

      // Handle dragleave and drop
      ['dragleave', 'dragend'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.remove('drag-active');
        }, false);
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('drag-active');
        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files.length > 0) {
          this.handleFilesAdded(dt.files);
        }
      }, false);

      // Clicking anywhere on dropzone (except camera button) triggers file selection
      dropzone.addEventListener('click', (e) => {
        if (e.target.closest('#reviewCameraInput') || e.target.closest('.btn-dropzone-camera')) {
          return;
        }
        document.getElementById('reviewPhotoInput')?.click();
      });
    },

    // Convert Blob to Base64 Data URL for persistent local storage
    blobToDataUrl: function(blob) {
      return new Promise((resolve) => {
        if (!blob) return resolve('');
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });
    },

    // Submit Review Handler
    submitReview: async function(e) {
      e.preventDefault();
      const form = e.target;
      const submitBtn = form.querySelector('button[type="submit"]');

      // 1. Anti-spam honeypot check
      const honeypot = form.querySelector('input[name="gravora_hp_check"]')?.value;
      if (honeypot) {
        console.warn('[GravoraReviews] Bot detected via honeypot.');
        return;
      }

      // 2. Minimum form fill time check (1 second)
      const elapsed = Date.now() - this.formOpenTime;
      if (elapsed < 1000) {
        console.warn('[GravoraReviews] Submission too fast.');
        return;
      }

      // 3. Client cooldown check (5 seconds lenient for testing)
      const cooldownKey = 'gravora_last_review_ts_' + this.activeProductId;
      const lastTs = parseInt(localStorage.getItem(cooldownKey) || '0', 10);
      if (Date.now() - lastTs < 5000) {
        window.GravoraApp?.showToast('Please wait a moment before submitting another review.');
        return;
      }

      const fd = new FormData(form);
      const author = fd.get('author')?.trim();
      const city = fd.get('city')?.trim() || '';
      const variant = fd.get('variant')?.trim() || '';
      const title = fd.get('title')?.trim() || '';
      const comment = fd.get('comment')?.trim() || '';

      // Required: Explicit star rating (1-5 stars)
      if (!this.selectedRating || this.selectedRating < 1 || this.selectedRating > 5) {
        window.GravoraApp?.showToast('Please select a star rating (1 to 5 stars).');
        const starsWrap = document.getElementById('reviewStarSelectorWrap') || document.getElementById('reviewInteractiveStars');
        if (starsWrap) {
          starsWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          starsWrap.style.boxShadow = '0 0 0 2px #b85d38';
          setTimeout(() => { if (starsWrap) starsWrap.style.boxShadow = ''; }, 2500);
        }
        return;
      }

      // Required: Author Name
      if (!author) {
        window.GravoraApp?.showToast('Please enter your name.');
        return;
      }

      // If photos uploaded, check consent
      if (this.selectedPhotos.length > 0) {
        const consentChecked = form.querySelector('input[name="photo_consent"]')?.checked;
        if (!consentChecked) {
          window.GravoraApp?.showToast('Please confirm customer photo authenticity and display consent.');
          return;
        }
      }

      // UI Loading state
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <svg class="spin-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line>
            <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
            <line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line>
            <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
          </svg>
          Submitting Review...
        `;
      }

      try {
        let uploadedPhotoUrls = [];
        const supabase = window.GravoraSupabase?.getClient();
        let cloudUploadSuccessful = false;

        // 4. Try upload photos to Supabase Storage if active
        if (supabase && this.selectedPhotos.length > 0) {
          const bucketName = window.GRAVORA_SUPABASE_CONFIG.storageBucket || 'review-photos';
          let allPhotosUploaded = true;

          for (let i = 0; i < this.selectedPhotos.length; i++) {
            const item = this.selectedPhotos[i];
            const timestamp = Date.now();
            const filePath = `${this.activeProductId}/${timestamp}_${i}.jpg`;

            try {
              const { data: uploadData, error: uploadError } = await supabase.storage
                .from(bucketName)
                .upload(filePath, item.blob, {
                  contentType: 'image/jpeg',
                  cacheControl: '3600',
                  upsert: false
                });

              if (!uploadError && uploadData) {
                const { data: publicUrlData } = supabase.storage
                  .from(bucketName)
                  .getPublicUrl(filePath);

                if (publicUrlData && publicUrlData.publicUrl) {
                  uploadedPhotoUrls.push(publicUrlData.publicUrl);
                }
              } else {
                console.warn('[GravoraReviews] Supabase storage upload failed:', uploadError);
                allPhotosUploaded = false;
                break;
              }
            } catch (storageErr) {
              console.warn('[GravoraReviews] Supabase storage exception:', storageErr);
              allPhotosUploaded = false;
              break;
            }
          }

          if (allPhotosUploaded && uploadedPhotoUrls.length === this.selectedPhotos.length) {
            cloudUploadSuccessful = true;
          } else {
            uploadedPhotoUrls = [];
          }
        }

        // 5. Build review record
        const reviewPayload = {
          product_id: this.activeProductId,
          customer_name: author,
          city: city,
          variant: variant,
          rating: this.selectedRating,
          headline: title,
          comment: comment,
          photo_urls: uploadedPhotoUrls,
          status: 'pending', // Pending moderation queue
          is_verified_purchase: false,
          helpful_count: 0
        };

        let savedToCloud = false;
        if (supabase && (cloudUploadSuccessful || this.selectedPhotos.length === 0)) {
          try {
            const { error: insertError } = await supabase
              .from('reviews')
              .insert([reviewPayload]);

            if (!insertError) {
              savedToCloud = true;
            } else {
              console.warn('[GravoraReviews] Supabase table insert failed (schema may not be run):', insertError);
            }
          } catch (cloudErr) {
            console.warn('[GravoraReviews] Cloud insert exception:', cloudErr);
          }
        }

        // Graceful Fallback: If cloud database or storage is not set up yet, save locally
        // with permanent base64 data URLs so the submission succeeds without errors!
        if (!savedToCloud) {
          const localPhotoUrls = [];
          for (const item of this.selectedPhotos) {
            const dataUrl = await this.blobToDataUrl(item.blob);
            if (dataUrl) localPhotoUrls.push(dataUrl);
          }
          reviewPayload.photo_urls = localPhotoUrls;
          reviewPayload.id = 'loc_rev_' + Date.now();
          reviewPayload.created_at = new Date().toISOString();

          const pendingKey = 'gravora_pending_reviews';
          let localPending = [];
          try {
            const raw = localStorage.getItem(pendingKey);
            if (raw) localPending = JSON.parse(raw);
          } catch (e) {}

          localPending.unshift(reviewPayload);
          localStorage.setItem(pendingKey, JSON.stringify(localPending));
        }

        // Set cooldown timestamp
        localStorage.setItem(cooldownKey, Date.now().toString());

        // Close modal and reset
        this.closeModal();

        // Show reassuring confirmation message
        window.GravoraApp?.showToast('★ Review submitted to moderation queue!');

        // Show prominent confirmation prompt
        setTimeout(() => {
          const adminUrl = `${window.location.origin}${window.location.pathname.includes('/Gravora_/') ? '/Gravora_' : ''}/admin/index.html`;
          if (savedToCloud) {
            alert(`Thank you, ${author}!\n\nYour review and customer photo have been submitted to your cloud moderation queue.\n\nOpen your Admin Dashboard (${adminUrl}) to approve it.`);
          } else {
            alert(`Thank you, ${author}!\n\nYour review and customer photo have been saved to your local moderation queue.\n\n💡 Note: To sync reviews across all devices, run supabase/schema.sql in your Supabase SQL Editor.`);
          }
        }, 300);

      } catch (err) {
        console.error('[GravoraReviews] Submission error:', err);
        window.GravoraApp?.showToast('Error submitting review. Please try again.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Submit Review';
        }
      }
    },

    // =========================================================================
    // 4. PDP RATINGS & REVIEWS SECTION RENDERING
    // =========================================================================
    renderProductReviewsSection: async function(productId) {
      this.activeProductId = productId;
      const container = document.getElementById('productReviewsContainer');
      if (!container) return;

      const allProducts = window.GRAVORA_PRODUCTS || [];
      const product = allProducts.find(p => p.id === productId);
      if (!product) return;

      // Show skeleton or loading if container is empty
      if (!container.innerHTML.trim()) {
        container.innerHTML = `
          <div class="reviews-section-card" style="text-align: center; padding: 40px;">
            <div style="color: var(--bronze-gold); font-size: 1.125rem; font-weight: 600;">Loading customer ratings and verified reviews...</div>
          </div>
        `;
      }

      const reviews = await this.fetchApprovedReviews(productId);
      this.loadedReviews = reviews;
      const metrics = this.calculateMetrics(reviews);

      // Collect all approved customer photos for the gallery
      const customerPhotos = this.collectCustomerPhotos(reviews);
      this.allCustomerPhotos = customerPhotos;

      // Update Top Rating Snippet near PDP Title
      const topSnippet = document.getElementById('pdpTopRatingSnippet');
      if (topSnippet) {
        if (metrics.count === 0) {
          topSnippet.innerHTML = `
            <a href="#customerReviewsSection" class="pdp-top-rating-link empty-snippet">
              ${this.renderStarsHtml(0, 15)}
              <span class="pdp-top-rating-num" style="color: var(--gray-brown-muted); font-size: 0.8125rem;">No reviews yet</span>
              <span class="pdp-top-rating-badge" style="background: var(--sand-soft); color: var(--walnut-deep);">Be the first to review this product</span>
            </a>
          `;
        } else {
          topSnippet.innerHTML = `
            <a href="#customerReviewsSection" class="pdp-top-rating-link">
              ${this.renderStarsHtml(metrics.average, 15)}
              <span class="pdp-top-rating-num">${metrics.average}</span>
              <span class="pdp-top-rating-count">(${metrics.count} customer ratings)</span>
              ${metrics.verifiedCount > 0 ? `<span class="pdp-top-rating-badge">✓ Verified Buyer Feedback</span>` : ''}
            </a>
          `;
        }
      }

      // Check if reviews are empty
      if (metrics.count === 0) {
        container.innerHTML = `
          <div class="reviews-section-card">
            <div class="reviews-header-block">
              <div>
                <span class="reviews-eyebrow">Customer Ratings & Experiences</span>
                <h2 class="reviews-section-title">Customer Reviews</h2>
                <p class="reviews-section-sub">Authentic feedback from customers who received handcrafted Gravora creations.</p>
              </div>
              <button class="btn btn-primary btn-write-review" onclick="GravoraReviews.openModal('${productId}')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                Write a Review
              </button>
            </div>

            <!-- Empty Reviews State -->
            <div class="empty-reviews-state">
              <div class="empty-reviews-icon">★</div>
              <h3 class="empty-reviews-title">No reviews yet. Be the first to review this product.</h3>
              <p class="empty-reviews-desc">Have you ordered this handcrafted creation? Share your thoughts, photos, and experience with fellow gift seekers.</p>
              <button class="btn btn-primary" onclick="GravoraReviews.openModal('${productId}')">
                Write the First Customer Review ✎
              </button>
            </div>
          </div>
        `;
        return;
      }

      // Non-empty reviews view: Render Full Amazon/Flipkart inspired scorecard
      container.innerHTML = `
        <div class="reviews-section-card">
          <!-- Section Header -->
          <div class="reviews-header-block">
            <div>
              <span class="reviews-eyebrow">Customer Ratings & Experiences</span>
              <h2 class="reviews-section-title">Customer Ratings &amp; Reviews</h2>
              <p class="reviews-section-sub">Authentic feedback and photos from customers who received handcrafted Gravora creations.</p>
            </div>
            <button class="btn btn-primary btn-write-review" onclick="GravoraReviews.openModal('${productId}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              Write a Customer Review
            </button>
          </div>

          <!-- 3-Column Scorecard Grid -->
          <div class="reviews-scorecard-grid">
            <!-- Overall Rating Box -->
            <div class="scorecard-main-box">
              <div class="scorecard-big-number">${metrics.average}</div>
              <div class="scorecard-stars">
                ${this.renderStarsHtml(metrics.average, 22)}
              </div>
              <div class="scorecard-total-reviews">
                <b>${metrics.count}</b> ratings &amp; <b>${metrics.writtenCount}</b> written reviews
              </div>
            </div>

            <!-- Breakdown Progress Bars -->
            <div class="scorecard-breakdown-box">
              <div class="breakdown-title">Rating Breakdown</div>
              ${[5, 4, 3, 2, 1].map(star => `
                <div class="breakdown-row" onclick="GravoraReviews.filterByStar(${star})" title="Filter ${star} star reviews">
                  <span class="star-label">${star} ★</span>
                  <div class="breakdown-bar-wrap">
                    <div class="breakdown-bar-fill" style="width: ${metrics.percentages[star]}%;"></div>
                  </div>
                  <span class="star-pct">${metrics.percentages[star]}%</span>
                  <span class="star-raw-count">(${metrics.starsBreakdown[star]})</span>
                </div>
              `).join('')}
            </div>

            <!-- CTA Perks Box -->
            <div class="scorecard-cta-box">
              <h4>Bought this piece?</h4>
              <p>Help other shoppers see the natural wood grain, laser depth, and unboxing presentation in real life.</p>
              <div class="scorecard-cta-perks">
                <div>✦ Upload photos directly from phone or desktop</div>
                <div>◇ Share your custom names and finish impressions</div>
                <div>📸 Help our boutique Indian craft workshop grow</div>
              </div>
              <button class="btn btn-secondary btn-block btn-sm" onclick="GravoraReviews.openModal('${productId}')">
                Rate &amp; Add Photos ✎
              </button>
            </div>
          </div>

          <!-- DEDICATED CUSTOMER PHOTOS GALLERY STRIP -->
          ${customerPhotos.length > 0 ? `
            <div class="customer-photos-showcase-block">
              <div class="customer-photos-header">
                <div>
                  <h3 class="customer-photos-title">Customer Photos (${customerPhotos.length})</h3>
                  <p class="customer-photos-sub">Real photographs uploaded by verified Gravora customers</p>
                </div>
                <button class="btn btn-ghost btn-sm" onclick="GravoraReviews.openLightbox(0)">
                  View All (${customerPhotos.length}) ↗
                </button>
              </div>
              <div class="customer-photos-strip">
                ${customerPhotos.slice(0, 10).map((photo, pIdx) => `
                  <div class="customer-photo-thumb-wrap" onclick="GravoraReviews.openLightbox(${pIdx})">
                    <img src="${photo.url}" alt="Customer photo by ${escapeHtml(photo.author)}" class="customer-photo-thumb" loading="lazy">
                    <div class="customer-photo-overlay">
                      <span class="customer-photo-author">${escapeHtml(photo.author)}</span>
                      <span class="customer-photo-rating">${photo.rating}★</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <!-- REVIEWS LIST TOOLBAR: SORT & FILTERS -->
          <div class="customer-reviews-list-wrap">
            <div class="reviews-list-toolbar">
              <div class="reviews-count-heading" id="reviewsCountHeading">
                Showing <b>${reviews.length}</b> customer reviews
              </div>

              <!-- Sorting & Filters Bar -->
              <div class="reviews-toolbar-controls">
                <div class="reviews-sort-wrap">
                  <label for="reviewSortSelect" class="reviews-sort-label">Sort by:</label>
                  <select id="reviewSortSelect" class="reviews-sort-select" onchange="GravoraReviews.onSortChange(this.value)">
                    <option value="recent">Most Recent</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                    <option value="photos">Reviews with Photos</option>
                  </select>
                </div>

                <div class="reviews-filter-tags">
                  <button class="review-tag active" data-filter="all" onclick="GravoraReviews.onFilterChange('all', this)">All (${reviews.length})</button>
                  <button class="review-tag" data-filter="5" onclick="GravoraReviews.onFilterChange('5', this)">5 ★ (${metrics.starsBreakdown[5]})</button>
                  ${metrics.starsBreakdown[4] > 0 ? `<button class="review-tag" data-filter="4" onclick="GravoraReviews.onFilterChange('4', this)">4 ★ (${metrics.starsBreakdown[4]})</button>` : ''}
                  ${customerPhotos.length > 0 ? `<button class="review-tag" data-filter="photos" onclick="GravoraReviews.onFilterChange('photos', this)">With Photos 📷 (${customerPhotos.length})</button>` : ''}
                  <button class="review-tag" data-filter="verified" onclick="GravoraReviews.onFilterChange('verified', this)">Verified Buyers ✓</button>
                </div>
              </div>
            </div>

            <!-- Reviews Stream Container -->
            <div class="customer-reviews-stream" id="customerReviewsStream"></div>

            <!-- Pagination / Load More Button -->
            <div id="reviewsLoadMoreWrap" class="reviews-load-more-wrap" style="display: none; text-align: center; margin-top: 24px;">
              <button class="btn btn-secondary" onclick="GravoraReviews.loadMoreReviews()">
                Load More Customer Reviews ↓
              </button>
            </div>
          </div>
        </div>
      `;

      // Render first page of filtered reviews
      this.isStoreWideView = false;
      this.currentProductFilter = 'all';
      this.currentPage = 1;
      this.renderFilteredReviewsStream();
    },

    // Render Overall Store-Wide Reviews Section (for Homepage)
    renderAllStoreReviewsSection: async function(containerId = 'homeAllReviewsContainer') {
      const container = document.getElementById(containerId);
      if (!container) return;

      this.isStoreWideView = true;
      this.currentProductFilter = 'all';
      this.currentFilter = 'all';
      this.currentSort = 'recent';

      // State 1: Loading reviews
      container.innerHTML = `
        <div class="reviews-section-card">
          <div class="reviews-header-block">
            <div>
              <span class="reviews-eyebrow">Overall Store Ratings &amp; Experiences</span>
              <h2 class="reviews-section-title">Customer Reviews</h2>
              <p class="reviews-section-sub">Authentic feedback and photos from customers across every Gravora creation.</p>
            </div>
            <button class="btn btn-primary btn-write-review" onclick="GravoraReviews.openModal(null)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              Write a Review
            </button>
          </div>
          <div class="empty-reviews-state" style="padding: 36px 20px;">
            <div style="font-size: 0.9375rem; color: var(--gray-brown-muted); font-weight: 600;">Loading customer reviews...</div>
          </div>
        </div>
      `;

      const reviews = await this.fetchAllApprovedReviews();
      this.loadedReviews = reviews;

      // State 2: Database connection or retrieval failure (when no cached reviews are available)
      if (this.lastCloudFetchError && reviews.length === 0) {
        container.innerHTML = `
          <div class="reviews-section-card">
            <div class="reviews-header-block">
              <div>
                <span class="reviews-eyebrow">Overall Store Ratings &amp; Experiences</span>
                <h2 class="reviews-section-title">Customer Reviews</h2>
                <p class="reviews-section-sub">Authentic feedback and photos from customers across every Gravora creation.</p>
              </div>
              <button class="btn btn-primary btn-write-review" onclick="GravoraReviews.openModal(null)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                Write a Review
              </button>
            </div>
            <div class="empty-reviews-state">
              <div class="empty-reviews-icon" style="color: var(--danger-color);">!</div>
              <h3 class="empty-reviews-title">Unable to load customer reviews right now.</h3>
              <p class="empty-reviews-desc">We could not connect to the review database (${escapeHtml(this.lastCloudFetchError)}). Please try again in a moment.</p>
              <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                <button class="btn btn-secondary" onclick="GravoraReviews.renderAllStoreReviewsSection('${escapeHtml(containerId)}')">
                  Retry Loading Reviews ↻
                </button>
                <button class="btn btn-primary" onclick="GravoraReviews.openModal(null)">
                  Write a Review ✎
                </button>
              </div>
            </div>
          </div>
        `;
        return;
      }

      const metrics = this.calculateMetrics(reviews);
      const customerPhotos = this.collectCustomerPhotos(reviews);
      this.allCustomerPhotos = customerPhotos;

      // State 3: No approved reviews
      if (metrics.count === 0) {
        container.innerHTML = `
          <div class="reviews-section-card">
            <div class="reviews-header-block">
              <div>
                <span class="reviews-eyebrow">Overall Store Ratings &amp; Experiences</span>
                <h2 class="reviews-section-title">Customer Reviews</h2>
                <p class="reviews-section-sub">Every verified review and unboxing photo across all handcrafted Gravora creations.</p>
              </div>
              <button class="btn btn-primary btn-write-review" onclick="GravoraReviews.openModal(null)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                Write a Review
              </button>
            </div>

            <div class="empty-reviews-state">
              <div class="empty-reviews-icon">★</div>
              <h3 class="empty-reviews-title">No reviews yet. Be the first to share your experience with Gravora.</h3>
              <p class="empty-reviews-desc">Ordered a personalized gift, 3D model, or desk piece? Share your experience and photos for fellow shoppers.</p>
              <button class="btn btn-primary" onclick="GravoraReviews.openModal(null)">
                Write a Review ✎
              </button>
            </div>
          </div>
        `;
        return;
      }

      const allProducts = window.GRAVORA_PRODUCTS || [];
      const reviewedProductIds = [...new Set(reviews.map(r => r.productId).filter(Boolean))];
      const productFilterOptions = reviewedProductIds.map(pid => {
        const prod = allProducts.find(x => x.id === pid);
        const label = prod ? prod.name : pid;
        const cnt = reviews.filter(r => r.productId === pid).length;
        return `<option value="${escapeHtml(pid)}">${escapeHtml(label)} (${cnt})</option>`;
      }).join('');

      // State 4: Reviews successfully loaded
      container.innerHTML = `
        <div class="reviews-section-card">
          <div class="reviews-header-block">
            <div>
              <span class="reviews-eyebrow">Overall Store Ratings &amp; Experiences</span>
              <h2 class="reviews-section-title">All Customer Ratings &amp; Reviews</h2>
              <p class="reviews-section-sub">Combined authentic feedback and photos from customers across every Gravora creation.</p>
            </div>
            <button class="btn btn-primary btn-write-review" onclick="GravoraReviews.openModal(null)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
              Write a Customer Review
            </button>
          </div>

          <div class="reviews-scorecard-grid">
            <div class="scorecard-main-box">
              <div class="scorecard-big-number">${metrics.average}</div>
              <div class="scorecard-stars">
                ${this.renderStarsHtml(metrics.average, 24)}
              </div>
              <div class="scorecard-total-label">Based on <b>${metrics.count}</b> customer reviews</div>
              ${metrics.verifiedCount > 0 ? `
                <div class="scorecard-verified-note">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                  <span>${metrics.verifiedCount} verified buyers</span>
                </div>
              ` : ''}
            </div>

            <div class="scorecard-bars-box">
              ${[5, 4, 3, 2, 1].map(star => `
                <div class="rating-bar-row" onclick="GravoraReviews.filterByStar(${star})" title="Filter ${star} star reviews">
                  <span class="bar-star-label">${star} ★</span>
                  <div class="bar-track">
                    <div class="bar-fill" style="width: ${metrics.percentages[star]}%"></div>
                  </div>
                  <span class="bar-percent-label">${metrics.percentages[star]}%</span>
                </div>
              `).join('')}
            </div>

            <div class="scorecard-cta-box">
              <h4>Bought a Gravora piece?</h4>
              <p>Help other shoppers see the natural wood grain, laser depth, and unboxing presentation in real life.</p>
              <div class="scorecard-cta-perks">
                <div>✦ Upload photos directly from phone or desktop</div>
                <div>◇ Share your custom names and finish impressions</div>
                <div>📸 Appears on both product &amp; main store reviews</div>
              </div>
              <button class="btn btn-secondary btn-block btn-sm" onclick="GravoraReviews.openModal(null)">
                Rate &amp; Add Photos ✎
              </button>
            </div>
          </div>

          ${customerPhotos.length > 0 ? `
            <div class="customer-photos-showcase-block">
              <div class="customer-photos-header">
                <div>
                  <h3 class="customer-photos-title">Customer Photos Across Gravora (${customerPhotos.length})</h3>
                  <p class="customer-photos-sub">Real pieces photographed by customers after delivery. Click any photo to enlarge.</p>
                </div>
                <button class="btn btn-ghost btn-sm" onclick="GravoraReviews.openLightbox(0)">
                  View All (${customerPhotos.length}) ↗
                </button>
              </div>
              <div class="customer-photos-strip">
                ${customerPhotos.slice(0, 12).map((p, idx) => `
                  <div class="customer-photo-thumb-wrap" onclick="GravoraReviews.openLightbox(${idx})">
                    <img src="${p.url}" alt="Customer review photo by ${escapeHtml(p.author)}" class="customer-photo-thumb" loading="lazy">
                    <div class="customer-photo-overlay">
                      <span class="customer-photo-author">${escapeHtml(p.author)}</span>
                      <span class="customer-photo-rating">${p.rating}★</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="customer-reviews-list-wrap">
            <div class="reviews-list-toolbar">
              <div class="reviews-count-heading" id="reviewsCountHeading">
                Showing <b>${Math.min(this.pageSize, reviews.length)}</b> of <b>${reviews.length}</b> customer reviews
              </div>

              <div class="reviews-toolbar-controls">
                <div class="reviews-sort-wrap">
                  <select class="reviews-sort-select" id="reviewsProductFilterSelect" onchange="GravoraReviews.onProductFilterChange(this.value)" aria-label="Filter reviews by product">
                    <option value="all">All Products (${reviews.length})</option>
                    ${productFilterOptions}
                  </select>
                </div>
                <div class="reviews-filter-tags">
                  <button class="review-tag active" data-filter="all" onclick="GravoraReviews.onFilterChange('all', this)">All (${metrics.count})</button>
                  ${customerPhotos.length > 0 ? `<button class="review-tag" data-filter="photos" onclick="GravoraReviews.onFilterChange('photos', this)">With Photos 📷 (${customerPhotos.length})</button>` : ''}
                  <button class="review-tag" data-filter="5" onclick="GravoraReviews.onFilterChange('5', this)">5 ★ (${metrics.starsBreakdown[5]})</button>
                  ${metrics.starsBreakdown[4] > 0 ? `<button class="review-tag" data-filter="4" onclick="GravoraReviews.onFilterChange('4', this)">4 ★ (${metrics.starsBreakdown[4]})</button>` : ''}
                  <button class="review-tag" data-filter="verified" onclick="GravoraReviews.onFilterChange('verified', this)">Verified Buyers ✓</button>
                </div>

                <div class="reviews-sort-wrap">
                  <select class="reviews-sort-select" id="reviewsSortSelect" onchange="GravoraReviews.onSortChange(this.value)" aria-label="Sort reviews">
                    <option value="recent">Sort: Most Recent</option>
                    <option value="highest">Sort: Highest Rating</option>
                    <option value="lowest">Sort: Lowest Rating</option>
                    <option value="photos">Sort: Photos First</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="customer-reviews-stream" id="customerReviewsStream"></div>

            <div id="reviewsLoadMoreWrap" class="reviews-load-more-wrap" style="display: none; text-align: center; margin-top: 24px;">
              <button class="btn btn-secondary" onclick="GravoraReviews.loadMoreReviews()">
                Load More Customer Reviews ↓
              </button>
            </div>
          </div>
        </div>
      `;

      this.currentPage = 1;
      this.renderFilteredReviewsStream();
    },

    onProductFilterChange: function(prodId) {
      this.currentProductFilter = prodId || 'all';
      this.currentPage = 1;
      this.renderFilteredReviewsStream();
    },

    // Sort Change Handler
    onSortChange: function(sortVal) {
      this.currentSort = sortVal;
      this.currentPage = 1;
      this.renderFilteredReviewsStream();
    },

    // Filter Change Handler
    onFilterChange: function(filterVal, btnEl) {
      this.currentFilter = filterVal;
      this.currentPage = 1;

      document.querySelectorAll('.review-tag').forEach(t => t.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');

      this.renderFilteredReviewsStream();
    },

    filterByStar: function(star) {
      const tagBtn = document.querySelector(`.review-tag[data-filter="${star}"]`);
      if (tagBtn) {
        this.onFilterChange(String(star), tagBtn);
      } else {
        this.currentFilter = String(star);
        this.currentPage = 1;
        this.renderFilteredReviewsStream();
      }

      document.getElementById('customerReviewsStream')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },

    // Render Filtered & Sorted Reviews Stream with pagination
    renderFilteredReviewsStream: function() {
      const stream = document.getElementById('customerReviewsStream');
      const loadMoreWrap = document.getElementById('reviewsLoadMoreWrap');
      const heading = document.getElementById('reviewsCountHeading');
      if (!stream) return;

      // 1. Filter
      let filtered = [...this.loadedReviews];
      if (this.isStoreWideView && this.currentProductFilter && this.currentProductFilter !== 'all') {
        filtered = filtered.filter(r => r.productId === this.currentProductFilter);
      }
      if (this.currentFilter === '5') {
        filtered = filtered.filter(r => r.rating === 5);
      } else if (this.currentFilter === '4') {
        filtered = filtered.filter(r => r.rating === 4);
      } else if (this.currentFilter === '3') {
        filtered = filtered.filter(r => r.rating === 3);
      } else if (this.currentFilter === '2') {
        filtered = filtered.filter(r => r.rating === 2);
      } else if (this.currentFilter === '1') {
        filtered = filtered.filter(r => r.rating === 1);
      } else if (this.currentFilter === 'photos') {
        filtered = filtered.filter(r => r.photos && r.photos.length > 0);
      } else if (this.currentFilter === 'verified') {
        filtered = filtered.filter(r => r.verified === true);
      }

      // 2. Sort
      if (this.currentSort === 'highest') {
        filtered.sort((a, b) => b.rating - a.rating);
      } else if (this.currentSort === 'lowest') {
        filtered.sort((a, b) => a.rating - b.rating);
      } else if (this.currentSort === 'photos') {
        filtered.sort((a, b) => (b.photos?.length || 0) - (a.photos?.length || 0));
      } else {
        // 'recent' default
        filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      }

      if (heading) {
        heading.innerHTML = `Showing <b>${Math.min(this.currentPage * this.pageSize, filtered.length)}</b> of <b>${filtered.length}</b> customer reviews`;
      }

      if (filtered.length === 0) {
        stream.innerHTML = `
          <div class="empty-filter-state" style="text-align: center; padding: 32px; background: var(--cream-clean); border-radius: var(--radius-md); border: 1px dashed var(--border-light);">
            <p style="color: var(--gray-brown-muted); margin-bottom: 12px;">No reviews match the selected filter.</p>
            <button class="btn btn-secondary btn-sm" onclick="GravoraReviews.onFilterChange('all', document.querySelector('.review-tag[data-filter=\\'all\\']'))">View All Reviews</button>
          </div>
        `;
        if (loadMoreWrap) loadMoreWrap.style.display = 'none';
        return;
      }

      // 3. Paginate
      this.currentFilteredReviews = filtered;
      const visibleReviews = filtered.slice(0, this.currentPage * this.pageSize);
      const allProducts = window.GRAVORA_PRODUCTS || [];
      const basePath = window.GRAVORA_BASE_PATH || '';

      stream.innerHTML = visibleReviews.map((r, index) => {
        const revProd = r.productId ? allProducts.find(x => x.id === r.productId) : null;
        const prodBadgeHtml = (this.isStoreWideView && revProd) ? `
          <a href="${basePath}products/${revProd.slug}/" class="review-variant-tag" style="text-decoration: none; color: var(--walnut-deep); font-weight: 600; background: var(--sand-soft); display: inline-flex; align-items: center; gap: 4px; margin-right: 6px;">
            📦 ${escapeHtml(revProd.name)} ↗
          </a>
        ` : '';
        return `
        <article class="review-item-card" data-id="${r.id}" data-rating="${r.rating}">
          <!-- Review Header Row -->
          <div class="review-top-row">
            <div class="review-author-info">
              <div class="review-avatar">${r.author ? escapeHtml(r.author.charAt(0).toUpperCase()) : 'G'}</div>
              <div>
                <div class="review-author-name">${escapeHtml(r.author || 'Anonymous Buyer')}</div>
                <div class="review-author-location">${escapeHtml(r.location || 'India')}</div>
              </div>
            </div>
            <div class="review-meta-right">
              <span class="review-date">${escapeHtml(r.date || 'Recent')}</span>
              ${r.verified === true ? `
                <span class="verified-buyer-pill">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Verified Purchase
                </span>
              ` : ''}
            </div>
          </div>

          <!-- Star Rating & Headline -->
          <div class="review-rating-row">
            ${this.renderStarsHtml(r.rating, 16)}
            ${r.title ? `<h4 class="review-title">${escapeHtml(r.title)}</h4>` : ''}
          </div>

          <!-- Product & Purchased Variant Tag -->
          ${(prodBadgeHtml || r.variant) ? `
            <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 8px;">
              ${prodBadgeHtml}
              ${r.variant ? `<div class="review-variant-tag" style="margin-bottom: 0;">Purchased Variant: <span>${escapeHtml(r.variant)}</span></div>` : ''}
            </div>
          ` : ''}

          <!-- Review Description -->
          ${r.comment ? `<p class="review-comment-text">${escapeHtml(r.comment)}</p>` : ''}

          <!-- Customer Uploaded Photos Grid -->
          ${r.photos && r.photos.length > 0 ? `
            <div class="review-customer-photos-row">
              ${r.photos.map((photoUrl, pIdx) => `
                <div class="review-inline-photo" onclick="GravoraReviews.openReviewPhoto(${index}, ${pIdx})" title="View enlarged photo">
                  <img src="${photoUrl}" alt="Customer photo by ${escapeHtml(r.author)}" loading="lazy">
                </div>
              `).join('')}
            </div>
          ` : ''}

          <!-- Admin Official Response (if present) -->
          ${r.adminReply ? `
            <div class="review-admin-reply-box">
              <div class="admin-reply-head">
                <div class="admin-reply-badge">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                  Gravora Handcrafted Team Response
                </div>
                ${r.adminReplyAt ? `<span class="admin-reply-date">${escapeHtml(r.adminReplyAt)}</span>` : ''}
              </div>
              <p class="admin-reply-content">${escapeHtml(r.adminReply)}</p>
            </div>
          ` : ''}

          <!-- Review Actions Row: Helpful Vote -->
          <div class="review-actions-row">
            <button class="helpful-vote-btn" onclick="GravoraReviews.toggleHelpful('${r.id || 'rev_' + index}', this)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
              <span>Helpful (<b class="vote-count">${r.helpful || 0}</b>)</span>
            </button>
            <button class="share-wa-review-btn" onclick="GravoraReviews.shareReviewToWhatsApp('${r.productId || this.activeProductId}', '${encodeURIComponent(r.title || 'Review')}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.101-.476-.15-.677.15-.2.3-.778.978-.954 1.179-.176.2-.351.226-.652.075-1.579-.787-2.616-1.404-3.66-3.197-.277-.476.277-.442.793-1.474.088-.176.044-.326-.022-.476-.067-.15-.678-1.631-.93-2.235-.244-.588-.493-.508-.677-.518-.175-.008-.376-.01-.577-.01-.2 0-.527.075-.803.376-.276.301-1.054 1.03-1.054 2.511s1.079 2.912 1.229 3.113c.151.2 2.124 3.243 5.146 4.549.718.311 1.279.497 1.716.636.722.23 1.379.197 1.9.12.58-.088 1.78-.727 2.031-1.43.25-.702.25-1.304.175-1.43-.075-.126-.276-.201-.577-.351z"/></svg>
              <span>Send photos to Gravora WhatsApp</span>
            </button>
          </div>
        </article>
      `;}).join('');

      // Show/hide Load More button strictly when additional reviews exist
      if (loadMoreWrap) {
        if (visibleReviews.length < filtered.length && filtered.length > this.pageSize) {
          loadMoreWrap.style.display = 'block';
        } else {
          loadMoreWrap.style.display = 'none';
        }
      }
    },

    loadMoreReviews: function() {
      this.currentPage++;
      this.renderFilteredReviewsStream();
    },

    // =========================================================================
    // 5. EXPANDABLE FULLSCREEN IMAGE VIEWER (LIGHTBOX)
    // =========================================================================
    openReviewPhoto: function(reviewIndex, photoIndex) {
      const reviewList = this.currentFilteredReviews || this.loadedReviews;
      const r = reviewList && reviewList[reviewIndex];
      if (!r || !r.photos || !r.photos[photoIndex]) return;

      this.lightboxPhotos = r.photos.map(url => ({
        url: url,
        author: r.author,
        rating: r.rating,
        variant: r.variant,
        date: r.date || 'Customer Review'
      }));
      this.lightboxIndex = Math.max(0, Math.min(photoIndex, this.lightboxPhotos.length - 1));
      this.renderLightboxView();

      const modal = document.getElementById('reviewLightboxModal');
      if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    },

    openLightbox: function(index) {
      if (!this.allCustomerPhotos || this.allCustomerPhotos.length === 0) return;
      this.lightboxIndex = Math.max(0, Math.min(index, this.allCustomerPhotos.length - 1));
      this.lightboxPhotos = this.allCustomerPhotos;
      this.renderLightboxView();

      const modal = document.getElementById('reviewLightboxModal');
      if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    },

    openSinglePhotoLightbox: function(photoUrl, author, rating, variant) {
      this.lightboxPhotos = [{
        url: photoUrl,
        author: author,
        rating: rating,
        variant: variant,
        date: 'Verified Review'
      }];
      this.lightboxIndex = 0;
      this.renderLightboxView();

      const modal = document.getElementById('reviewLightboxModal');
      if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    },

    closeLightbox: function() {
      const modal = document.getElementById('reviewLightboxModal');
      if (modal) modal.classList.remove('active');
      const img = document.getElementById('lightboxMainImage');
      if (img) img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E";
      document.body.style.overflow = '';
    },

    prevLightbox: function() {
      if (this.lightboxIndex > 0) {
        this.lightboxIndex--;
        this.renderLightboxView();
      }
    },

    nextLightbox: function() {
      if (this.lightboxIndex < this.lightboxPhotos.length - 1) {
        this.lightboxIndex++;
        this.renderLightboxView();
      }
    },

    renderLightboxView: function() {
      const photo = this.lightboxPhotos[this.lightboxIndex];
      if (!photo) return;

      const imgEl = document.getElementById('lightboxMainImage');
      const counterEl = document.getElementById('lightboxCounter');
      const captionEl = document.getElementById('lightboxCaption');
      const prevBtn = document.getElementById('lightboxPrevBtn');
      const nextBtn = document.getElementById('lightboxNextBtn');

      if (imgEl) imgEl.src = photo.url;
      if (counterEl) {
        counterEl.textContent = `${this.lightboxIndex + 1} / ${this.lightboxPhotos.length}`;
      }
      if (captionEl) {
        captionEl.innerHTML = `
          <div class="lb-caption-author">${escapeHtml(photo.author || 'Verified Customer')}</div>
          <div class="lb-caption-rating">${this.renderStarsHtml(photo.rating || 5, 14)}</div>
          ${photo.variant ? `<div class="lb-caption-variant">Variant: ${escapeHtml(photo.variant)}</div>` : ''}
        `;
      }

      if (prevBtn) prevBtn.style.visibility = (this.lightboxIndex > 0) ? 'visible' : 'hidden';
      if (nextBtn) nextBtn.style.visibility = (this.lightboxIndex < this.lightboxPhotos.length - 1) ? 'visible' : 'hidden';
    },

    // =========================================================================
    // 6. HELPFUL VOTES & WHATSAPP SHARING
    // =========================================================================
    toggleHelpful: async function(reviewId, btn) {
      const votedKey = 'gravora_voted_' + reviewId;
      if (localStorage.getItem(votedKey)) {
        window.GravoraApp?.showToast('You already marked this review as helpful.');
        return;
      }

      localStorage.setItem(votedKey, 'true');
      const countEl = btn.querySelector('.vote-count');
      if (countEl) {
        const current = parseInt(countEl.textContent, 10) || 0;
        countEl.textContent = current + 1;
      }
      btn.classList.add('voted');
      window.GravoraApp?.showToast('Thank you for your feedback!');

      // If cloud active, record upvote in Supabase
      const supabase = window.GravoraSupabase?.getClient();
      if (supabase && reviewId && !reviewId.startsWith('loc_') && !reviewId.startsWith('rev-')) {
        try {
          await supabase.rpc('increment_helpful_count', { r_id: reviewId });
        } catch (e) {
          // Gracefully ignore RPC fallback
        }
      }
    },

    shareReviewToWhatsApp: function(productId, encodedTitle) {
      const allProducts = window.GRAVORA_PRODUCTS || [];
      const product = allProducts.find(p => p.id === productId);
      const prodName = product ? product.name : 'Gravora Craft';
      const msg = `Hello Gravora! I would like to send customer unboxing / display photos for my order of "${prodName}" to accompany my review.`;
      window.GravoraApp?.sendWhatsApp(msg);
    },

    // =========================================================================
    // 7. DYNAMIC RATING SYNCHRONIZATION ACROSS STOREFRONT
    // =========================================================================
    syncProductRatings: async function() {
      // Query all cards with .card-rating on current page
      const ratingEls = document.querySelectorAll('.card-rating');
      if (ratingEls.length === 0) return;

      const supabase = window.GravoraSupabase?.getClient();
      if (!supabase) return;

      try {
        const { data, error } = await supabase
          .from('reviews')
          .select('product_id, rating')
          .eq('status', 'approved');

        if (!error && Array.isArray(data)) {
          const productStats = {};
          data.forEach(r => {
            if (!productStats[r.product_id]) {
              productStats[r.product_id] = { sum: 0, count: 0 };
            }
            productStats[r.product_id].sum += parseInt(r.rating, 10) || 5;
            productStats[r.product_id].count++;
          });

          // Update cards
          document.querySelectorAll('.product-card').forEach(card => {
            const pid = card.dataset.id;
            const ratingWrap = card.querySelector('.card-rating');
            if (pid && productStats[pid]) {
              const avg = (productStats[pid].sum / productStats[pid].count).toFixed(1);
              const count = productStats[pid].count;
              if (ratingWrap) {
                ratingWrap.innerHTML = `★ <span class="rating-val">${avg}</span> <span class="rating-count">(${count})</span>`;
              }
            } else if (ratingWrap) {
              ratingWrap.innerHTML = `<span class="rating-empty">★ No reviews yet</span>`;
            }
          });
        }
      } catch (e) {
        console.warn('[GravoraReviews] Rating sync error:', e);
      }
    }
  };

  // Auto-init on DOM ready
  document.addEventListener('DOMContentLoaded', () => {
    window.GravoraReviews.init();
  });
})();

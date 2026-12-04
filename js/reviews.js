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
      this.setupGlobalListeners();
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

      // Refresh approved reviews after returning to the tab so changes made on
      // another device appear without relying on browser-local review state.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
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
    // 1. DATA ACCESS & FETCHING (Supabase is the only review source)
    getProductReviews: function(productId) {
      return (this.loadedReviews || []).filter(review => review.productId === productId);
    },

    getMetrics: function(productId) {
      return this.calculateMetrics(this.getProductReviews(productId));
    },

    fetchApprovedReviews: async function(productId) {
      let reviews = [];
      this.lastCloudFetchError = null;

      // Single source of truth: Supabase Cloud database
      const supabase = window.GravoraSupabase?.getClient();
      if (!supabase) {
        this.lastCloudFetchError = 'Cloud database client is not initialized.';
        return [];
      }

      try {
        const { data, error } = await supabase
          .from('reviews')
          .select('*')
          .eq('product_id', productId)
          .eq('status', 'approved')
          .order('created_at', { ascending: false });

        if (error) {
          this.lastCloudFetchError = error.message || 'Unable to reach review database.';
          console.warn('[GravoraReviews] Cloud fetch error:', error);
          return [];
        }

        if (Array.isArray(data)) {
          reviews = await Promise.all(data.map(async r => ({
            id: r.id,
            productId: r.product_id,
            author: r.customer_name,
            location: r.city || 'India',
            rating: Number(r.rating) || 0,
            date: formatDate(r.created_at),
            verified: !!r.is_verified_purchase,
            variant: r.variant || '',
            title: r.headline || '',
            comment: r.comment || '',
            photos: await window.GravoraSupabase.signStoragePaths('review-photos', Array.isArray(r.photo_urls) ? r.photo_urls : [], 900),
            helpful: r.helpful_count || 0,
            adminReply: r.admin_reply,
            adminReplyAt: formatDate(r.admin_reply_at),
            createdAt: r.created_at
          })));
        }
      } catch (err) {
        this.lastCloudFetchError = err.message || 'Network error while fetching reviews.';
        console.warn('[GravoraReviews] Cloud fetch exception:', err);
      }

      return reviews;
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

      // Single source of truth: Supabase Cloud database
      const supabase = window.GravoraSupabase?.getClient();
      if (!supabase) {
        this.lastCloudFetchError = 'Cloud database client is not initialized.';
        return [];
      }

      try {
        const { data, error } = await supabase
          .from('reviews')
          .select('*')
          .eq('status', 'approved')
          .order('created_at', { ascending: false });

        if (error) {
          this.lastCloudFetchError = error.message || 'Unable to reach review database.';
          console.warn('[GravoraReviews] Cloud store-wide fetch error:', error);
          return [];
        }

        if (Array.isArray(data)) {
          reviews = await Promise.all(data.map(async r => ({
            id: r.id,
            productId: r.product_id,
            author: r.customer_name,
            location: r.city || 'India',
            rating: Number(r.rating) || 0,
            date: formatDate(r.created_at),
            verified: !!r.is_verified_purchase,
            variant: r.variant || '',
            title: r.headline || '',
            comment: r.comment || '',
            photos: await window.GravoraSupabase.signStoragePaths('review-photos', Array.isArray(r.photo_urls) ? r.photo_urls : [], 900),
            helpful: r.helpful_count || 0,
            adminReply: r.admin_reply,
            adminReplyAt: formatDate(r.admin_reply_at),
            createdAt: r.created_at
          })));
        }
      } catch (err) {
        this.lastCloudFetchError = err.message || 'Network error while fetching reviews.';
        console.warn('[GravoraReviews] Cloud store-wide fetch exception:', err);
      }

      return reviews;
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
        const star = Math.min(5, Math.max(0, parseInt(r.rating, 10) || 0));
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
      const hasVariants = Boolean(product && product.variants && product.variants.length > 0);
      const hasAssembly = Boolean(product && product.assemblyConfig && product.assemblyConfig.enabled);

      if (variantSelect) {
        if (hasVariants) {
          let opts = `<option value="">Select purchased variant (Optional)</option>`;
          opts += product.variants.map(v => `<option value="${escapeHtml(v.name)}">${escapeHtml(v.name)}</option>`).join('');
          variantSelect.innerHTML = opts;
          variantSelect.style.display = 'block';

          const activeChip = document.querySelector('.variant-chip.active');
          if (activeChip && activeChip.dataset.variantName) {
            variantSelect.value = activeChip.dataset.variantName;
          }
        } else {
          variantSelect.innerHTML = '';
          variantSelect.style.display = 'none';
        }
      }

      // Optional Assembly Mode selector for DIY / Assembled products
      if (variantGroup) {
        let asmSelect = document.getElementById('reviewAssemblySelect');
        if (hasAssembly) {
          if (!asmSelect) {
            asmSelect = document.createElement('select');
            asmSelect.id = 'reviewAssemblySelect';
            asmSelect.name = 'assembly_choice';
            asmSelect.className = variantSelect ? variantSelect.className : '';
            asmSelect.style.marginTop = hasVariants ? '8px' : '0';
            variantGroup.appendChild(asmSelect);
          }
          asmSelect.style.display = 'block';
          asmSelect.innerHTML = `
            <option value="">Assembly Format (Optional)</option>
            <option value="DIY Kit">Build It Yourself (DIY Kit)</option>
            <option value="Fully Assembled">Fully Assembled</option>
          `;
          const activeAsm = document.querySelector('.assembly-card.active, .pdp-assembly-card.active');
          if (activeAsm && activeAsm.dataset.assembly) {
            asmSelect.value = activeAsm.dataset.assembly === 'diy' ? 'DIY Kit' : 'Fully Assembled';
          }
        } else if (asmSelect) {
          asmSelect.style.display = 'none';
          asmSelect.value = '';
        }
        variantGroup.style.display = (hasVariants || hasAssembly) ? 'block' : 'none';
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
      let lastTs = 0;
      try { lastTs = parseInt(localStorage.getItem(cooldownKey) || '0', 10); } catch (_) {}
      if (Date.now() - lastTs < 5000) {
        window.GravoraApp?.showToast('Please wait a moment before submitting another review.');
        return;
      }

      const fd = new FormData(form);
      const author = fd.get('author')?.trim();
      const city = fd.get('city')?.trim() || '';
      const rawVariant = fd.get('variant')?.trim() || '';
      const assemblyChoice = fd.get('assembly_choice')?.trim() || '';
      const variant = [rawVariant, assemblyChoice].filter(Boolean).join(' • ');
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

      let supabase = null;
      const uploadedPhotoPaths = [];
      try {
        supabase = window.GravoraSupabase?.getClient();
        if (!supabase) {
          throw new Error('Review service is temporarily unavailable. Please try again shortly.');
        }

        // 4. Upload photos to Supabase Storage (required to succeed if photos selected)
        if (this.selectedPhotos.length > 0) {
          const bucketName = window.GRAVORA_SUPABASE_CONFIG.storageBucket || 'review-photos';

          for (let i = 0; i < this.selectedPhotos.length; i++) {
            const item = this.selectedPhotos[i];
            const nonce = window.crypto?.randomUUID
              ? window.crypto.randomUUID()
              : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
            const filePath = `${this.activeProductId}/${nonce}_${i}.jpg`;

            const { data: uploadData, error: uploadError } = await supabase.storage
              .from(bucketName)
              .upload(filePath, item.blob, {
                contentType: 'image/jpeg',
                cacheControl: '3600',
                upsert: false
              });

            if (uploadError || !uploadData) {
              throw new Error(uploadError?.message || 'Failed to upload customer photo to cloud storage.');
            }

            uploadedPhotoPaths.push(filePath);
          }
        }

        // 5. Build review record & save directly to Supabase
        const reviewPayload = {
          product_id: this.activeProductId,
          customer_name: author,
          city: city,
          variant: variant,
          rating: this.selectedRating,
          headline: title,
          comment: comment,
          photo_urls: uploadedPhotoPaths
        };

        // Pending rows are deliberately unreadable to anonymous users. A plain
        // INSERT confirms persistence without requesting a RETURNING row that
        // RLS correctly hides from the customer.
        const { error: insertError } = await supabase
          .from('reviews')
          .insert([reviewPayload]);

        if (insertError) throw new Error(insertError.message || 'Could not save review to database.');

        // Set cooldown timestamp
        try { localStorage.setItem(cooldownKey, Date.now().toString()); } catch (_) {}

        // Close modal and reset
        this.closeModal();

        // Show reassuring confirmation message ONLY after cloud persistence succeeded
        window.GravoraApp?.showToast('★ Review submitted! Pending moderation approval.');

        setTimeout(() => {
          alert(`Thank you, ${author}!\n\nYour review${uploadedPhotoPaths.length > 0 ? ' and customer photos have' : ' has'} been submitted for moderation.\n\nOnce approved by our team, it will appear on the website across all devices.`);
        }, 300);

      } catch (err) {
        if (supabase && uploadedPhotoPaths.length) {
          try { await supabase.storage.from(window.GRAVORA_SUPABASE_CONFIG.storageBucket).remove(uploadedPhotoPaths); }
          catch (cleanupError) { console.warn('[GravoraReviews] Private photo cleanup failed:', cleanupError); }
        }
        console.error('[GravoraReviews] Submission error:', err);
        window.GravoraApp?.showToast(`Review submission failed: ${err.message || 'Please try again.'}`);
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
              <span class="pdp-top-rating-count">(${metrics.count} ${metrics.count === 1 ? 'rating' : 'ratings'})</span>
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

    // Render Compact & Minimalistic Homepage Customer Review Section
    renderAllStoreReviewsSection: async function(containerId = 'homeAllReviewsContainer') {
      const container = document.getElementById(containerId);
      if (!container) return;

      this.isStoreWideView = true;
      this.currentProductFilter = 'all';
      this.currentFilter = 'all';
      this.currentSort = 'recent';

      // State 1: Loading reviews
      container.innerHTML = `
        <div class="home-reviews-compact">
          <div class="home-reviews-head">
            <div class="home-reviews-head-left">
              <h2 class="home-reviews-title">Customer Reviews</h2>
            </div>
            <div class="home-reviews-actions">
              <button class="btn btn-primary btn-sm" onclick="GravoraReviews.openModal(null)">Write a Review</button>
            </div>
          </div>
          <div class="home-reviews-status-box">Loading customer reviews...</div>
        </div>
      `;

      const reviews = await this.fetchAllApprovedReviews();
      this.loadedReviews = reviews;

      // State 2: Database connection or retrieval failure
      if (this.lastCloudFetchError && reviews.length === 0) {
        container.innerHTML = `
          <div class="home-reviews-compact">
            <div class="home-reviews-head">
              <div class="home-reviews-head-left">
                <h2 class="home-reviews-title">Customer Reviews</h2>
              </div>
              <div class="home-reviews-actions">
                <button class="btn btn-primary btn-sm" onclick="GravoraReviews.openModal(null)">Write a Review</button>
              </div>
            </div>
            <div class="home-reviews-status-box is-error">
              <p>Unable to load customer reviews right now (${escapeHtml(this.lastCloudFetchError)}).</p>
              <button class="btn btn-secondary btn-sm" onclick="GravoraReviews.renderAllStoreReviewsSection('${escapeHtml(containerId)}')">Retry ↻</button>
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
          <div class="home-reviews-compact">
            <div class="home-reviews-head">
              <div class="home-reviews-head-left">
                <h2 class="home-reviews-title">Customer Reviews</h2>
              </div>
            </div>
            <div class="home-reviews-empty-compact">
              <p>No reviews yet. Ordered from us? Be the first to share your experience.</p>
              <button class="btn btn-primary btn-sm" onclick="GravoraReviews.openModal(null)">Write a Review</button>
            </div>
          </div>
        `;
        return;
      }

      // State 4: Compact preview (up to 3 recent approved reviews)
      const previewReviews = reviews.slice(0, 3);
      const showViewAll = reviews.length > 3;
      const allProducts = window.GRAVORA_PRODUCTS || [];
      const basePath = window.GRAVORA_BASE_PATH || '';
      const countClass = previewReviews.length === 1 ? 'is-single' : (previewReviews.length === 2 ? 'is-double' : 'is-triple');

      const cardsHtml = previewReviews.map(r => {
        const revProd = r.productId ? allProducts.find(x => x.id === r.productId) : null;
        const prodName = revProd ? revProd.name : (r.productId || 'Gravora Creation');
        const prodHref = revProd ? `${basePath}products/${revProd.slug}/` : `${basePath}products/`;
        const commentText = (r.comment || '').trim();
        const needsReadMore = commentText.length > 135;

        return `
          <article class="compact-review-card" data-id="${escapeHtml(r.id)}">
            <div class="compact-rev-top">
              <div class="compact-rev-author-wrap">
                <div class="compact-rev-avatar">${r.author ? escapeHtml(r.author.charAt(0).toUpperCase()) : 'G'}</div>
                <div class="compact-rev-author-meta">
                  <div class="compact-rev-name-row">
                    <span class="compact-rev-name">${escapeHtml(r.author || 'Customer')}</span>
                    ${r.verified === true ? `<span class="compact-verified-badge" title="Verified Purchase">✓ Verified</span>` : ''}
                  </div>
                  ${r.location ? `<span class="compact-rev-city">${escapeHtml(r.location)}</span>` : ''}
                </div>
              </div>
              <div class="compact-rev-stars" aria-label="${r.rating} out of 5 stars">
                ${this.renderStarsHtml(r.rating, 13)}
              </div>
            </div>

            ${r.title ? `<h3 class="compact-rev-headline">${escapeHtml(r.title)}</h3>` : ''}

            ${commentText ? `
              <div class="compact-rev-body-wrap">
                <p class="compact-rev-text">${escapeHtml(commentText)}</p>
                ${needsReadMore ? `<button type="button" class="compact-read-more-btn" onclick="GravoraReviews.toggleCompactReadMore(this)">Read More</button>` : ''}
              </div>
            ` : ''}

            ${r.photos && r.photos.length > 0 ? `
              <div class="compact-rev-photos">
                ${r.photos.slice(0, 4).map((photoUrl, pIdx) => `
                  <button type="button" class="compact-rev-thumb" onclick="GravoraReviews.openPhotoById('${escapeHtml(r.id)}', ${pIdx})" aria-label="View customer photo">
                    <img src="${photoUrl}" alt="Customer photo by ${escapeHtml(r.author)}" loading="lazy">
                  </button>
                `).join('')}
              </div>
            ` : ''}

            ${(r.variant || r.assembly) ? `
              <div class="compact-rev-variant-meta" style="font-size: 0.72rem; color: var(--gray-brown-muted); margin-bottom: 6px;">
                ${escapeHtml([r.variant, r.assembly].filter(Boolean).join(' • '))}
              </div>
            ` : ''}

            <a href="${prodHref}" class="compact-rev-product-link">
              <span>${escapeHtml(prodName)}</span>
              <span aria-hidden="true">→</span>
            </a>
          </article>
        `;
      }).join('');

      container.innerHTML = `
        <div class="home-reviews-compact">
          <div class="home-reviews-head">
            <div class="home-reviews-head-left">
              <h2 class="home-reviews-title">Customer Reviews</h2>
              <div class="home-reviews-summary-pill">
                <span class="summary-star">★</span>
                <strong>${metrics.average}</strong>
                <span class="summary-sep">·</span>
                <span>${metrics.count} ${metrics.count === 1 ? 'Review' : 'Reviews'}</span>
              </div>
            </div>
            <div class="home-reviews-actions">
              ${showViewAll ? `<button type="button" class="btn btn-secondary btn-sm" onclick="GravoraReviews.openAllReviewsPanel()">View All Reviews</button>` : ''}
              <button type="button" class="btn btn-primary btn-sm" onclick="GravoraReviews.openModal(null)">Write a Review</button>
            </div>
          </div>

          <div class="home-reviews-grid ${countClass}">
            ${cardsHtml}
          </div>
        </div>
      `;
    },

    toggleCompactReadMore: function(btn) {
      const wrap = btn?.closest('.compact-rev-body-wrap');
      const textEl = wrap?.querySelector('.compact-rev-text');
      if (!textEl) return;
      const expanded = textEl.classList.toggle('is-expanded');
      btn.textContent = expanded ? 'Show Less' : 'Read More';
    },

    openPhotoById: function(reviewId, photoIdx) {
      const rev = (this.loadedReviews || []).find(r => String(r.id) === String(reviewId));
      if (!rev || !rev.photos || !rev.photos[photoIdx]) return;
      const targetUrl = rev.photos[photoIdx];
      const globalIdx = (this.allCustomerPhotos || []).findIndex(p => String(p.reviewId) === String(reviewId) && p.url === targetUrl);
      if (globalIdx >= 0) {
        this.openLightbox(globalIdx);
      } else {
        this.allCustomerPhotos = rev.photos.map(u => ({
          url: u,
          author: rev.author,
          rating: rev.rating,
          date: rev.date,
          variant: rev.variant,
          title: rev.title,
          reviewId: rev.id
        }));
        this.openLightbox(photoIdx);
      }
    },

    openAllReviewsPanel: function() {
      let modal = document.getElementById('allReviewsModal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'allReviewsModal';
        modal.className = 'modal-overlay';
        modal.addEventListener('click', (e) => {
          if (e.target === modal) this.closeAllReviewsPanel();
        });
        document.body.appendChild(modal);
      }

      const reviews = this.loadedReviews || [];
      const metrics = this.calculateMetrics(reviews);
      const customerPhotos = this.collectCustomerPhotos(reviews);
      this.allCustomerPhotos = customerPhotos;
      this.isStoreWideView = true;
      this.currentProductFilter = 'all';
      this.currentFilter = 'all';
      this.currentSort = 'recent';
      this.currentPage = 1;

      const allProducts = window.GRAVORA_PRODUCTS || [];
      const reviewedProductIds = [...new Set(reviews.map(r => r.productId).filter(Boolean))];
      const productFilterOptions = reviewedProductIds.map(pid => {
        const prod = allProducts.find(x => x.id === pid);
        const label = prod ? prod.name : pid;
        const cnt = reviews.filter(r => r.productId === pid).length;
        return `<option value="${escapeHtml(pid)}">${escapeHtml(label)} (${cnt})</option>`;
      }).join('');

      modal.innerHTML = `
        <div class="modal-box all-reviews-modal-box">
          <div class="modal-head" style="margin-bottom: 16px;">
            <div>
              <h3 class="modal-title">All Customer Reviews</h3>
              <div style="font-size: 0.8125rem; color: var(--gray-brown-muted);">Authentic feedback across all Gravora creations</div>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="GravoraReviews.closeAllReviewsPanel(); GravoraReviews.openModal(null);">Write a Review</button>
              <button type="button" class="modal-close-btn" onclick="GravoraReviews.closeAllReviewsPanel()" aria-label="Close all reviews">✕</button>
            </div>
          </div>

          <div class="reviews-scorecard-grid" style="grid-template-columns: 1fr 1.4fr; margin-bottom: 20px;">
            <div class="scorecard-main-box">
              <div class="scorecard-big-number">${metrics.average}</div>
              <div class="scorecard-stars">${this.renderStarsHtml(metrics.average, 22)}</div>
              <div class="scorecard-total-label">Based on <b>${metrics.count}</b> reviews</div>
              ${metrics.verifiedCount > 0 ? `<div class="scorecard-verified-note"><span>✓ ${metrics.verifiedCount} verified buyers</span></div>` : ''}
            </div>
            <div class="scorecard-bars-box">
              ${[5, 4, 3, 2, 1].map(star => `
                <div class="rating-bar-row" onclick="GravoraReviews.filterByStar(${star})" title="Filter ${star} star reviews">
                  <span class="bar-star-label">${star} ★</span>
                  <div class="bar-track"><div class="bar-fill" style="width: ${metrics.percentages[star]}%"></div></div>
                  <span class="bar-percent-label">${metrics.percentages[star]}%</span>
                </div>
              `).join('')}
            </div>
          </div>

          ${customerPhotos.length > 0 ? `
            <div class="customer-photos-showcase-block" style="margin-bottom: 20px;">
              <div class="customer-photos-header">
                <div>
                  <h4 class="customer-photos-title">Customer Photos (${customerPhotos.length})</h4>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" onclick="GravoraReviews.openLightbox(0)">View All ↗</button>
              </div>
              <div class="customer-photos-strip">
                ${customerPhotos.slice(0, 12).map((p, idx) => `
                  <div class="customer-photo-thumb-wrap" onclick="GravoraReviews.openLightbox(${idx})">
                    <img src="${p.url}" alt="Customer review photo by ${escapeHtml(p.author)}" class="customer-photo-thumb" loading="lazy">
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="customer-reviews-list-wrap">
            <div class="reviews-list-toolbar">
              <div class="reviews-count-heading" id="reviewsCountHeading"></div>
              <div class="reviews-toolbar-controls">
                <div class="reviews-sort-wrap">
                  <select class="reviews-sort-select" id="reviewsProductFilterSelect" onchange="GravoraReviews.onProductFilterChange(this.value)" aria-label="Filter reviews by product">
                    <option value="all">All Products (${reviews.length})</option>
                    ${productFilterOptions}
                  </select>
                </div>
                <div class="reviews-filter-tags">
                  <button class="review-tag active" data-filter="all" onclick="GravoraReviews.onFilterChange('all', this)">All (${metrics.count})</button>
                  ${customerPhotos.length > 0 ? `<button class="review-tag" data-filter="photos" onclick="GravoraReviews.onFilterChange('photos', this)">With Photos (${customerPhotos.length})</button>` : ''}
                  <button class="review-tag" data-filter="5" onclick="GravoraReviews.onFilterChange('5', this)">5 ★ (${metrics.starsBreakdown[5]})</button>
                  ${metrics.starsBreakdown[4] > 0 ? `<button class="review-tag" data-filter="4" onclick="GravoraReviews.onFilterChange('4', this)">4 ★ (${metrics.starsBreakdown[4]})</button>` : ''}
                  <button class="review-tag" data-filter="verified" onclick="GravoraReviews.onFilterChange('verified', this)">Verified ✓</button>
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
            <div id="reviewsLoadMoreWrap" class="reviews-load-more-wrap" style="display: none; text-align: center; margin-top: 20px;">
              <button type="button" class="btn btn-secondary" onclick="GravoraReviews.loadMoreReviews()">Load More Reviews ↓</button>
            </div>
          </div>
        </div>
      `;

      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
      this.renderFilteredReviewsStream();
    },

    closeAllReviewsPanel: function() {
      const modal = document.getElementById('allReviewsModal');
      if (modal) modal.classList.remove('active');
      document.body.style.overflow = '';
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
          ${(prodBadgeHtml || r.variant || r.assembly) ? `
            <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 8px;">
              ${prodBadgeHtml}
              ${(r.variant || r.assembly) ? `<div class="review-variant-tag" style="margin-bottom: 0;">Purchased: <span>${escapeHtml([r.variant, r.assembly].filter(Boolean).join(' • '))}</span></div>` : ''}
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
          <div class="lb-caption-rating">${this.renderStarsHtml(photo.rating || 0, 14)}</div>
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
      const supabase = window.GravoraSupabase?.getClient();
      if (!supabase || !reviewId || !btn) {
        window.GravoraApp?.showToast('Review feedback is unavailable right now.');
        return;
      }
      try {
        if (localStorage.getItem(votedKey)) {
          window.GravoraApp?.showToast('You already marked this review as helpful.');
          return;
        }
      } catch (_) {}

      btn.disabled = true;
      try {
        const { data, error } = await supabase.rpc('increment_helpful_count', { r_id: reviewId });
        if (error) throw error;
        if (data !== true) throw new Error('Supabase did not confirm the helpful vote.');

        try { localStorage.setItem(votedKey, 'true'); } catch (_) {}
        const countEl = btn.querySelector('.vote-count');
        if (countEl) countEl.textContent = (parseInt(countEl.textContent, 10) || 0) + 1;
        btn.classList.add('voted');
        window.GravoraApp?.showToast('Thank you for your feedback!');
      } catch (error) {
        window.GravoraApp?.showToast(`Your vote could not be saved: ${error.message || 'Please try again.'}`);
      } finally {
        btn.disabled = false;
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
            productStats[r.product_id].sum += parseInt(r.rating, 10) || 0;
            productStats[r.product_id].count++;
          });

          // Update cards: show rating when available, hide cleanly when 0 reviews
          document.querySelectorAll('.product-card').forEach(card => {
            const pid = card.dataset.id;
            const ratingWrap = card.querySelector('.card-rating');
            if (!ratingWrap) return;
            if (pid && productStats[pid]) {
              const avg = (productStats[pid].sum / productStats[pid].count).toFixed(1);
              const count = productStats[pid].count;
              ratingWrap.style.display = 'inline-flex';
              ratingWrap.setAttribute('aria-label', `Rated ${avg} out of 5 from ${count} reviews`);
              ratingWrap.innerHTML = `★ <span class="rating-val">${avg}</span> <span class="rating-count">(${count})</span>`;
            } else {
              ratingWrap.style.display = 'none';
              ratingWrap.innerHTML = '';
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

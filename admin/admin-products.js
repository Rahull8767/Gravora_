/**
 * GRAVORA — ADMIN PRODUCT CATALOG & DESIGN MANAGER
 * Allows store administrators to:
 * 1. Edit prices, details, dimensions, materials, and descriptions of all products.
 * 2. Add and manage additional product photos (with client canvas compression & upload).
 * 3. Add different designs / variants to any product (e.g., new designs for keychains, tags, etc.).
 * 4. Create brand new products under any category.
 * 5. Persist changes to disk (data/products.json & data/products.js) and regenerate the storefront!
 */

(function() {
  'use strict';

  let currentProducts = [];
  let filterCategory = 'all';
  let filterMaterial = 'all';
  let searchQuery = '';
  let editingProductId = null;
  let activeVariantProductId = null;

  // Temporary container for editing images, variants, and V3 option groups
  let editingImages = [];
  let editingVariants = [];
  let editingOptionGroups = [];
  let catalogReady = false;

  function initProductsManager() {
    setupProductEventListeners();
  }

  // =========================================================================
  // 1. DATA LOADING & INITIALIZATION
  // =========================================================================
  async function loadCatalogData() {
    const supabase = window.GravoraSupabase?.getClient();
    if (!supabase) {
      catalogReady = false;
      showProductToast('Supabase is unavailable. Catalog changes are disabled.');
      return false;
    }
    try {
      const { data, error } = await supabase
        .from('catalog_state')
        .select('products')
        .eq('id', 'main')
        .maybeSingle();
      if (error) throw error;
      const bundled = window.GRAVORA_PRODUCTS || [];
      currentProducts = data?.products && Array.isArray(data.products)
        ? data.products
        : JSON.parse(JSON.stringify(bundled));
      currentProducts = currentProducts.map(product => {
        delete product.priceNote;
        return window.GravoraProductSchema
          ? window.GravoraProductSchema.normalizeProduct(product, currentProducts)
          : product;
      });
      catalogReady = true;
      window.GRAVORA_PRODUCTS = currentProducts;
      populateCatalogFilterDropdowns();
      updateCatalogKpiStats();
      renderProductsList();
      return true;
    } catch (error) {
      catalogReady = false;
      const banner = document.getElementById('supabaseSetupBanner');
      const reason = document.getElementById('supabaseSetupReason');
      if (banner) banner.style.display = 'block';
      if (reason) reason.textContent = `Catalog data could not be loaded from Supabase (${error.message || 'database request failed'}). No browser-local catalog copy was used.`;
      showProductToast('Catalog load failed. Changes are disabled until Supabase access is restored.');
      console.error('[Gravora Admin] Cloud catalog fetch failed:', error);
      return false;
    }
  }

  function setupProductEventListeners() {
    // Search input
    const searchInput = document.getElementById('catalogSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderProductsList();
      });
    }

    // Category filter
    const catSelect = document.getElementById('catalogCategorySelect');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        filterCategory = e.target.value;
        renderProductsList();
      });
    }

    // Material filter
    const matSelect = document.getElementById('catalogMaterialSelect');
    if (matSelect) {
      matSelect.addEventListener('change', (e) => {
        filterMaterial = e.target.value;
        renderProductsList();
      });
    }

    // Edit Product Form submit
    const editForm = document.getElementById('productEditForm');
    if (editForm) {
      editForm.addEventListener('submit', handleSaveProductEdit);
    }

    // Quick Add Variant Form submit
    const quickVariantForm = document.getElementById('quickVariantForm');
    if (quickVariantForm) {
      quickVariantForm.addEventListener('submit', handleQuickVariantSubmit);
    }

    // Create New Product Form submit
    const createForm = document.getElementById('productCreateForm');
    if (createForm) {
      createForm.addEventListener('submit', handleCreateNewProduct);
    }

    document.getElementById('editProdPrice')?.addEventListener('input', refreshEditPriceLabel);
    document.getElementById('newProdPrice')?.addEventListener('input', (event) => {
      setInputValue('newProdPriceNote', window.GravoraPricing?.getPriceLabel({ price: event.target.value, variants: [] }) || 'Price on request');
    });
  }

  function refreshEditPriceLabel() {
    const price = document.getElementById('editProdPrice')?.value;
    setInputValue('editProdPriceNote', window.GravoraPricing?.getPriceLabel({ price, variants: editingVariants }) || 'Price on request');
  }

  // =========================================================================
  // 2. STATS & FILTERS
  // =========================================================================
  function updateCatalogKpiStats() {
    let totalVariants = 0;
    let totalPhotos = 0;
    const catSet = new Set();

    currentProducts.forEach(p => {
      if (p.category) catSet.add(p.category);
      if (p.variants) totalVariants += p.variants.length;
      if (p.images) totalPhotos += p.images.length;
    });

    setElText('statCatalogProducts', currentProducts.length);
    setElText('statTotalCatalogProducts', currentProducts.length);
    setElText('statCatalogCategories', catSet.size);
    setElText('statTotalCategories', catSet.size);
    setElText('statCatalogVariants', totalVariants);
    setElText('statTotalVariants', totalVariants);
    setElText('statCatalogPhotos', totalPhotos);
    setElText('statTotalCatalogPhotos', totalPhotos);
    setElText('viewBadgeTotalProducts', `${currentProducts.length} items`);
  }

  function populateCatalogFilterDropdowns() {
    const catSelect = document.getElementById('catalogCategorySelect');
    const prodCatSelect = document.getElementById('editProdCategory');
    const newProdCatSelect = document.getElementById('newProdCategory');

    const categories = window.GRAVORA_CATEGORIES || [
      { id: "personalized-gifts", name: "Personalized Gifts" },
      { id: "keychains-tags", name: "Keychains & Tags" },
      { id: "photo-frames", name: "Photo Frames" },
      { id: "little-worlds-3d-art", name: "Little Worlds — 3D Art" },
      { id: "3d-models-diy-kits", name: "3D Models & DIY Kits" },
      { id: "home-decor", name: "Home Decor" },
      { id: "desk-essentials", name: "Desk Essentials" },
      { id: "coasters", name: "Coasters" },
      { id: "leather-accessories", name: "Leather Accessories" },
      { id: "business-corporate-gifts", name: "Business & Corporate Gifts" }
    ];

    if (catSelect) {
      let opts = '<option value="all">All Categories</option>';
      categories.forEach(c => {
        if (c.id !== 'all') opts += `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`;
      });
      catSelect.innerHTML = opts;
    }

    const formCatOptions = categories.filter(c => c.id !== 'all').map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('');
    if (prodCatSelect) prodCatSelect.innerHTML = formCatOptions;
    if (newProdCatSelect) newProdCatSelect.innerHTML = formCatOptions;
  }

  // =========================================================================
  // 3. RENDER PRODUCTS LIST
  // =========================================================================
  function renderProductsList() {
    const container = document.getElementById('catalogProductsGrid');
    if (!container) return;

    let filtered = [...currentProducts];

    // Category filter
    if (filterCategory !== 'all') {
      filtered = filtered.filter(p => p.category === filterCategory || (p.categories && p.categories.includes(filterCategory)));
    }

    // Material filter
    if (filterMaterial !== 'all') {
      filtered = filtered.filter(p => p.materialCategory === filterMaterial);
    }

    // Search query
    if (searchQuery) {
      filtered = filtered.filter(p => {
        return (
          p.name.toLowerCase().includes(searchQuery) ||
          p.id.toLowerCase().includes(searchQuery) ||
          (p.material && p.material.toLowerCase().includes(searchQuery)) ||
          (p.shortDescription && p.shortDescription.toLowerCase().includes(searchQuery))
        );
      });
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-admin-queue" style="grid-column: 1 / -1;">
          <h3>No products match your search or filter</h3>
          <p>Try searching with another keyword or select "All Categories".</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(p => {
      const primaryImg = (p.images && p.images[0]) ? p.images[0].url : '../assets/hero-multi-material.jpg';
      const variantsCount = p.variants ? p.variants.length : 0;
      const imagesCount = p.images ? p.images.length : 0;
      const resolvedImg = primaryImg.startsWith('http') || primaryImg.startsWith('data:') ? primaryImg : `../${primaryImg}`;

      return `
        <article class="catalog-product-row-card" id="catalog_card_${p.id}">
          <div class="prod-row-media" onclick="zoomCustomerPhoto('${resolvedImg}')" title="Click to view full photo">
            <img src="${resolvedImg}" alt="${escapeHtml(p.name)}" class="prod-row-thumb" loading="lazy">
            <span class="prod-row-photo-count">📷 ${imagesCount}</span>
          </div>

          <div class="prod-row-info">
            <div class="prod-row-top-tags">
              <label style="display:inline-flex; align-items:center; gap:4px; cursor:pointer;">
                <input type="checkbox" class="bulk-prod-checkbox" value="${p.id}" style="width:16px; height:16px; accent-color:var(--admin-bronze);">
              </label>
              <span class="badge-sku">${p.id}</span>
              ${(p.publishStatus === 'draft' || p.status === 'draft') ? '<span class="badge-mat" style="background:#fee2e2; color:#991b1b;">📝 DRAFT</span>' : '<span class="badge-mat" style="background:#dcfce7; color:#166534;">● PUBLISHED</span>'}
              <span class="badge-status ${p.status ? p.status.toLowerCase().replace(/\\s+/g, '-') : 'ready'}">${escapeHtml(p.status || 'Ready to Ship')}</span>
              <span class="badge-mat">${escapeHtml(p.materialCategory ? p.materialCategory.toUpperCase() : 'WOOD')}</span>
              ${p.featured ? '<span class="badge-mat" style="background: #fef3c7; color: #92400e;">★ Featured</span>' : ''}
              ${p.assemblyConfig?.enabled ? '<span class="badge-mat" style="background: #ecfdf5; color: #065f46;">DIY / Assembled</span>' : ''}
              ${p.familyId ? `<span class="badge-mat" style="background: #f3e8ff; color: #6b21a8;">${escapeHtml(p.familyName || p.familyId)}</span>` : ''}
            </div>

            <h3 class="prod-row-title">${escapeHtml(p.name)}</h3>
            <div class="prod-row-category">Category: <b>${escapeHtml(p.category || 'Handcrafted Gift')}</b></div>

            <div class="prod-row-price-block">
              <span class="prod-row-price">₹${p.price}</span>
              <span class="prod-row-price-note">${escapeHtml(window.GravoraPricing?.getPriceLabel(p) || 'Price on request')}</span>
            </div>

            <!-- Designs / Variants Pills -->
            <div class="prod-row-variants-section">
              <div class="variants-sec-title">
                Designs / Variants (<b>${variantsCount}</b>):
              </div>
              <div class="prod-variants-pills">
                ${p.variants && p.variants.length > 0 ? p.variants.map(v => `
                  <span class="variant-mini-pill" title="Price offset: +₹${v.priceOffset || 0}">
                    ✦ ${escapeHtml(v.name)} ${v.priceOffset ? `(+₹${v.priceOffset})` : ''}
                  </span>
                `).join('') : '<span style="font-size: 0.75rem; color: var(--admin-muted); font-style: italic;">Single standard design</span>'}
              </div>
            </div>

            <div class="prod-row-meta-sub">
              <span>📷 <b>${imagesCount}</b> Photo${imagesCount === 1 ? '' : 's'}</span>
              <span>• Dimensions: <b>${escapeHtml(p.dimensions || 'Approx. 150×150 mm')}</b></span>
              <span>• Customization: <b>${p.isPersonalizable ? 'Yes (Personalizable)' : 'Standard'}</b></span>
            </div>
          </div>

          <!-- Actions -->
          <div class="prod-row-actions">
            <button class="btn-action-edit" onclick="GravoraAdminProducts.openEditModal('${p.id}')">
              Edit Product Info &amp; Price ✎
            </button>
            <button class="btn-action-variant" onclick="GravoraAdminProducts.openQuickVariantModal('${p.id}')">
              + Add Design / Variant
            </button>
            <button class="btn-action-photo" onclick="GravoraAdminProducts.openAddPhotoToProduct('${p.id}')">
              + Add Photos 📷
            </button>
            <a href="../products/${p.slug}/" target="_blank" class="btn-action-view">
              View on Storefront ↗
            </a>
            <button class="btn-action-delete" onclick="GravoraAdminProducts.deleteProduct('${p.id}')" title="Delete product">
              Delete 🗑
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  // =========================================================================
  // 4. EDIT PRODUCT MODAL
  // =========================================================================
  function openEditModal(productId) {
    editingProductId = productId;
    const p = currentProducts.find(x => x.id === productId);
    if (!p) return;

    editingImages = JSON.parse(JSON.stringify(p.images || []));
    editingVariants = JSON.parse(JSON.stringify(p.variants || []));
    editingOptionGroups = JSON.parse(JSON.stringify(p.optionGroups || []));

    // Fill form fields
    setInputValue('editProdName', p.name);
    setInputValue('editProdCategory', p.category || 'Personalized Gifts');
    setInputValue('editProdMaterialCategory', p.materialCategory || 'wood');
    setInputValue('editProdMaterialDetails', p.material || '');
    setInputValue('editProdPrice', p.price);
    setInputValue('editProdPriceNote', window.GravoraPricing?.getPriceLabel(p) || 'Price on request');
    setInputValue('editProdDimensions', p.dimensions || '');
    setInputValue('editProdStatus', p.status || 'Ready to Ship');
    setInputValue('editProdShortDesc', p.shortDescription || '');
    setInputValue('editProdDescription', p.description || '');

    const customCheck = document.getElementById('editProdPersonalizable');
    if (customCheck) customCheck.checked = !!p.isPersonalizable;
    const featCheck = document.getElementById('editProdFeatured');
    if (featCheck) featCheck.checked = p.featured !== false;

    // V3 Family & Model
    populateFamilyDropdown('editProdFamilySelect', p.familyId || '');
    const newFamWrap = document.getElementById('editProdNewFamilyWrap');
    if (newFamWrap) newFamWrap.style.display = 'none';
    setInputValue('editProdNewFamilyName', '');
    setInputValue('editProdModelName', p.modelName || '');
    setInputValue('editProdMfgDays', p.manufacturingDays || 2);

    // V3 Assembly Config
    const asm = p.assemblyConfig || {};
    const asmCheck = document.getElementById('editAssemblyEnabled');
    if (asmCheck) asmCheck.checked = !!asm.enabled;
    setInputValue('editAssemblyPricingMode', asm.pricingMode || 'fixed_charge');
    setInputValue('editAssemblyDiyPrice', asm.diyPrice || p.price || '');
    const isIndep = (asm.pricingMode === 'independent');
    setInputValue('editAssemblyChargeOrFull', isIndep ? (asm.assembledPrice || (Number(p.price) + 150)) : (asm.assemblyCharge ?? 150));
    setInputValue('editAssemblyPrepDays', asm.extraPrepDays ?? 2);
    setInputValue('editAssemblyPieces', asm.pieces || '');
    setInputValue('editAssemblyTime', asm.buildTime || '');
    setInputValue('editAssemblyDifficulty', asm.difficulty || 'Beginner');
    setInputValue('editAssemblyTools', asm.toolsRequired || 'None needed');
    setInputValue('editAssemblyPkgSize', asm.packageSize || '160 × 160 × 25 mm');
    setInputValue('editAssemblyTutorial', asm.tutorialUrl || '');
    const glueCheck = document.getElementById('editAssemblyGlue');
    if (glueCheck) glueCheck.checked = asm.glueIncluded !== false;
    setInputValue('editAssemblyDiyPhoto', asm.diyImage || '');
    setInputValue('editAssemblyFullPhoto', asm.assembledImage || '');

    toggleAssemblyEditor();
    renderEditingImagesList();
    renderEditingVariantsTable();
    renderEditingOptionGroups();
    updateV3LivePreview();

    const modal = document.getElementById('productEditModal');
    if (modal) modal.style.display = 'flex';
  }

  function closeEditModal() {
    const modal = document.getElementById('productEditModal');
    if (modal) modal.style.display = 'none';
    editingProductId = null;
  }

  function renderEditingImagesList() {
    const container = document.getElementById('editingImagesContainer');
    if (!container) return;

    if (editingImages.length === 0) {
      container.innerHTML = '<div style="color: var(--admin-muted); font-size: 0.8125rem;">No photos attached yet.</div>';
      return;
    }

    container.innerHTML = editingImages.map((img, idx) => {
      const src = img.url.startsWith('http') || img.url.startsWith('data:') ? img.url : `../${img.url}`;
      return `
        <div class="edit-photo-thumb-card ${img.isPrimary ? 'is-primary' : ''}">
          <img src="${src}" alt="Product Image">
          <div class="edit-photo-overlay">
            ${img.isPrimary ? '<span class="primary-badge">Primary</span>' : `
              <button type="button" class="btn-make-primary" onclick="GravoraAdminProducts.makeImagePrimary(${idx})">Set Main</button>
            `}
            <button type="button" class="btn-remove-photo" onclick="GravoraAdminProducts.removeEditingImage(${idx})">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function makeImagePrimary(idx) {
    editingImages.forEach((img, i) => img.isPrimary = (i === idx));
    renderEditingImagesList();
  }

  function removeEditingImage(idx) {
    const removed = editingImages[idx];
    editingImages.splice(idx, 1);
    if (editingImages.length > 0 && !editingImages.some(img => img.isPrimary)) {
      editingImages[0].isPrimary = true;
    }
    renderEditingImagesList();
    if (removed && removed.url) {
      deleteStorageImageIfUnused(removed.url, editingProductId);
    }
  }

  // Handle adding photos inside Edit modal
  async function handleAddPhotoToEditingProduct(files) {
    if (!files || files.length === 0) return;

    const categoryVal = document.getElementById('editProdCategory')?.value || 'uncategorized';
    const slugVal = document.getElementById('editProdSlug')?.value || editingProductId || 'product';

    for (const file of Array.from(files)) {
      try {
        const cleanName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
        const finalUrl = await uploadProductPhoto(file, cleanName, { category: categoryVal, slug: slugVal });

        editingImages.push({
          url: finalUrl,
          caption: file.name.replace(/\.[^/.]+$/, ""),
          isPrimary: editingImages.length === 0
        });

      } catch (err) {
        console.error('Photo add error:', err);
        showProductToast(`Image upload failed: ${err.message || 'Please check permissions and try again.'}`);
      }
    }

    renderEditingImagesList();
  }

  // =========================================================================
  // 5. VARIANTS & DESIGNS MANAGEMENT (Inside Edit Modal)
  // =========================================================================
  function renderEditingVariantsTable() {
    const container = document.getElementById('editingVariantsContainer');
    if (!container) return;

    if (editingVariants.length === 0) {
      container.innerHTML = '<div style="color: var(--admin-muted); font-size: 0.8125rem; margin-bottom: 12px;">No variants added. Product is sold in single standard design.</div>';
      return;
    }

    container.innerHTML = `
      <table class="variants-admin-table">
        <thead>
          <tr>
            <th>Design / Variant Name</th>
            <th style="width: 130px;">Price Offset (₹)</th>
            <th>Image URL / Asset</th>
            <th style="width: 60px;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${editingVariants.map((v, idx) => `
            <tr>
              <td>
                <input type="text" class="table-input" value="${escapeHtml(v.name)}" oninput="GravoraAdminProducts.updateVariantName(${idx}, this.value)">
              </td>
              <td>
                <input type="number" class="table-input" value="${v.priceOffset || 0}" step="10" oninput="GravoraAdminProducts.updateVariantPrice(${idx}, this.value)">
              </td>
              <td>
                <input type="text" class="table-input" value="${escapeHtml(v.image || '')}" placeholder="assets/..." oninput="GravoraAdminProducts.updateVariantImage(${idx}, this.value)">
              </td>
              <td style="text-align: center;">
                <button type="button" class="btn-delete-variant" onclick="GravoraAdminProducts.deleteVariantRow(${idx})">✕</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function updateVariantName(idx, val) {
    if (editingVariants[idx]) editingVariants[idx].name = val;
  }

  function updateVariantPrice(idx, val) {
    if (editingVariants[idx]) editingVariants[idx].priceOffset = parseInt(val, 10) || 0;
    refreshEditPriceLabel();
  }

  function updateVariantImage(idx, val) {
    if (editingVariants[idx]) editingVariants[idx].image = val;
  }

  function deleteVariantRow(idx) {
    editingVariants.splice(idx, 1);
    renderEditingVariantsTable();
    refreshEditPriceLabel();
  }

  function addEmptyVariantRow() {
    const num = editingVariants.length + 1;
    editingVariants.push({
      id: `design_${Date.now()}`,
      name: `Design ${num}`,
      priceOffset: 0,
      image: editingImages[0] ? editingImages[0].url : ''
    });
    renderEditingVariantsTable();
    refreshEditPriceLabel();
  }

  // =========================================================================
  // 5B. V3 FAMILY, ASSEMBLY & OPTION GROUPS HELPERS
  // =========================================================================
  function getAllFamiliesList() {
    const map = new Map();
    const defaults = [
      { id: 'vehicles', name: 'Vehicles' },
      { id: 'animals', name: 'Animals' },
      { id: 'dinosaurs', name: 'Dinosaurs' },
      { id: 'architecture', name: 'Architecture' }
    ];
    defaults.forEach(f => map.set(f.id, f.name));
    if (Array.isArray(window.GRAVORA_FAMILIES)) {
      window.GRAVORA_FAMILIES.forEach(f => { if (f && f.id) map.set(f.id, f.name || f.id); });
    }
    currentProducts.forEach(p => {
      if (p.familyId && !map.has(p.familyId)) {
        map.set(p.familyId, p.familyName || p.familyId);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }

  function populateFamilyDropdown(selectId, selectedId) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const families = getAllFamiliesList();
    sel.innerHTML = `<option value="">None (Standalone Product)</option>` +
      families.map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`).join('') +
      `<option value="__new__">+ Create New Family...</option>`;
    sel.value = selectedId || '';
  }

  let createAutofillExtras = { optionGroups: [], personalizationFields: [], specifications: {} };

  function onFamilySelectChange(mode) {
    const sel = document.getElementById(mode === 'new' ? 'newProdFamilySelect' : 'editProdFamilySelect');
    const wrap = document.getElementById(mode === 'new' ? 'newProdNewFamilyWrap' : 'editProdNewFamilyWrap');
    if (!sel || !wrap) return;
    wrap.style.display = sel.value === '__new__' ? 'block' : 'none';

    if (mode === 'new') {
      const preview = document.getElementById('newProdFamilyPreview');
      if (preview) {
        if (!sel.value) {
          preview.innerHTML = 'Appears in selected Category as a standalone product.';
        } else if (sel.value === '__new__') {
          preview.innerHTML = 'Creates a new Product Family filter and "Choose Model" group.';
        } else {
          const familyMatches = currentProducts.filter(p => p.familyId === sel.value);
          const siblings = familyMatches.map(p => escapeHtml(p.modelName || p.name));
          preview.innerHTML = siblings.length
            ? `Will appear in <b>"Choose Model:"</b> switcher alongside: <b>${siblings.join(', ')}</b>.`
            : `Will appear under the <b>${escapeHtml(sel.options[sel.selectedIndex]?.text || sel.value)}</b> family filter.`;

          // Auto-fill from reference product in this family (never overwriting Edited fields, name, slug, id, images, or price)
          const ref = familyMatches.find(p => p.publishStatus !== 'draft' && p.status !== 'draft') || familyMatches[0];
          if (ref) {
            const srcs = window.GravoraAdminPresets?.getFieldSources?.() || {};
            const setIfAuto = (key, inputId, val) => {
              if (srcs[key] === 'edited' || val === undefined || val === null || val === '') return;
              const el = document.getElementById(inputId);
              if (el) el.value = val;
            };
            setIfAuto('category', 'newProdCategory', ref.category);
            setIfAuto('materialCategory', 'newProdMaterialCategory', ref.materialCategory);
            setIfAuto('material', 'newProdMaterialDetails', ref.material);
            setIfAuto('dimensions', 'newProdDimensions', ref.dimensions);
            setIfAuto('manufacturingDays', 'newProdMfgDays', ref.manufacturingDays || 2);
            setIfAuto('shortDescription', 'newProdShortDesc', ref.shortDescription);
            setIfAuto('description', 'newProdDescription', ref.description);
            setIfAuto('laserDetails', 'newProdLaserDetails', ref.laserDetails);
            setIfAuto('careInstructions', 'newProdCareInstructions', ref.careInstructions);
            setIfAuto('deliveryInfo', 'newProdDeliveryInfo', ref.deliveryInfo);
            if (Array.isArray(ref.tags) && ref.tags.length && srcs.tags !== 'edited') {
              setInputValue('newProdTags', ref.tags.join(', '));
            }
            if (ref.assemblyConfig?.enabled) {
              const asmCb = document.getElementById('newProdAssemblyEnabled');
              if (asmCb) {
                asmCb.checked = true;
                toggleCreateAssemblyEditor();
                setInputValue('newAssemblyPricingMode', ref.assemblyConfig.pricingMode || 'fixed_charge');
                setInputValue('newAssemblyChargeOrFull', ref.assemblyConfig.assembledCharge ?? ref.assemblyConfig.assemblyCharge ?? 150);
                setInputValue('newAssemblyPrepDays', ref.assemblyConfig.extraPrepDays ?? 2);
                setInputValue('newAssemblyPieces', ref.assemblyConfig.pieces || '');
                setInputValue('newAssemblyTime', ref.assemblyConfig.duration || ref.assemblyConfig.buildTime || '');
                setInputValue('newAssemblyDifficulty', ref.assemblyConfig.difficulty || 'Beginner');
              }
            }
            const persCb = document.getElementById('newProdPersonalizable');
            if (persCb) persCb.checked = !!ref.isPersonalizable;
            createAutofillExtras = {
              optionGroups: JSON.parse(JSON.stringify(ref.optionGroups || [])),
              personalizationFields: JSON.parse(JSON.stringify(ref.personalizationFields || [])),
              specifications: JSON.parse(JSON.stringify(ref.specifications || {}))
            };
            window.GravoraAdminPresets?.updateCreateAutoMetadata?.();
            showProductToast(`Auto-filled fields from "${ref.familyName || ref.familyId}" reference model.`);
          }
        }
      }
    }
  }

  function resolveFamilySelection(mode) {
    const sel = document.getElementById(mode === 'new' ? 'newProdFamilySelect' : 'editProdFamilySelect');
    const customInput = document.getElementById(mode === 'new' ? 'newProdNewFamilyName' : 'editProdNewFamilyName');
    if (!sel || !sel.value) return { familyId: '', familyName: '' };
    if (sel.value === '__new__') {
      const famName = customInput ? customInput.value.trim() : '';
      if (!famName) return { familyId: '', familyName: '' };
      const famId = famName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      return { familyId: famId, familyName: famName };
    }
    const found = getAllFamiliesList().find(f => f.id === sel.value);
    return { familyId: sel.value, familyName: found ? found.name : sel.value };
  }

  function toggleAssemblyEditor() {
    const enabled = document.getElementById('editAssemblyEnabled')?.checked || false;
    const wrap = document.getElementById('editAssemblyFieldsWrap');
    if (wrap) wrap.style.display = enabled ? 'block' : 'none';
    const mode = document.getElementById('editAssemblyPricingMode')?.value || 'fixed_charge';
    const lbl = document.getElementById('editAssemblyChargeLabel');
    if (lbl) lbl.textContent = mode === 'independent' ? 'Assembled Total Price (₹)' : 'Assembly Charge (+₹)';
    updateV3LivePreview();
  }

  function toggleCreateAssemblyEditor() {
    const enabled = document.getElementById('newProdAssemblyEnabled')?.checked || false;
    const wrap = document.getElementById('newAssemblyFieldsWrap');
    if (wrap) wrap.style.display = enabled ? 'block' : 'none';
    const mode = document.getElementById('newAssemblyPricingMode')?.value || 'fixed_charge';
    const lbl = document.getElementById('newAssemblyChargeLabel');
    if (lbl) lbl.textContent = mode === 'independent' ? 'Assembled Total Price (₹)' : 'Assembly Charge (+₹)';
  }

  function readCreateAssemblyFormConfig(basePrice) {
    const enabled = document.getElementById('newProdAssemblyEnabled')?.checked || false;
    if (!enabled) return { enabled: false };
    const pricingMode = document.getElementById('newAssemblyPricingMode')?.value || 'fixed_charge';
    const diyPrice = parseInt(document.getElementById('newAssemblyDiyPrice')?.value, 10) || basePrice || 0;
    const chargeOrFull = parseInt(document.getElementById('newAssemblyChargeOrFull')?.value, 10) || 0;
    const assemblyCharge = pricingMode === 'independent' ? Math.max(0, chargeOrFull - diyPrice) : chargeOrFull;
    const assembledPrice = pricingMode === 'independent' ? chargeOrFull : (diyPrice + assemblyCharge);
    return {
      enabled: true,
      enableDiy: true,
      enableAssembled: true,
      pricingMode,
      diyPrice,
      assemblyCharge,
      assembledCharge: assemblyCharge,
      assembledPrice,
      extraPrepDays: parseInt(document.getElementById('newAssemblyPrepDays')?.value, 10) || 2,
      pieces: parseInt(document.getElementById('newAssemblyPieces')?.value, 10) || null,
      duration: (document.getElementById('newAssemblyTime')?.value || '').trim(),
      difficulty: document.getElementById('newAssemblyDifficulty')?.value || 'Beginner',
      glueIncluded: document.getElementById('newAssemblyGlue')?.checked !== false,
      toolsRequired: 'None needed'
    };
  }

  function readAssemblyFormConfig(basePrice) {
    const enabled = document.getElementById('editAssemblyEnabled')?.checked || false;
    if (!enabled) return { enabled: false };
    const pricingMode = document.getElementById('editAssemblyPricingMode')?.value || 'fixed_charge';
    const diyPrice = parseInt(document.getElementById('editAssemblyDiyPrice')?.value, 10) || basePrice || 0;
    const chargeOrFull = parseInt(document.getElementById('editAssemblyChargeOrFull')?.value, 10) || 0;
    const assemblyCharge = pricingMode === 'independent' ? Math.max(0, chargeOrFull - diyPrice) : chargeOrFull;
    const assembledPrice = pricingMode === 'independent' ? chargeOrFull : (diyPrice + assemblyCharge);

    return {
      enabled: true,
      enableDiy: true,
      enableAssembled: true,
      pricingMode,
      diyPrice,
      assemblyCharge,
      assembledCharge: assemblyCharge,
      assembledPrice,
      extraPrepDays: parseInt(document.getElementById('editAssemblyPrepDays')?.value, 10) || 0,
      pieces: parseInt(document.getElementById('editAssemblyPieces')?.value, 10) || null,
      buildTime: (document.getElementById('editAssemblyTime')?.value || '').trim(),
      difficulty: document.getElementById('editAssemblyDifficulty')?.value || 'Beginner',
      toolsRequired: (document.getElementById('editAssemblyTools')?.value || '').trim(),
      packageSize: (document.getElementById('editAssemblyPkgSize')?.value || '').trim(),
      tutorialUrl: (document.getElementById('editAssemblyTutorial')?.value || '').trim(),
      glueIncluded: document.getElementById('editAssemblyGlue')?.checked !== false,
      diyImage: (document.getElementById('editAssemblyDiyPhoto')?.value || '').trim(),
      assembledImage: (document.getElementById('editAssemblyFullPhoto')?.value || '').trim()
    };
  }

  function renderEditingOptionGroups() {
    const container = document.getElementById('editingOptionGroupsContainer');
    if (!container) return;
    if (!editingOptionGroups || editingOptionGroups.length === 0) {
      container.innerHTML = '<div style="color: var(--admin-muted); font-size: 0.8125rem; margin-bottom: 8px;">No custom option groups added yet.</div>';
      updateV3LivePreview();
      return;
    }

    container.innerHTML = editingOptionGroups.map((grp, gIdx) => {
      const grpName = grp.name || grp.label || '';
      const grpChoices = grp.choices || grp.options || [];
      return `
      <div style="border: 1px solid var(--admin-border); border-radius: 8px; padding: 10px; margin-bottom: 10px; background: #fff;">
        <div class="admin-form-grid-3" style="margin-bottom: 8px;">
          <div class="login-field" style="margin-bottom: 0;">
            <label style="font-size: 0.72rem;">Group Label</label>
            <input type="text" class="table-input" value="${escapeHtml(grpName)}" placeholder="e.g. Wood Finish" oninput="GravoraAdminProducts.updateOptionGroupField(${gIdx}, 'name', this.value)">
          </div>
          <div class="login-field" style="margin-bottom: 0;">
            <label style="font-size: 0.72rem;">Control Type</label>
            <select class="table-input" onchange="GravoraAdminProducts.updateOptionGroupField(${gIdx}, 'type', this.value)">
              <option value="radio" ${grp.type === 'radio' ? 'selected' : ''}>Single Select (Chips)</option>
              <option value="select" ${grp.type === 'select' ? 'selected' : ''}>Dropdown</option>
              <option value="checkbox" ${grp.type === 'checkbox' ? 'selected' : ''}>Multi-Select Add-ons</option>
            </select>
          </div>
          <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 8px;">
            <label style="display: flex; align-items: center; gap: 6px; font-size: 0.75rem; margin: 0 0 6px;">
              <input type="checkbox" ${grp.required ? 'checked' : ''} onchange="GravoraAdminProducts.updateOptionGroupField(${gIdx}, 'required', this.checked)">
              Required
            </label>
            <button type="button" class="btn-delete-variant" onclick="GravoraAdminProducts.deleteOptionGroup(${gIdx})" title="Remove group">✕</button>
          </div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          ${grpChoices.map((opt, oIdx) => `
            <div style="display: grid; grid-template-columns: 1.4fr 95px 80px 34px; gap: 6px; align-items: center;">
              <input type="text" class="table-input" value="${escapeHtml(opt.label || '')}" placeholder="Choice label" oninput="GravoraAdminProducts.updateOptionChoiceField(${gIdx}, ${oIdx}, 'label', this.value)">
              <input type="number" class="table-input" value="${opt.priceOffset || 0}" step="10" placeholder="+₹" oninput="GravoraAdminProducts.updateOptionChoiceField(${gIdx}, ${oIdx}, 'priceOffset', this.value)">
              <input type="text" class="table-input" value="${escapeHtml(opt.colorHex || '')}" placeholder="#hex" oninput="GravoraAdminProducts.updateOptionChoiceField(${gIdx}, ${oIdx}, 'colorHex', this.value)">
              <button type="button" class="btn-delete-variant" onclick="GravoraAdminProducts.deleteOptionChoice(${gIdx}, ${oIdx})">✕</button>
            </div>
          `).join('')}
        </div>
        <button type="button" class="tab-btn" onclick="GravoraAdminProducts.addOptionChoice(${gIdx})" style="margin-top: 8px; padding: 4px 10px; font-size: 0.72rem;">+ Add Choice</button>
      </div>
    `;
    }).join('');
    updateV3LivePreview();
  }

  function addOptionGroup() {
    editingOptionGroups.push({
      id: `grp_${Date.now()}`,
      name: `Option Group ${editingOptionGroups.length + 1}`,
      type: 'radio',
      required: false,
      choices: [{ id: `opt_${Date.now()}_1`, label: 'Standard', priceOffset: 0, colorHex: '' }]
    });
    renderEditingOptionGroups();
  }

  function deleteOptionGroup(gIdx) {
    editingOptionGroups.splice(gIdx, 1);
    renderEditingOptionGroups();
  }

  function updateOptionGroupField(gIdx, field, value) {
    if (!editingOptionGroups[gIdx]) return;
    editingOptionGroups[gIdx][field] = value;
    updateV3LivePreview();
  }

  function addOptionChoice(gIdx) {
    const grp = editingOptionGroups[gIdx];
    if (!grp) return;
    grp.choices = grp.choices || grp.options || [];
    grp.choices.push({ id: `opt_${Date.now()}`, label: `Choice ${grp.choices.length + 1}`, priceOffset: 0, colorHex: '' });
    renderEditingOptionGroups();
  }

  function deleteOptionChoice(gIdx, oIdx) {
    const grp = editingOptionGroups[gIdx];
    const list = grp && (grp.choices || grp.options);
    if (!list) return;
    list.splice(oIdx, 1);
    renderEditingOptionGroups();
  }

  function updateOptionChoiceField(gIdx, oIdx, field, value) {
    const grp = editingOptionGroups[gIdx];
    const list = grp && (grp.choices || grp.options);
    if (!list || !list[oIdx]) return;
    list[oIdx][field] = field === 'priceOffset' ? (parseInt(value, 10) || 0) : value;
    updateV3LivePreview();
  }

  function updateV3LivePreview() {
    const previewEl = document.getElementById('adminV3LivePreview');
    if (!previewEl) return;
    const basePrice = parseInt(document.getElementById('editProdPrice')?.value, 10) || 0;
    const asm = readAssemblyFormConfig(basePrice);
    const mockProd = { price: basePrice, variants: editingVariants, assemblyConfig: asm, optionGroups: editingOptionGroups };
    const minPrice = window.GravoraConfigurator ? window.GravoraConfigurator.getMinPrice(mockProd) : basePrice;
    const asmPart = asm.enabled
      ? `DIY Kit: <b>₹${asm.diyPrice}</b> • Fully Assembled: <b>₹${asm.assembledPrice}</b>`
      : `Standard Pricing: <b>From ₹${minPrice}</b>`;
    const groupsSummary = editingOptionGroups.length
      ? editingOptionGroups.map(g => `${escapeHtml(g.name || g.label)} (${((g.choices || g.options) || []).length})`).join(', ')
      : 'None';
    previewEl.innerHTML = `<strong>Live Customer Preview:</strong> ${asmPart} &nbsp;|&nbsp; Option Groups: <b>${groupsSummary}</b>`;
  }

  // =========================================================================
  // 6. SAVE PRODUCT EDITS & SYNC
  // =========================================================================
  async function handleSaveProductEdit(e) {
    e.preventDefault();
    if (!editingProductId) return;

    const p = currentProducts.find(x => x.id === editingProductId);
    if (!p) return;

    // Read form values
    const newName = document.getElementById('editProdName').value.trim();
    const newCat = document.getElementById('editProdCategory').value.trim();
    const newMatCat = document.getElementById('editProdMaterialCategory').value.trim();
    const newMatDetails = document.getElementById('editProdMaterialDetails').value.trim();
    const newPrice = parseInt(document.getElementById('editProdPrice').value, 10) || p.price;
    const newDims = document.getElementById('editProdDimensions').value.trim();
    const newStatus = document.getElementById('editProdStatus').value.trim();
    const newShortDesc = document.getElementById('editProdShortDesc').value.trim();
    const newDesc = document.getElementById('editProdDescription').value.trim();
    const isPersonalizable = document.getElementById('editProdPersonalizable')?.checked || false;
    const isFeatured = document.getElementById('editProdFeatured')?.checked !== false;
    const fam = resolveFamilySelection('edit');
    const modelName = (document.getElementById('editProdModelName')?.value || '').trim();
    const mfgDays = parseInt(document.getElementById('editProdMfgDays')?.value, 10) || 2;
    const asmConfig = readAssemblyFormConfig(newPrice);

    // Apply updates
    p.name = newName;
    p.category = newCat;
    p.categories = [newCat];
    p.materialCategory = newMatCat;
    p.material = newMatDetails;
    p.price = newPrice;
    delete p.priceNote;
    p.dimensions = newDims;
    p.status = newStatus;
    p.shortDescription = newShortDesc;
    p.description = newDesc;
    p.isPersonalizable = isPersonalizable;
    p.featured = isFeatured;
    p.familyId = fam.familyId;
    p.familyName = fam.familyName;
    p.modelName = modelName || newName;
    p.manufacturingDays = mfgDays;
    p.assemblyConfig = asmConfig;
    p.optionGroups = editingOptionGroups;
    p.images = editingImages;
    p.variants = editingVariants;

    if (fam.familyId && Array.isArray(window.GRAVORA_FAMILIES) && !window.GRAVORA_FAMILIES.some(f => f.id === fam.familyId)) {
      window.GRAVORA_FAMILIES.push({
        id: fam.familyId,
        name: fam.familyName,
        category: newCat,
        image: editingImages[0] ? editingImages[0].url : ''
      });
    }

    // Save and recompile
    if (!await saveCatalogChanges()) return;
    closeEditModal();
    updateCatalogKpiStats();
    renderProductsList();
    showProductToast(`✔ "${p.name}" updated successfully!`);
  }

  // =========================================================================
  // 7. QUICK ADD VARIANT / DESIGN MODAL
  // =========================================================================
  function openQuickVariantModal(productId) {
    activeVariantProductId = productId;
    const p = currentProducts.find(x => x.id === productId);
    if (!p) return;

    const titleEl = document.getElementById('quickVariantProdTitle');
    if (titleEl) titleEl.textContent = p.name;

    const nameInput = document.getElementById('quickVariantName');
    if (nameInput) nameInput.value = '';

    const priceInput = document.getElementById('quickVariantPriceOffset');
    if (priceInput) priceInput.value = 0;

    const modal = document.getElementById('quickVariantModal');
    if (modal) modal.style.display = 'flex';
  }

  function closeQuickVariantModal() {
    const modal = document.getElementById('quickVariantModal');
    if (modal) modal.style.display = 'none';
    activeVariantProductId = null;
  }

  async function handleQuickVariantSubmit(e) {
    e.preventDefault();
    if (!activeVariantProductId) return;

    const p = currentProducts.find(x => x.id === activeVariantProductId);
    if (!p) return;

    const name = document.getElementById('quickVariantName').value.trim();
    const priceOffset = parseInt(document.getElementById('quickVariantPriceOffset').value, 10) || 0;
    const imageInput = document.getElementById('quickVariantImageFile');

    if (!name) {
      alert('Please enter a design name (e.g. "Vintage Mountain Compass", "Dark Walnut Finish").');
      return;
    }

    let imgUrl = (p.images && p.images[0]) ? p.images[0].url : '';
    if (imageInput && imageInput.files && imageInput.files[0]) {
      const file = imageInput.files[0];
      const cleanName = `variant_${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      imgUrl = await uploadProductPhoto(file, cleanName, { category: p.category, slug: p.slug || p.id });
    }

    if (!p.variants) p.variants = [];

    const newVariant = {
      id: `var_${Date.now()}`,
      name: name,
      priceOffset: priceOffset,
      image: imgUrl
    };

    p.variants.push(newVariant);

    if (!await saveCatalogChanges()) return;
    closeQuickVariantModal();
    updateCatalogKpiStats();
    renderProductsList();
    showProductToast(`✔ Design variant "${name}" added to ${p.name}!`);
  }

  // =========================================================================
  // 8. ADD BRAND NEW PRODUCT / CREATION (e.g. New Keychain, Decor, etc.)
  // =========================================================================
  function openCreateProductModal() {
    const form = document.getElementById('productCreateForm');
    if (form) form.reset();

    // Auto-calculate next ID
    const maxNum = currentProducts.reduce((max, p) => {
      const match = p.id.match(/GRV-(\d+)/);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 20);
    const nextId = `GRV-${String(maxNum + 1).padStart(3, '0')}`;
    setInputValue('newProdId', nextId);

    populateFamilyDropdown('newProdFamilySelect', '');
    const newFamWrap = document.getElementById('newProdNewFamilyWrap');
    if (newFamWrap) newFamWrap.style.display = 'none';
    onFamilySelectChange('new');
    toggleCreateAssemblyEditor();

    const modal = document.getElementById('productCreateModal');
    if (modal) modal.style.display = 'flex';
    window.GravoraAdminPresets?.resetCreateSources();
    window.GravoraAdminPresets?.updateCreateAutoMetadata();
  }

  let pendingCreatePublishStatus = 'published';
  function submitCreateWithStatus(pubStatus) {
    pendingCreatePublishStatus = pubStatus === 'draft' ? 'draft' : 'published';
    document.getElementById('productCreateForm')?.requestSubmit();
  }

  function closeCreateProductModal() {
    const modal = document.getElementById('productCreateModal');
    if (modal) modal.style.display = 'none';
  }

  async function handleCreateNewProduct(e) {
    e.preventDefault();
    const pubStatus = pendingCreatePublishStatus || 'published';
    pendingCreatePublishStatus = 'published';

    if (pubStatus === 'published' && window.GravoraAdminPresets?.validatePrePublish) {
      const missing = window.GravoraAdminPresets.validatePrePublish();
      if (missing.length > 0) {
        alert(`Pre-publish checklist incomplete:\n• ${missing.join('\n• ')}\n\nUse "Save as Draft" to save incomplete products.`);
        return;
      }
    }

    const name = document.getElementById('newProdName').value.trim();
    const id = document.getElementById('newProdId').value.trim();
    const category = document.getElementById('newProdCategory').value.trim();
    const materialCategory = document.getElementById('newProdMaterialCategory').value.trim();
    const material = document.getElementById('newProdMaterialDetails').value.trim();
    const dimensions = (document.getElementById('newProdDimensions')?.value || '').trim();
    const laserDetails = (document.getElementById('newProdLaserDetails')?.value || '').trim();
    const careInstructions = (document.getElementById('newProdCareInstructions')?.value || '').trim();
    const deliveryInfo = (document.getElementById('newProdDeliveryInfo')?.value || '').trim();
    const rawTags = (document.getElementById('newProdTags')?.value || '').trim();
    const tags = rawTags ? rawTags.split(',').map(t => t.trim()).filter(Boolean) : [];
    const price = parseInt(document.getElementById('newProdPrice').value, 10) || 0;

    const status = document.getElementById('newProdStatus').value.trim() || 'Ready to Ship';
    const shortDescription = document.getElementById('newProdShortDesc').value.trim();
    const description = document.getElementById('newProdDescription').value.trim();
    const isPersonalizable = document.getElementById('newProdPersonalizable')?.checked || false;
    const isFeatured = document.getElementById('newProdFeatured')?.checked !== false;
    const fam = resolveFamilySelection('new');
    const modelName = (document.getElementById('newProdModelName')?.value || '').trim();
    const mfgDays = parseInt(document.getElementById('newProdMfgDays')?.value, 10) || 2;
    const newAsmConfig = readCreateAssemblyFormConfig(price);
    const initialDesign = document.getElementById('newProdInitialDesign')?.value.trim() || 'Standard Handcrafted Design';

    if (!name || !price) {
      alert('Please enter a product name and price.');
      return;
    }

    const customSlug = (document.getElementById('newProdSlug')?.value || '').trim();
    const slug = customSlug || name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    // Process photo uploads
    const photoInput = document.getElementById('newProdPhotoFiles');
    const images = [];

    if (photoInput && photoInput.files && photoInput.files.length > 0) {
      for (const file of Array.from(photoInput.files)) {
        const cleanName = `new_${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
        const url = await uploadProductPhoto(file, cleanName, { category, slug });

        images.push({
          url: url,
          caption: `${name} Display`,
          isPrimary: images.length === 0
        });
      }
    } else {
      images.push({
        url: 'assets/hero-multi-material.jpg',
        caption: `${name} Display`,
        isPrimary: true
      });
    }

    const rawNewProduct = {
      id: id,
      name: name,
      slug: slug,
      category: category,
      categories: [category],
      materialCategory: materialCategory,
      material: material,
      shortDescription: shortDescription,
      description: description,
      price: price,
      currency: "INR",
      dimensions: dimensions,
      laserDetails: laserDetails,
      careInstructions: careInstructions,
      deliveryInfo: deliveryInfo,
      status: status || "Available to Order",
      publishStatus: pubStatus,
      seoTitle: (document.getElementById('newProdSeoTitle')?.value || '').trim(),
      seoDescription: (document.getElementById('newProdSeoDesc')?.value || '').trim(),
      presetRefs: window.GravoraAdminPresets?.getPresetRefs?.() || {},
      fieldSources: window.GravoraAdminPresets?.getFieldSources?.() || {},
      isConcept: false,
      isPersonalizable: isPersonalizable,
      personalizationFields: createAutofillExtras.personalizationFields || [],
      familyId: fam.familyId,
      familyName: fam.familyName,
      modelName: modelName || name,
      manufacturingDays: mfgDays,
      assemblyConfig: newAsmConfig,
      optionGroups: createAutofillExtras.optionGroups || [],
      specifications: createAutofillExtras.specifications || {},
      variants: [
        {
          id: 'design_1',
          name: initialDesign,
          priceOffset: 0,
          image: images[0].url
        }
      ],
      images: images,
      featured: isFeatured,
      tags: tags
    };
    const newProduct = window.GravoraProductSchema
      ? window.GravoraProductSchema.normalizeProduct(rawNewProduct, currentProducts)
      : rawNewProduct;
    createAutofillExtras = { optionGroups: [], personalizationFields: [], specifications: {} };

    currentProducts.unshift(newProduct);

    if (!await saveCatalogChanges()) return;
    closeCreateProductModal();
    updateCatalogKpiStats();
    renderProductsList();
    showProductToast(`🎉 New product "${name}" added to catalog!`);
  }

  // Delete product
  async function deleteProduct(productId) {
    const p = currentProducts.find(x => x.id === productId);
    if (!p) return;

    if (!confirm(`Are you sure you want to delete "${p.name}" (${p.id})? This will remove it from the catalog.`)) {
      return;
    }

    currentProducts = currentProducts.filter(x => x.id !== productId);
    if (!await saveCatalogChanges()) return;
    updateCatalogKpiStats();
    renderProductsList();
    showProductToast(`Product "${p.name}" deleted.`);
  }

  // =========================================================================
  // 9. PERSISTENCE ENGINE (Server API + LocalStorage Sync)
  // =========================================================================
  function slugifyStoragePart(str, fallback) {
    return String(str || fallback || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback || 'item';
  }

  async function renderWebpBlob(img, targetW, maxEdge) {
    const canvas = document.createElement('canvas');
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (targetW) {
      const scale = Math.min(1, targetW / w);
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));
    } else if (maxEdge && Math.max(w, h) > maxEdge) {
      const scale = maxEdge / Math.max(w, h);
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));
    }
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Browser could not encode WebP image.'));
      }, 'image/webp', 0.82);
    });
  }

  async function encodeProductWebpSet(fileOrCompressed) {
    const srcUrl = fileOrCompressed instanceof File || fileOrCompressed instanceof Blob
      ? URL.createObjectURL(fileOrCompressed)
      : fileOrCompressed.dataUrl;
    const shouldRevoke = fileOrCompressed instanceof File || fileOrCompressed instanceof Blob;
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode image file.'));
        el.src = srcUrl;
      });
      const widths = [320, 480, 768, 1200];
      const results = [];
      for (const w of widths) {
        results.push({ suffix: `-${w}w.webp`, blob: await renderWebpBlob(img, w, null) });
      }
      results.push({ suffix: '.webp', blob: await renderWebpBlob(img, null, 1600) });
      return results;
    } finally {
      if (shouldRevoke) URL.revokeObjectURL(srcUrl);
    }
  }

  async function uploadProductPhoto(fileOrCompressed, cleanFilename, meta = {}) {
    const supabase = await window.GravoraAdminSecurity?.assert();
    if (!supabase) throw new Error('Administrator authorization is required to upload catalog images.');
    const bucketName = window.GRAVORA_SUPABASE_CONFIG?.catalogBucket || 'catalog-images';
    const catSlug = slugifyStoragePart(meta.category, 'uncategorized');
    const prodSlug = slugifyStoragePart(meta.slug, 'product');
    const rawStem = String(cleanFilename || 'image').replace(/\.[^.]+$/, '');
    const safeStem = slugifyStoragePart(rawStem, 'image');
    const uniqueSuffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const baseStoragePath = `catalog/${catSlug}/${prodSlug}/${safeStem}_${uniqueSuffix}`;

    showProductToast('Encoding responsive WebP widths...');
    const blobs = await encodeProductWebpSet(fileOrCompressed);
    let fullUrl = '';

    for (let i = 0; i < blobs.length; i++) {
      const item = blobs[i];
      const storagePath = `${baseStoragePath}${item.suffix}`;
      showProductToast(`Uploading image (${i + 1}/${blobs.length})...`);
      const { data, error } = await supabase.storage.from(bucketName).upload(storagePath, item.blob, {
        contentType: 'image/webp',
        cacheControl: '31536000',
        upsert: false
      });
      if (error || !data) {
        throw new Error(error?.message || `Upload failed for ${storagePath}`);
      }
      if (item.suffix === '.webp') {
        fullUrl = supabase.storage.from(bucketName).getPublicUrl(storagePath).data.publicUrl;
      }
    }
    showProductToast('✔ Uploaded all responsive WebP sizes.');
    return fullUrl;
  }

  async function deleteStorageImageIfUnused(imageUrl, excludingProductId) {
    if (!imageUrl || !String(imageUrl).includes('/storage/v1/object/public/catalog-images/catalog/')) return;
    const cleanUrl = String(imageUrl).split('?')[0];
    const inUseElsewhere = currentProducts.some(p => {
      if (p.id === excludingProductId) return false;
      const urls = [
        ...(p.images || []).map(i => i?.url),
        ...(p.variants || []).map(v => v?.image),
        p.assemblyConfig?.diyImage,
        p.assemblyConfig?.assembledImage
      ].filter(Boolean).map(u => String(u).split('?')[0]);
      return urls.includes(cleanUrl);
    });
    const stillInEditing = editingImages.some(i => String(i?.url || '').split('?')[0] === cleanUrl)
      || editingVariants.some(v => String(v?.image || '').split('?')[0] === cleanUrl);
    if (inUseElsewhere || stillInEditing) return;

    try {
      const supabase = await window.GravoraAdminSecurity?.assert();
      if (!supabase) return;
      const bucketName = window.GRAVORA_SUPABASE_CONFIG?.catalogBucket || 'catalog-images';
      const marker = `/storage/v1/object/public/${bucketName}/`;
      const idx = cleanUrl.indexOf(marker);
      if (idx === -1) return;
      const relPath = cleanUrl.slice(idx + marker.length);
      if (!relPath.startsWith('catalog/')) return;
      const stem = relPath.replace(/-(320|480|768|1200)w\.webp$/i, '.webp').replace(/\.webp$/i, '');
      const paths = [`${stem}-320w.webp`, `${stem}-480w.webp`, `${stem}-768w.webp`, `${stem}-1200w.webp`, `${stem}.webp`];
      await supabase.storage.from(bucketName).remove(paths);
    } catch (err) {
      console.warn('[Gravora Admin] Storage cleanup warning:', err);
    }
  }

  function stableCatalogValue(value) {
    if (Array.isArray(value)) return value.map(stableCatalogValue);
    if (value && typeof value === 'object') {
      return Object.keys(value).sort().reduce((sorted, key) => {
        sorted[key] = stableCatalogValue(value[key]);
        return sorted;
      }, {});
    }
    return value;
  }

  async function saveCatalogChanges() {
    if (!catalogReady) {
      showProductToast('Catalog data was not loaded from Supabase. Nothing was saved.');
      return false;
    }
    try {
      const supabase = await window.GravoraAdminSecurity?.assert();
      if (!supabase) throw new Error('Administrator authorization is required.');
      currentProducts.forEach(product => { delete product.priceNote; });
      const { data, error } = await supabase
        .from('catalog_state')
        .upsert({ id: 'main', products: currentProducts, updated_at: new Date().toISOString() }, { onConflict: 'id' })
        .select('products, updated_at')
        .single();
      if (error) throw error;
      if (!Array.isArray(data?.products)
        || JSON.stringify(stableCatalogValue(data.products)) !== JSON.stringify(stableCatalogValue(currentProducts))) {
        throw new Error('Supabase did not return the saved catalog values.');
      }
      currentProducts = data.products;
      window.GRAVORA_PRODUCTS = currentProducts;
      window.GravoraCatalogSync?.applyLiveCatalog(currentProducts);
      catalogReady = true;
      return true;
    } catch (error) {
      catalogReady = false;
      showProductToast(`Catalog save failed: ${error.message || 'Supabase did not confirm the update.'}`);
      await loadCatalogData();
      console.error('[Gravora Admin] Supabase catalog save failed:', error);
      return false;
    }
  }

  window.triggerSaveAndRebuild = async function() {
    const btn = document.getElementById('btnSaveRebuild');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = 'Rebuilding Storefront... ⏳';
    }

    try {
      if (await saveCatalogChanges()) {
        showProductToast('✔ Storefront catalog saved and synchronized with Supabase.');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '💾 Save &amp; Rebuild Storefront';
      }
    }
  };

  window.exportCatalogJson = function() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentProducts, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", "gravora_products_catalog.json");
    dlAnchor.click();
    showProductToast('📥 Catalog JSON exported successfully!');
  };

  // Canvas Image Compression Helper (max 1600px WebP, <200 KB target)
  function compressPhoto(file, maxWidth = 1600, maxHeight = 1600, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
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
          ctx.drawImage(img, 0, 0, width, height);
          let q = quality;
          let dataUrl = canvas.toDataURL('image/webp', q);
          while (dataUrl.length > 270000 && q > 0.45) {
            q -= 0.1;
            dataUrl = canvas.toDataURL('image/webp', q);
          }
          resolve({ dataUrl, width, height });
        };
        img.onerror = () => reject(new Error('Image decode error'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsDataURL(file);
    });
  }

  function getSelectedBulkIds() {
    return Array.from(document.querySelectorAll('.bulk-prod-checkbox:checked')).map(cb => cb.value);
  }

  async function bulkSetPublishStatus(pubStatus) {
    const ids = getSelectedBulkIds();
    if (ids.length === 0) { alert('Select at least one product first.'); return; }
    currentProducts.forEach(p => {
      if (ids.includes(p.id)) p.publishStatus = pubStatus;
    });
    if (!await saveCatalogChanges()) return;
    renderProductsList();
    showProductToast(`Updated ${ids.length} product(s) to ${pubStatus}.`);
  }

  async function bulkApplyMaterialPreset() {
    const ids = getSelectedBulkIds();
    const matId = document.getElementById('bulkMaterialSelect')?.value;
    if (ids.length === 0 || !matId) { alert('Select products and a material preset.'); return; }
    const mat = window.GravoraAdminPresets?.getAllPresets()?.materials?.find(m => m.id === matId);
    if (!mat) return;
    currentProducts.forEach(p => {
      if (ids.includes(p.id)) {
        if (mat.data?.material) p.material = mat.data.material;
        if (mat.data?.materialCategory) p.materialCategory = mat.data.materialCategory;
        p.presetRefs = Object.assign({}, p.presetRefs || {}, { material: matId });
      }
    });
    if (!await saveCatalogChanges()) return;
    renderProductsList();
    showProductToast(`Applied "${mat.name}" to ${ids.length} product(s).`);
  }

  async function bulkDuplicateSelected() {
    const ids = getSelectedBulkIds();
    if (ids.length === 0) { alert('Select at least one product to duplicate.'); return; }
    ids.forEach(id => {
      const src = currentProducts.find(p => p.id === id);
      if (!src) return;
      const copy = JSON.parse(JSON.stringify(src));
      copy.id = `GRV-${Date.now().toString().slice(-4)}`;
      copy.name = `${src.name} (Copy)`;
      copy.slug = `${src.slug}-copy-${Date.now().toString().slice(-3)}`;
      copy.publishStatus = 'draft';
      currentProducts.unshift(copy);
    });
    if (!await saveCatalogChanges()) return;
    updateCatalogKpiStats();
    renderProductsList();
    showProductToast(`Duplicated ${ids.length} product(s) as drafts.`);
  }

  // Helpers
  function setInputValue(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val;
  }

  function setElText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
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

  function showProductToast(msg) {
    const toast = document.getElementById('adminToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => {
      toast.style.display = 'none';
    }, 2800);
  }

  // Primary View Switcher between Reviews, Catalog, Presets, and Orders
  window.switchAdminMainView = function(viewName) {
    const views = {
      reviews: document.getElementById('reviewsView'),
      products: document.getElementById('productsView'),
      presets: document.getElementById('presetsView'),
      orders: document.getElementById('ordersView')
    };
    const btns = {
      reviews: document.getElementById('viewSwitchReviews'),
      products: document.getElementById('viewSwitchProducts'),
      presets: document.getElementById('viewSwitchPresets'),
      orders: document.getElementById('viewSwitchOrders')
    };
    Object.keys(views).forEach(k => {
      if (views[k]) views[k].style.display = k === viewName ? 'block' : 'none';
      if (btns[k]) btns[k].classList.toggle('active', k === viewName);
    });
    if (viewName === 'products') renderProductsList();
    if (viewName === 'presets') window.GravoraAdminPresets?.loadPresets();
    if (viewName === 'orders') window.GravoraAdminOrders?.loadOrders();
  };

  // Public exports for HTML button hooks
  window.GravoraAdminProducts = {
    init: initProductsManager,
    loadCatalogData: loadCatalogData,
    renderProductsList: renderProductsList,
    openEditModal: openEditModal,
    closeEditModal: closeEditModal,
    makeImagePrimary: makeImagePrimary,
    removeEditingImage: removeEditingImage,
    handleAddPhotoToEditingProduct: handleAddPhotoToEditingProduct,
    updateVariantName: updateVariantName,
    updateVariantPrice: updateVariantPrice,
    updateVariantImage: updateVariantImage,
    deleteVariantRow: deleteVariantRow,
    addEmptyVariantRow: addEmptyVariantRow,
    openQuickVariantModal: openQuickVariantModal,
    closeQuickVariantModal: closeQuickVariantModal,
    openAddPhotoToProduct: function(productId) {
      this.openEditModal(productId);
      document.getElementById('editProductPhotoFileInput')?.click();
    },
    openCreateProductModal: openCreateProductModal,
    closeCreateProductModal: closeCreateProductModal,
    deleteProduct: deleteProduct,
    onFamilySelectChange: onFamilySelectChange,
    toggleAssemblyEditor: toggleAssemblyEditor,
    toggleCreateAssemblyEditor: toggleCreateAssemblyEditor,
    refreshEditPriceLabel: function() {
      const price = parseInt(document.getElementById('editProdPrice')?.value, 10) || 0;
      const asm = readAssemblyFormConfig(price);
      const min = window.GravoraConfigurator
        ? window.GravoraConfigurator.getMinPrice({ price, variants: editingVariants, assemblyConfig: asm, optionGroups: editingOptionGroups })
        : price;
      setInputValue('editProdPriceNote', min > 0 ? `From ₹${new Intl.NumberFormat('en-IN').format(min)}` : 'Price on request');
      toggleAssemblyEditor();
    },
    addOptionGroup: addOptionGroup,
    deleteOptionGroup: deleteOptionGroup,
    updateOptionGroupField: updateOptionGroupField,
    addOptionChoice: addOptionChoice,
    deleteOptionChoice: deleteOptionChoice,
    updateOptionChoiceField: updateOptionChoiceField,
    submitCreateWithStatus: submitCreateWithStatus,
    bulkSetPublishStatus: bulkSetPublishStatus,
    bulkApplyMaterialPreset: bulkApplyMaterialPreset,
    bulkDuplicateSelected: bulkDuplicateSelected,
    showToast: showProductToast,
    saveCatalogExternal: async function(updatedList) {
      currentProducts = updatedList;
      return saveCatalogChanges();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    // Only init if dashboard container exists
    if (document.getElementById('dashboardSection')) {
      window.GravoraAdminProducts.init();
    }
  });
})();

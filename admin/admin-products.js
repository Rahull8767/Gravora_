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

  // Temporary container for editing images and variants
  let editingImages = [];
  let editingVariants = [];

  function initProductsManager() {
    loadCatalogData();
    setupProductEventListeners();
  }

  // =========================================================================
  // 1. DATA LOADING & INITIALIZATION
  // =========================================================================
  async function loadCatalogData() {
    let loaded = false;

    // 1. Try to load live catalog from Supabase Cloud first
    const supabase = window.GravoraSupabase?.getClient();
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('catalog_state')
          .select('products')
          .eq('id', 'main')
          .maybeSingle();

        if (!error && data && Array.isArray(data.products) && data.products.length > 0) {
          currentProducts = data.products;
          loaded = true;
          try {
            localStorage.setItem('gravora_custom_catalog', JSON.stringify(currentProducts));
          } catch (e) {}
        }
      } catch (e) {
        console.warn('[Gravora Admin] Cloud catalog fetch skipped:', e);
      }
    }

    // 2. Try to load from localStorage (for local edits)
    if (!loaded) {
      let localCatalog = null;
      try {
        const raw = localStorage.getItem('gravora_custom_catalog');
        if (raw) localCatalog = JSON.parse(raw);
      } catch (e) {
        console.warn('Could not read custom catalog from localStorage', e);
      }

      if (localCatalog && Array.isArray(localCatalog) && localCatalog.length > 0) {
        currentProducts = localCatalog;
      } else if (window.GRAVORA_PRODUCTS && window.GRAVORA_PRODUCTS.length > 0) {
        currentProducts = JSON.parse(JSON.stringify(window.GRAVORA_PRODUCTS));
      } else {
        // Fetch data/products.json directly
        try {
          const res = await fetch('../data/products.json');
          if (res.ok) {
            const db = await res.json();
            currentProducts = db.products || [];
          }
        } catch (err) {
          console.error('Failed to fetch data/products.json', err);
        }
      }
    }

    // Keep window.GRAVORA_PRODUCTS synchronized
    window.GRAVORA_PRODUCTS = currentProducts;

    populateCatalogFilterDropdowns();
    updateCatalogKpiStats();
    renderProductsList();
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
              <span class="badge-sku">${p.id}</span>
              <span class="badge-status ${p.status ? p.status.toLowerCase().replace(/\\s+/g, '-') : 'ready'}">${escapeHtml(p.status || 'Ready to Ship')}</span>
              <span class="badge-mat">${escapeHtml(p.materialCategory ? p.materialCategory.toUpperCase() : 'WOOD')}</span>
            </div>

            <h3 class="prod-row-title">${escapeHtml(p.name)}</h3>
            <div class="prod-row-category">Category: <b>${escapeHtml(p.category || 'Handcrafted Gift')}</b></div>

            <div class="prod-row-price-block">
              <span class="prod-row-price">₹${p.price}</span>
              <span class="prod-row-price-note">${escapeHtml(p.priceNote || '')}</span>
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

    // Fill form fields
    setInputValue('editProdName', p.name);
    setInputValue('editProdCategory', p.category || 'Personalized Gifts');
    setInputValue('editProdMaterialCategory', p.materialCategory || 'wood');
    setInputValue('editProdMaterialDetails', p.material || '');
    setInputValue('editProdPrice', p.price);
    setInputValue('editProdPriceNote', p.priceNote || `Starting at ₹${p.price}`);
    setInputValue('editProdDimensions', p.dimensions || '');
    setInputValue('editProdStatus', p.status || 'Ready to Ship');
    setInputValue('editProdShortDesc', p.shortDescription || '');
    setInputValue('editProdDescription', p.description || '');

    const customCheck = document.getElementById('editProdPersonalizable');
    if (customCheck) customCheck.checked = !!p.isPersonalizable;

    renderEditingImagesList();
    renderEditingVariantsTable();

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
    editingImages.splice(idx, 1);
    if (editingImages.length > 0 && !editingImages.some(img => img.isPrimary)) {
      editingImages[0].isPrimary = true;
    }
    renderEditingImagesList();
  }

  // Handle adding photos inside Edit modal
  async function handleAddPhotoToEditingProduct(files) {
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      try {
        // Compress image via Canvas helper
        const compressed = await compressPhoto(file);
        const cleanName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
        const finalUrl = await uploadProductPhoto(compressed, cleanName);

        editingImages.push({
          url: finalUrl,
          caption: file.name.replace(/\\.[^/.]+$/, ""),
          isPrimary: editingImages.length === 0
        });

      } catch (err) {
        console.error('Photo add error:', err);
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
  }

  function updateVariantImage(idx, val) {
    if (editingVariants[idx]) editingVariants[idx].image = val;
  }

  function deleteVariantRow(idx) {
    editingVariants.splice(idx, 1);
    renderEditingVariantsTable();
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
    const newPriceNote = document.getElementById('editProdPriceNote').value.trim();
    const newDims = document.getElementById('editProdDimensions').value.trim();
    const newStatus = document.getElementById('editProdStatus').value.trim();
    const newShortDesc = document.getElementById('editProdShortDesc').value.trim();
    const newDesc = document.getElementById('editProdDescription').value.trim();
    const isPersonalizable = document.getElementById('editProdPersonalizable')?.checked || false;

    // Apply updates
    p.name = newName;
    p.category = newCat;
    p.categories = [newCat];
    p.materialCategory = newMatCat;
    p.material = newMatDetails;
    p.price = newPrice;
    p.priceNote = newPriceNote;
    p.dimensions = newDims;
    p.status = newStatus;
    p.shortDescription = newShortDesc;
    p.description = newDesc;
    p.isPersonalizable = isPersonalizable;
    p.images = editingImages;
    p.variants = editingVariants;

    // Save and recompile
    await saveCatalogChanges();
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
      const compressed = await compressPhoto(file);
      const cleanName = `variant_${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      imgUrl = await uploadProductPhoto(compressed, cleanName);
    }

    if (!p.variants) p.variants = [];

    const newVariant = {
      id: `var_${Date.now()}`,
      name: name,
      priceOffset: priceOffset,
      image: imgUrl
    };

    p.variants.push(newVariant);

    await saveCatalogChanges();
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

    const modal = document.getElementById('productCreateModal');
    if (modal) modal.style.display = 'flex';
  }

  function closeCreateProductModal() {
    const modal = document.getElementById('productCreateModal');
    if (modal) modal.style.display = 'none';
  }

  async function handleCreateNewProduct(e) {
    e.preventDefault();
    const name = document.getElementById('newProdName').value.trim();
    const id = document.getElementById('newProdId').value.trim();
    const category = document.getElementById('newProdCategory').value.trim();
    const materialCategory = document.getElementById('newProdMaterialCategory').value.trim();
    const material = document.getElementById('newProdMaterialDetails').value.trim() || 'Natural Handcrafted Wood & Laser Engraved';
    const price = parseInt(document.getElementById('newProdPrice').value, 10) || 299;
    const priceNote = document.getElementById('newProdPriceNote').value.trim() || `Starting at ₹${price}`;
    const status = document.getElementById('newProdStatus').value.trim() || 'Ready to Ship';
    const shortDescription = document.getElementById('newProdShortDesc').value.trim();
    const description = document.getElementById('newProdDescription').value.trim();
    const isPersonalizable = document.getElementById('newProdPersonalizable')?.checked || false;
    const initialDesign = document.getElementById('newProdInitialDesign')?.value.trim() || 'Standard Handcrafted Design';

    if (!name || !price) {
      alert('Please enter a product name and price.');
      return;
    }

    const slug = name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    // Process photo uploads
    const photoInput = document.getElementById('newProdPhotoFiles');
    const images = [];

    if (photoInput && photoInput.files && photoInput.files.length > 0) {
      for (const file of Array.from(photoInput.files)) {
        const compressed = await compressPhoto(file);
        const cleanName = `new_${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
        const url = await uploadProductPhoto(compressed, cleanName);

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

    const newProduct = {
      id: id,
      name: name,
      slug: slug,
      category: category,
      categories: [category],
      materialCategory: materialCategory,
      material: material,
      shortDescription: shortDescription || `${name} — handcrafted with precision laser engraving.`,
      description: description || `Experience premium personalized gifting with Gravora's ${name}. Cut, finished, and hand-inspected in our workshop.`,
      price: price,
      currency: "INR",
      priceNote: priceNote,
      dimensions: "Approx. 120 × 50 × 6 mm",
      laserDetails: "Precision laser cut & engraved on Falcon A1C 10W Diode Laser.",
      status: status || "Available to Order",
      statusNote: `${status || "Available to Order"} — Precision laser-cut on Falcon A1C; dispatches in 1–2 business days.`,
      isConcept: false,
      isPersonalizable: isPersonalizable,
      variants: [
        {
          id: 'design_1',
          name: initialDesign,
          priceOffset: 0,
          image: images[0].url
        }
      ],
      images: images,
      featured: true,
      tags: [category, "Handcrafted", "Personalized Gift"]
    };

    currentProducts.unshift(newProduct);

    await saveCatalogChanges();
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
    await saveCatalogChanges();
    updateCatalogKpiStats();
    renderProductsList();
    showProductToast(`Product "${p.name}" deleted.`);
  }

  // =========================================================================
  // 9. PERSISTENCE ENGINE (Server API + LocalStorage Sync)
  // =========================================================================
  async function uploadProductPhoto(compressed, cleanFilename) {
    let finalUrl = compressed.dataUrl;

    // 1. Try local dev server API first (if running locally)
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocalHost) {
      try {
        const uploadRes = await fetch('/api/upload-photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: cleanFilename,
            data: compressed.dataUrl
          })
        });
        if (uploadRes.ok) {
          const upJson = await uploadRes.json();
          if (upJson.success && upJson.url) {
            return upJson.url;
          }
        }
      } catch (e) {}
    }

    // 2. Upload to Supabase Storage so images work across all devices on live site
    const supabase = window.GravoraSupabase?.getClient();
    if (supabase) {
      try {
        const res = await fetch(compressed.dataUrl);
        const blob = await res.blob();
        const bucketName = window.GRAVORA_SUPABASE_CONFIG?.storageBucket || 'review-photos';
        const storagePath = `catalog/${cleanFilename.replace(/\.[^.]+$/, '')}.jpg`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from(bucketName)
          .upload(storagePath, blob, {
            contentType: 'image/jpeg',
            cacheControl: '3600',
            upsert: true
          });

        if (!uploadError && uploadData) {
          const { data: pubData } = supabase.storage.from(bucketName).getPublicUrl(storagePath);
          if (pubData && pubData.publicUrl) {
            return pubData.publicUrl;
          }
        }
      } catch (storageErr) {
        console.warn('[Gravora Admin] Supabase storage upload fallback:', storageErr);
      }
    }

    return finalUrl;
  }

  async function saveCatalogChanges() {
    window.GRAVORA_PRODUCTS = currentProducts;

    // 1. Save optimistic copy in localStorage
    try {
      localStorage.setItem('gravora_custom_catalog', JSON.stringify(currentProducts));
    } catch (e) {
      console.warn('Could not save custom catalog to localStorage', e);
    }

    // 2. Save to Supabase Cloud (so live GitHub Pages storefront updates immediately for ALL visitors!)
    const supabase = window.GravoraSupabase?.getClient();
    if (supabase) {
      try {
        const passkey = window.GravoraSupabase.getAdminPasskey();
        const { error } = await supabase.rpc('admin_save_catalog', {
          p_passkey: passkey,
          p_products: currentProducts
        });
        if (error) {
          console.warn('[Gravora Admin] Supabase catalog sync error:', error);
          const code = error.code || '';
          const msg = error.message || '';
          if (code === 'PGRST202' || code === 'PGRST205' || code === '42P01' || msg.includes('Could not find')) {
            const setupBanner = document.getElementById('supabaseSetupBanner');
            if (setupBanner) setupBanner.style.display = 'block';
            showProductToast('⚠ Saved locally only — run supabase/schema.sql in Supabase to sync live site!');
          } else {
            showProductToast('⚠ Cloud sync error: ' + msg);
          }
        } else {
          console.log('[Gravora Admin] Catalog synced to Supabase Cloud!');
        }
      } catch (cloudErr) {
        console.warn('[Gravora Admin] Cloud catalog save exception:', cloudErr);
      }
    }

    // 3. Try POST /api/save-catalog if running on local dev_server.py
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocalHost) {
      try {
        const res = await fetch('/api/save-catalog', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ products: currentProducts })
        });
        if (res.ok) {
          const json = await res.json();
          console.log('[Gravora] Saved to disk & regenerated:', json);
        }
      } catch (err) {
        console.warn('[Gravora] Dev server API not available.');
      }
    }
  }

  window.triggerSaveAndRebuild = async function() {
    const btn = document.getElementById('btnSaveRebuild');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = 'Rebuilding Storefront... ⏳';
    }

    await saveCatalogChanges();
    showProductToast('✔ Storefront catalog saved and rebuilt cleanly!');

    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '💾 Save &amp; Rebuild Storefront';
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

  // Canvas Image Compression Helper
  function compressPhoto(file, maxWidth = 1200, maxHeight = 1200, quality = 0.85) {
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
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({ dataUrl, width, height });
        };
        img.onerror = () => reject(new Error('Image decode error'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsDataURL(file);
    });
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

  // Primary View Switcher between Reviews and Catalog
  window.switchAdminMainView = function(viewName) {
    const reviewsView = document.getElementById('reviewsView');
    const productsView = document.getElementById('productsView');
    const btnReviews = document.getElementById('viewSwitchReviews');
    const btnProducts = document.getElementById('viewSwitchProducts');

    if (viewName === 'products') {
      if (reviewsView) reviewsView.style.display = 'none';
      if (productsView) productsView.style.display = 'block';
      if (btnReviews) btnReviews.classList.remove('active');
      if (btnProducts) btnProducts.classList.add('active');
      renderProductsList();
    } else {
      if (reviewsView) reviewsView.style.display = 'block';
      if (productsView) productsView.style.display = 'none';
      if (btnReviews) btnReviews.classList.add('active');
      if (btnProducts) btnProducts.classList.remove('active');
    }
  };

  // Public exports for HTML button hooks
  window.GravoraAdminProducts = {
    init: initProductsManager,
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
    deleteProduct: deleteProduct
  };

  document.addEventListener('DOMContentLoaded', () => {
    // Only init if dashboard container exists
    if (document.getElementById('dashboardSection')) {
      window.GravoraAdminProducts.init();
    }
  });
})();

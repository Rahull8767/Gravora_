/**
 * GRAVORA — SMART PRODUCT PRESETS & TEMPLATE ENGINE (Phase 4)
 * Supports layered presets (Type -> Material -> Size -> Hardware), Auto/Edited field tracking,
 * token interpolation, suggested pricing breakdown, pre-publish validation, and bulk actions.
 */
(function() {
  'use strict';

  const FIELD_MAP = {
    category: 'newProdCategory',
    materialCategory: 'newProdMaterialCategory',
    material: 'newProdMaterialDetails',
    dimensions: 'newProdDimensions',
    shortDescription: 'newProdShortDesc',
    description: 'newProdDescription',
    manufacturingDays: 'newProdMfgDays'
  };

  let presetsState = {
    types: [],
    materials: [],
    sizes: [],
    hardware: []
  };
  let fieldSources = {};
  let lastMergedValues = {};
  let startMode = 'template'; // 'template' | 'duplicate' | 'blank'

  function getSeedPresets() {
    const seed = window.GRAVORA_PRESETS || {};
    return {
      types: JSON.parse(JSON.stringify(seed.types || [])),
      materials: JSON.parse(JSON.stringify(seed.materials || [])),
      sizes: JSON.parse(JSON.stringify(seed.sizes || [])),
      hardware: JSON.parse(JSON.stringify(seed.hardware || []))
    };
  }

  async function loadPresets() {
    presetsState = getSeedPresets();
    const supabase = window.GravoraSupabase?.getClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.from('product_presets').select('*');
        if (!error && Array.isArray(data) && data.length > 0) {
          const grouped = { types: [], materials: [], sizes: [], hardware: [] };
          data.forEach(row => {
            const bucket = row.kind === 'type' ? 'types'
              : row.kind === 'material' ? 'materials'
              : row.kind === 'size' ? 'sizes' : 'hardware';
            grouped[bucket].push({ id: row.id, kind: row.kind, name: row.name, data: row.data || {} });
          });
          if (grouped.types.length || grouped.materials.length || grouped.sizes.length || grouped.hardware.length) {
            presetsState = grouped;
          }
        }
      } catch (_) {}
    }
    populatePresetDropdowns();
    renderPresetsManager();
  }

  function populatePresetDropdowns() {
    const map = {
      presetTypeSelect: presetsState.types,
      presetMaterialSelect: presetsState.materials,
      presetSizeSelect: presetsState.sizes,
      presetHardwareSelect: presetsState.hardware,
      bulkMaterialSelect: presetsState.materials
    };
    Object.entries(map).forEach(([id, list]) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = `<option value="">-- Choose --</option>` +
        list.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    });

    const dupSel = document.getElementById('duplicateProductSelect');
    if (dupSel && Array.isArray(window.GRAVORA_PRODUCTS)) {
      dupSel.innerHTML = `<option value="">-- Select product to duplicate --</option>` +
        window.GRAVORA_PRODUCTS.map(p => `<option value="${p.id}">${p.id} — ${p.name}</option>`).join('');
    }
  }

  function resolveTokens(template, ctx) {
    if (!template) return '';
    return String(template)
      .replace(/\{name\}/gi, ctx.name || 'this creation')
      .replace(/\{material\}/gi, ctx.material || 'handcrafted material')
      .replace(/\{size\}/gi, ctx.size || 'custom size')
      .replace(/\{thickness\}/gi, ctx.thickness || '3mm')
      .replace(/\{finish\}/gi, ctx.finish || 'hand-sanded finish')
      .replace(/\{occasion\}/gi, ctx.occasion || 'gifting');
  }

  function getSelectedPresets() {
    const tId = document.getElementById('presetTypeSelect')?.value || '';
    const mId = document.getElementById('presetMaterialSelect')?.value || '';
    const sId = document.getElementById('presetSizeSelect')?.value || '';
    const hId = document.getElementById('presetHardwareSelect')?.value || '';
    return {
      type: presetsState.types.find(x => x.id === tId) || null,
      material: presetsState.materials.find(x => x.id === mId) || null,
      size: presetsState.sizes.find(x => x.id === sId) || null,
      hardware: presetsState.hardware.find(x => x.id === hId) || null
    };
  }

  function mergePresets(selected) {
    const merged = {};
    [selected.type, selected.material, selected.size, selected.hardware].forEach(layer => {
      if (!layer || !layer.data) return;
      Object.entries(layer.data).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') merged[k] = v;
      });
    });

    const nameVal = (document.getElementById('newProdName')?.value || '').trim();
    const ctx = {
      name: nameVal || selected.type?.name || 'Handcrafted Creation',
      material: merged.material || selected.material?.name || 'Birch Plywood',
      size: merged.dimensions || selected.size?.name || 'Standard Size',
      thickness: (merged.material || '').includes('3mm') ? '3mm' : 'standard thickness',
      finish: 'hand-sanded finish',
      occasion: 'special occasions'
    };
    if (merged.shortDescription) merged.shortDescription = resolveTokens(merged.shortDescription, ctx);
    if (merged.description) merged.description = resolveTokens(merged.description, ctx);
    return merged;
  }

  function updateFieldChip(fieldKey) {
    const chip = document.getElementById(`chip_${fieldKey}`);
    const resetBtn = document.getElementById(`reset_${fieldKey}`);
    const src = fieldSources[fieldKey] || 'auto';
    if (chip) {
      chip.textContent = src === 'edited' ? 'Edited' : 'Auto';
      chip.className = `preset-field-chip ${src}`;
    }
    if (resetBtn) {
      resetBtn.style.display = (src === 'edited' && lastMergedValues[fieldKey] !== undefined) ? 'inline-block' : 'none';
    }
  }

  function applyPresetsToCreateForm(sourceLabel) {
    if (startMode !== 'template') return;
    const selected = getSelectedPresets();
    const merged = mergePresets(selected);
    lastMergedValues = merged;

    let updatedCount = 0;
    let keptCount = 0;

    Object.entries(FIELD_MAP).forEach(([key, inputId]) => {
      if (merged[key] === undefined) return;
      if (fieldSources[key] === 'edited') {
        keptCount++;
        updateFieldChip(key);
        return;
      }
      const el = document.getElementById(inputId);
      if (el) {
        el.value = merged[key];
        fieldSources[key] = 'auto';
        updateFieldChip(key);
        updatedCount++;
      }
    });

    if (typeof merged.isPersonalizable === 'boolean' && fieldSources.isPersonalizable !== 'edited') {
      const cb = document.getElementById('newProdPersonalizable');
      if (cb) cb.checked = merged.isPersonalizable;
    }
    if (merged.assemblyConfig?.enabled && fieldSources.assembly !== 'edited') {
      const asmCb = document.getElementById('newProdAssemblyEnabled');
      if (asmCb) {
        asmCb.checked = true;
        window.GravoraAdminProducts?.toggleCreateAssemblyEditor();
      }
    }

    updateCreateAutoMetadata();
    updateSuggestedPriceBreakdown(selected);

    if (sourceLabel && (updatedCount > 0 || keptCount > 0)) {
      const msg = `Updated ${updatedCount} field${updatedCount === 1 ? '' : 's'} from ${sourceLabel}${keptCount ? ` (${keptCount} edited field${keptCount === 1 ? '' : 's'} kept)` : ''}`;
      window.GravoraAdminProducts?.showToast?.(msg);
    }
  }

  function updateSuggestedPriceBreakdown(selected) {
    const box = document.getElementById('suggestedPriceBox');
    if (!box) return;
    const sel = selected || getSelectedPresets();
    const area = Number(sel.size?.data?.areaCm2) || 35;
    const costPerCm2 = Number(sel.material?.data?.costPerCm2) || 0;
    const laserMin = Number(sel.size?.data?.laserMinutes) || 5;
    const matCost = Math.round(area * costPerCm2);
    const laserCost = laserMin * 4;
    const hwCost = 10;
    const pkgCost = 15;
    const baseCost = matCost + laserCost + hwCost + pkgCost;
    const rawMrp = Math.round(baseCost * 2.5);
    const suggested = Math.max(99, Math.floor(rawMrp / 10) * 10 + 9);

    box.innerHTML = `
      <strong>Suggested Price Guide (Advisory):</strong>
      Est. Cost ₹${baseCost} (Material ₹${matCost} ${costPerCm2 === 0 ? '[OWNER TO FILL]' : ''} + Laser ${laserMin}m + Hardware/Pkg ₹${hwCost + pkgCost})
      × 2.5× margin → <b>Suggested MRP: ₹${suggested}</b> (you always set final price).
    `;
  }

  function updateCreateAutoMetadata() {
    const name = (document.getElementById('newProdName')?.value || '').trim();
    const slugInput = document.getElementById('newProdSlug');
    const slugWarn = document.getElementById('newProdSlugWarn');
    if (slugInput && fieldSources.slug !== 'edited') {
      slugInput.value = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    if (slugWarn && slugInput) {
      const clash = (window.GRAVORA_PRODUCTS || []).some(p => p.slug === slugInput.value && slugInput.value);
      slugWarn.style.display = clash ? 'block' : 'none';
    }

    const mat = (document.getElementById('newProdMaterialDetails')?.value || '').trim();
    const cat = (document.getElementById('newProdCategory')?.value || '').trim();
    const seoTitle = document.getElementById('newProdSeoTitle');
    const seoDesc = document.getElementById('newProdSeoDesc');
    if (seoTitle && fieldSources.seoTitle !== 'edited' && name) {
      seoTitle.value = `${name} — GRAVORA`.slice(0, 60);
    }
    if (seoDesc && fieldSources.seoDesc !== 'edited' && name) {
      seoDesc.value = `${name} in ${mat || 'handcrafted material'} (${cat || 'Gravora'}). Made to order in Nagpur.`.slice(0, 155);
    }
    const tc = document.getElementById('seoTitleCount');
    const dc = document.getElementById('seoDescCount');
    if (tc && seoTitle) tc.textContent = `${seoTitle.value.length}/60`;
    if (dc && seoDesc) dc.textContent = `${seoDesc.value.length}/155`;

    const price = parseInt(document.getElementById('newProdPrice')?.value, 10) || 0;
    const bandEl = document.getElementById('newProdGiftBand');
    if (bandEl) {
      bandEl.textContent = price <= 0 ? 'Set price' : (price <= 299 ? 'under-299' : (price <= 499 ? 'under-499' : 'premium'));
    }
  }

  function markFieldEdited(key) {
    fieldSources[key] = 'edited';
    updateFieldChip(key);
    updateCreateAutoMetadata();
  }

  function resetFieldToAuto(key) {
    fieldSources[key] = 'auto';
    if (lastMergedValues[key] !== undefined && FIELD_MAP[key]) {
      const el = document.getElementById(FIELD_MAP[key]);
      if (el) el.value = lastMergedValues[key];
    }
    updateFieldChip(key);
    updateCreateAutoMetadata();
  }

  function setStartMode(mode) {
    startMode = mode;
    document.querySelectorAll('.start-mode-card').forEach(c => {
      c.classList.toggle('active', c.dataset.mode === mode);
    });
    const tplWrap = document.getElementById('templatePickersWrap');
    const dupWrap = document.getElementById('duplicatePickerWrap');
    if (tplWrap) tplWrap.style.display = mode === 'template' ? 'block' : 'none';
    if (dupWrap) dupWrap.style.display = mode === 'duplicate' ? 'block' : 'none';
  }

  function duplicateFromExisting(prodId) {
    const src = (window.GRAVORA_PRODUCTS || []).find(p => p.id === prodId);
    if (!src) return;
    fieldSources = {};
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    set('newProdCategory', src.category);
    set('newProdMaterialCategory', src.materialCategory);
    set('newProdMaterialDetails', src.material);
    set('newProdDimensions', src.dimensions);
    set('newProdShortDesc', src.shortDescription);
    set('newProdDescription', src.description);
    set('newProdPrice', src.price);
    set('newProdMfgDays', src.manufacturingDays || 2);
    const cb = document.getElementById('newProdPersonalizable');
    if (cb) cb.checked = !!src.isPersonalizable;
    updateCreateAutoMetadata();
    window.GravoraAdminProducts?.showToast?.(`Copied settings from ${src.name}. Enter a new name & upload photos.`);
  }

  function validatePrePublish() {
    const missing = [];
    const val = (id) => (document.getElementById(id)?.value || '').trim();
    if (!val('newProdName')) missing.push('Product Title');
    const price = parseInt(val('newProdPrice'), 10) || 0;
    if (price <= 0) missing.push('Price (> ₹0)');
    if (!val('newProdCategory')) missing.push('Category');
    if (!val('newProdMaterialDetails')) missing.push('Material');
    if (!val('newProdDimensions')) missing.push('Dimensions');
    if (!val('newProdShortDesc')) missing.push('Short Description');
    const files = document.getElementById('newProdPhotoFiles')?.files;
    if (!files || files.length === 0) missing.push('At least 1 Product Photo');
    return missing;
  }

  async function saveCurrentAsPreset() {
    const kind = prompt('Save as which preset kind? Enter: type, material, or size', 'type');
    if (!kind || !['type', 'material', 'size'].includes(kind.toLowerCase().trim())) return;
    const cleanKind = kind.toLowerCase().trim();
    const name = prompt(`Enter a name for this ${cleanKind} preset:`, document.getElementById('newProdName')?.value || 'Custom Preset');
    if (!name || !name.trim()) return;

    const id = `${cleanKind}_${Date.now()}`;
    const data = cleanKind === 'type' ? {
      category: document.getElementById('newProdCategory')?.value || '',
      shortDescription: document.getElementById('newProdShortDesc')?.value || '',
      description: document.getElementById('newProdDescription')?.value || '',
      manufacturingDays: parseInt(document.getElementById('newProdMfgDays')?.value, 10) || 2
    } : cleanKind === 'material' ? {
      material: document.getElementById('newProdMaterialDetails')?.value || '',
      materialCategory: document.getElementById('newProdMaterialCategory')?.value || 'wood'
    } : {
      dimensions: document.getElementById('newProdDimensions')?.value || ''
    };

    const bucket = cleanKind === 'type' ? 'types' : (cleanKind === 'material' ? 'materials' : 'sizes');
    const entry = { id, kind: cleanKind, name: name.trim(), data };
    presetsState[bucket].push(entry);

    const supabase = await window.GravoraAdminSecurity?.assert();
    if (supabase) {
      await supabase.from('product_presets').upsert({ id, kind: cleanKind, name: name.trim(), data }).catch(() => {});
    }
    populatePresetDropdowns();
    renderPresetsManager();
    window.GravoraAdminProducts?.showToast?.(`Saved "${name.trim()}" to ${cleanKind} presets.`);
  }

  function renderPresetsManager() {
    const container = document.getElementById('presetsManagerContainer');
    if (!container) return;
    const products = window.GRAVORA_PRODUCTS || [];
    const sections = [
      { key: 'types', title: 'Product Types', kind: 'type' },
      { key: 'materials', title: 'Materials', kind: 'material' },
      { key: 'sizes', title: 'Sizes', kind: 'size' },
      { key: 'hardware', title: 'Hardware & Add-ons', kind: 'hardware' }
    ];

    container.innerHTML = sections.map(sec => {
      const items = presetsState[sec.key] || [];
      return `
        <div class="admin-panel-card" style="margin-bottom: 18px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3 style="margin:0;">${sec.title} (${items.length})</h3>
          </div>
          <div style="display:grid; gap:8px;">
            ${items.map(item => {
              const usedCount = products.filter(p => p.presetRefs && p.presetRefs[sec.kind] === item.id).length;
              return `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; border:1px solid var(--admin-border); border-radius:8px; background:#fff; gap:10px; flex-wrap:wrap;">
                  <div>
                    <strong>${item.name}</strong>
                    <span style="font-size:0.75rem; color:var(--admin-muted); margin-left:8px;">Used by ${usedCount} product${usedCount === 1 ? '' : 's'}</span>
                  </div>
                  <div style="display:flex; gap:8px;">
                    <button type="button" class="tab-btn" onclick="GravoraAdminPresets.pushPresetToLinked('${sec.kind}', '${item.id}')" style="font-size:0.75rem; padding:5px 10px;">Push Auto Fields</button>
                    <button type="button" class="btn-delete-variant" onclick="GravoraAdminPresets.deletePreset('${sec.key}', '${item.id}')" title="Delete preset">✕</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  async function pushPresetToLinked(kind, presetId) {
    const bucket = kind === 'type' ? 'types' : (kind === 'material' ? 'materials' : (kind === 'size' ? 'sizes' : 'hardware'));
    const preset = (presetsState[bucket] || []).find(x => x.id === presetId);
    if (!preset) return;
    const products = window.GRAVORA_PRODUCTS || [];
    const linked = products.filter(p => p.presetRefs && p.presetRefs[kind] === presetId);
    if (linked.length === 0) {
      alert(`No products are currently linked to "${preset.name}".`);
      return;
    }
    const names = linked.map(p => `- ${p.name}`).join('\n');
    if (!confirm(`Push updates from "${preset.name}" to ${linked.length} linked product(s)?\nOnly fields still marked "Auto" will be updated:\n\n${names}`)) return;

    linked.forEach(p => {
      const srcs = p.fieldSources || {};
      Object.entries(preset.data || {}).forEach(([k, v]) => {
        if (srcs[k] !== 'edited' && v !== undefined && v !== null && v !== '') {
          p[k] = v;
        }
      });
    });

    await window.GravoraAdminProducts?.saveCatalogExternal?.(products);
    window.GravoraAdminProducts?.showToast?.(`Pushed "${preset.name}" to ${linked.length} product(s).`);
  }

  async function deletePreset(bucket, id) {
    if (!confirm('Delete this preset?')) return;
    presetsState[bucket] = (presetsState[bucket] || []).filter(x => x.id !== id);
    const supabase = await window.GravoraAdminSecurity?.assert().catch(() => null);
    if (supabase) {
      await supabase.from('product_presets').delete().eq('id', id).catch(() => {});
    }
    populatePresetDropdowns();
    renderPresetsManager();
  }

  window.GravoraAdminPresets = {
    loadPresets,
    setStartMode,
    applyPresetsToCreateForm,
    markFieldEdited,
    resetFieldToAuto,
    duplicateFromExisting,
    updateCreateAutoMetadata,
    validatePrePublish,
    saveCurrentAsPreset,
    pushPresetToLinked,
    deletePreset,
    getPresetRefs: () => {
      const sel = getSelectedPresets();
      return {
        type: sel.type?.id || '',
        material: sel.material?.id || '',
        size: sel.size?.id || '',
        hardware: sel.hardware?.id || ''
      };
    },
    getFieldSources: () => ({ ...fieldSources }),
    getAllPresets: () => presetsState,
    resetCreateSources: () => { fieldSources = {}; lastMergedValues = {}; startMode = 'template'; }
  };

  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('dashboardSection')) {
      loadPresets();
    }
  });
})();

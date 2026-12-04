/**
 * GRAVORA — SHARED PRODUCT SCHEMA & NORMALIZER (Phase 0.2)
 * Single source of truth for product structure across Admin, Generator, and Cloud PDP.
 */
(function() {
  'use strict';

  function normalizeProduct(raw, allProducts) {
    if (!raw || typeof raw !== 'object') return null;
    const p = Object.assign({}, raw);

    p.id = p.id || '';
    p.name = p.name || 'Untitled Creation';
    p.slug = p.slug || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    p.category = p.category || 'Personalised Gifts';
    p.categories = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
    p.materialCategory = p.materialCategory || 'wood';
    p.material = p.material !== undefined ? p.material : '';
    p.dimensions = p.dimensions !== undefined ? p.dimensions : '';
    p.price = Number(p.price) || 0;
    p.currency = p.currency || 'INR';
    p.manufacturingDays = Number(p.manufacturingDays) || 2;
    p.publishStatus = p.publishStatus || (p.status === 'draft' ? 'draft' : 'published');
    p.status = p.status || 'Available to Order';
    p.shortDescription = p.shortDescription || '';
    p.description = p.description || p.shortDescription || '';
    p.laserDetails = p.laserDetails !== undefined ? p.laserDetails : '';
    p.careInstructions = p.careInstructions || 'Wipe gently with a dry soft cloth. Keep away from prolonged moisture and direct harsh sunlight.';
    p.deliveryInfo = p.deliveryInfo || `Made to order · Ready to dispatch in ${p.manufacturingDays} working days. Pan-India courier delivery; shipping confirmed on WhatsApp.`;

    p.isPersonalizable = Boolean(p.isPersonalizable);
    p.personalizationFields = Array.isArray(p.personalizationFields) ? p.personalizationFields : [];
    p.variants = Array.isArray(p.variants) ? p.variants : [];
    p.optionGroups = Array.isArray(p.optionGroups) ? p.optionGroups : [];
    p.images = Array.isArray(p.images) ? p.images : [];
    p.tags = Array.isArray(p.tags) ? p.tags : [];

    if (!p.assemblyConfig || typeof p.assemblyConfig !== 'object') {
      p.assemblyConfig = { enabled: false };
    }

    const specs = Object.assign({}, p.specifications || {});
    if (!specs['Material'] && p.material) specs['Material'] = p.material;
    if (!specs['Dimensions'] && p.dimensions) specs['Dimensions'] = p.dimensions;
    if (!specs['Laser Craft'] && p.laserDetails) specs['Laser Craft'] = p.laserDetails;
    if (!specs['Dispatch']) specs['Dispatch'] = `${p.manufacturingDays} working days (Made to order)`;
    p.specifications = specs;

    if (!Array.isArray(p.relatedProductSlugs) || p.relatedProductSlugs.length === 0) {
      const list = Array.isArray(allProducts) ? allProducts : [];
      p.relatedProductSlugs = list
        .filter(other => other && other.id !== p.id && other.publishStatus !== 'draft' && other.status !== 'draft' && (other.category === p.category || (p.familyId && other.familyId === p.familyId)))
        .slice(0, 4)
        .map(other => other.slug);
    }

    p.presetRefs = p.presetRefs && typeof p.presetRefs === 'object' ? p.presetRefs : {};
    p.fieldSources = p.fieldSources && typeof p.fieldSources === 'object' ? p.fieldSources : {};

    return p;
  }

  window.GravoraProductSchema = {
    normalizeProduct
  };
})();

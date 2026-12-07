/**
 * GRAVORA — SHARED RESPONSIVE IMAGE & SUPABASE STORAGE HELPER
 * Handles both relative repo paths (assets/...) and absolute Supabase Storage URLs.
 */
(function(window) {
  'use strict';

  function isAbsoluteUrl(url) {
    return typeof url === 'string' && /^(https?:|data:|blob:)/i.test(url.trim());
  }

  function resolveUrl(rawUrl, basePath) {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return (basePath || '') + 'assets/hero-multi-material.jpg';
    }
    const trimmed = rawUrl.trim();
    if (isAbsoluteUrl(trimmed)) return trimmed;
    const norm = (typeof window.gravoraNormalizeImage === 'function')
      ? window.gravoraNormalizeImage(trimmed)
      : trimmed;
    const clean = norm.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');
    return (basePath || '') + clean;
  }

  function getSupabaseWidthVariants(absUrl) {
    if (!isAbsoluteUrl(absUrl) || !absUrl.includes('/storage/v1/object/public/catalog-images/')) {
      return null;
    }
    const clean = absUrl.split('?')[0];
    if (!clean.toLowerCase().endsWith('.webp')) return null;

    if (clean.includes('/catalog/_categories/')) {
      const base = clean.replace(/-(320|480|640)\.webp$/i, '.webp').slice(0, -5);
      return {
        320: `${base}-320.webp`,
        480: `${base}-480.webp`,
        640: `${base}-640.webp`,
        full: `${base}.webp`
      };
    }

    const base = clean.replace(/-(320|480|768|1200)w\.webp$/i, '.webp').slice(0, -5);
    return {
      320: `${base}-320w.webp`,
      480: `${base}-480w.webp`,
      768: `${base}-768w.webp`,
      1200: `${base}-1200w.webp`,
      full: `${base}.webp`
    };
  }

  function srcset(url, sizes, basePath) {
    const resolved = resolveUrl(url, basePath);
    const sizeAttr = sizes || '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 320px';
    const supa = getSupabaseWidthVariants(resolved);
    if (supa) {
      if (supa[640]) {
        return {
          src: supa[480],
          srcset: `${supa[320]} 320w, ${supa[480]} 480w, ${supa[640]} 640w`,
          sizes: sizeAttr,
          full: supa.full
        };
      }
      return {
        src: supa[480],
        srcset: `${supa[320]} 320w, ${supa[480]} 480w, ${supa[768]} 768w, ${supa[1200]} 1200w`,
        sizes: sizeAttr,
        full: supa.full
      };
    }

    const map = window.GRAVORA_IMAGE_MAP || window.GRAVORA_WEBP_MAP;
    if (map && typeof url === 'string') {
      const clean = url.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '').replace(/^\//, '');
      const fname = clean.split('/').pop();
      const entry = map[clean] || map[fname];
      if (entry) {
        const prefix = isAbsoluteUrl(entry.full || entry['480'] || '') ? '' : (basePath || '');
        const parts = [];
        if (entry['320']) parts.push(`${prefix}${entry['320']} 320w`);
        if (entry['480']) parts.push(`${prefix}${entry['480']} 480w`);
        if (entry['768']) parts.push(`${prefix}${entry['768']} 768w`);
        if (entry['1200']) parts.push(`${prefix}${entry['1200']} 1200w`);
        return {
          src: `${prefix}${entry['480'] || entry.full || clean}`,
          srcset: parts.join(', '),
          sizes: sizeAttr,
          full: `${prefix}${entry.full || clean}`
        };
      }
    }

    return { src: resolved, srcset: '', sizes: sizeAttr, full: resolved };
  }

  function thumb(url, basePath) {
    const info = srcset(url, '120px', basePath);
    const supa = getSupabaseWidthVariants(info.full);
    return supa ? supa[320] : info.src;
  }

  window.GravoraImages = {
    isAbsoluteUrl,
    resolveUrl,
    srcset,
    thumb,
    getSupabaseWidthVariants
  };
})(window);

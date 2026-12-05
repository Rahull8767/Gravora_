/**
 * Gravora's public Supabase client configuration.
 * The URL and publishable key are intended for browser use; never place a
 * Supabase secret/service-role key in this file or any storefront bundle.
 */
(function() {
  'use strict';

  const config = {
    supabaseUrl: 'https://ahwksfanhoobmhmxrvqq.supabase.co',
    supabaseAnonKey: 'sb_publishable_SKgansaC1KGFXgyIf3FlrA_BWdfqj_G',
    storageBucket: 'review-photos',
    catalogBucket: 'catalog-images',
    isConfigured: function() {
      return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(this.supabaseUrl)
        && /^sb_publishable_[A-Za-z0-9_-]+$/.test(this.supabaseAnonKey);
    }
  };

  window.GRAVORA_CONFIG = window.GRAVORA_CONFIG || {
    whatsappNumber: '917447444973',
    whatsappDisplay: '+91 74474 44973',
    email: 'gravora01@gmail.com',
    instagramHandle: '@gravora.co',
    instagramUrl: 'https://instagram.com/gravora.co',
    siteUrl: 'https://rahull8767.github.io/Gravora_',
    analyticsId: '' // [OWNER TO FILL] e.g. GA4 Measurement ID 'G-XXXXXXXXXX'
  };

  window.GRAVORA_SUPABASE_CONFIG = config;
  window.GravoraPricing = window.GravoraPricing || {
    getStartingPrice: function(product) {
      if (window.GravoraConfigurator && typeof window.GravoraConfigurator.getMinPrice === 'function') {
        return window.GravoraConfigurator.getMinPrice(product);
      }
      const ac = product?.assemblyConfig;
      let basePrice = Number(product?.price) || 0;
      if (ac && ac.enabled) {
        if (ac.enableDiy !== false && Number(ac.diyPrice) > 0) {
          basePrice = Number(ac.diyPrice);
        } else if (ac.enableAssembled !== false && ac.pricingMode === 'independent' && Number(ac.assembledPrice) > 0) {
          basePrice = Number(ac.assembledPrice);
        }
      }
      const variantPrices = (Array.isArray(product?.variants) ? product.variants : [])
        .map(variant => basePrice + (Number(variant?.priceOffset) || 0))
        .filter(price => price > 0);
      return variantPrices.length ? Math.min(...variantPrices) : basePrice;
    },
    getPriceLabel: function(product) {
      const price = this.getStartingPrice(product);
      return price > 0 ? `From ₹${new Intl.NumberFormat('en-IN').format(price)}` : 'Price on request';
    }
  };
  window.GravoraSupabase = {
    client: null,

    getClient: function() {
      if (this.client) return this.client;
      if (!window.supabase || !config.isConfigured()) return null;

      try {
        this.client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
          auth: {
            persistSession: false,
            autoRefreshToken: true,
            detectSessionInUrl: false
          }
        });
      } catch (error) {
        console.error('[Gravora] Supabase initialization failed:', error);
      }
      return this.client;
    },

    isCloudActive: function() {
      return !!this.getClient();
    },

    signStoragePaths: async function(bucket, paths, expiresIn = 900) {
      const supabase = this.getClient();
      if (!supabase || !Array.isArray(paths)) return [];
      return Promise.all(paths.map(async (path) => {
        if (!path) return null;
        if (/^(https?:|data:)/i.test(path)) return path;
        try {
          const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
          if (error) return null;
          return data?.signedUrl || null;
        } catch (error) {
          console.warn('[Gravora] Could not sign a private storage path:', error);
          return null;
        }
      }));
    }
  };
})();

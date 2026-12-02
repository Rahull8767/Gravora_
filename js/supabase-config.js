/**
 * GRAVORA — SUPABASE CLOUD BACKEND & STORAGE CONFIGURATION
 * Connects Gravora storefront and Admin Review Dashboard to Supabase.
 * Supports live PostgreSQL + Storage or automatic graceful local storage fallback.
 */

(function() {
  'use strict';

  // Check if custom config was saved via Admin Dashboard
  let savedCustomConfig = null;
  try {
    const raw = localStorage.getItem('gravora_supabase_custom_config');
    if (raw) savedCustomConfig = JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read custom Supabase config from storage', e);
  }

  window.GRAVORA_SUPABASE_CONFIG = {
    // Replace these with your Supabase Project settings (or enter them in the Admin Settings panel)
    supabaseUrl: (savedCustomConfig && savedCustomConfig.supabaseUrl) || "https://ahwksfanhoobmhmxrvqq.supabase.co",
    supabaseAnonKey: (savedCustomConfig && savedCustomConfig.supabaseAnonKey) || "sb_publishable_SKgansaC1KGFXgyIf3FlrA_BWdfqj_G",
    storageBucket: "review-photos",
    adminPasskey: (savedCustomConfig && savedCustomConfig.adminPasskey) || "gravora@2026",

    // Check if real live credentials have been configured
    isConfigured: function() {
      return this.supabaseUrl && 
             this.supabaseUrl.indexOf('your-project-id') === -1 && 
             this.supabaseAnonKey && 
             this.supabaseAnonKey.indexOf('your-anon-public-key') === -1;
    },

    saveConfig: function(url, anonKey, passkey) {
      this.supabaseUrl = (url || '').trim();
      this.supabaseAnonKey = (anonKey || '').trim();
      if (passkey) this.adminPasskey = passkey.trim();

      try {
        localStorage.setItem('gravora_supabase_custom_config', JSON.stringify({
          supabaseUrl: this.supabaseUrl,
          supabaseAnonKey: this.supabaseAnonKey,
          adminPasskey: this.adminPasskey
        }));
      } catch (e) {
        console.error('Failed to save Supabase config', e);
      }
      this.client = null; // reset client to re-initialize
    }
  };

  // Supabase Client Wrapper
  window.GravoraSupabase = {
    client: null,

    getClient: function() {
      if (this.client) return this.client;

      const cfg = window.GRAVORA_SUPABASE_CONFIG;
      if (window.supabase && cfg.isConfigured()) {
        try {
          this.client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
          return this.client;
        } catch (err) {
          console.error('[Gravora] Supabase initialization failed:', err);
        }
      }
      return null;
    },

    // Check if cloud mode is active
    isCloudActive: function() {
      return !!this.getClient();
    },

    getAdminPasskey: function() {
      try {
        const sessPass = sessionStorage.getItem('gravora_admin_passkey');
        if (sessPass) return sessPass;
      } catch (e) {}
      return window.GRAVORA_SUPABASE_CONFIG?.adminPasskey || 'gravora@2026';
    },

    setAdminPasskey: function(passkey) {
      try {
        if (passkey) sessionStorage.setItem('gravora_admin_passkey', passkey);
      } catch (e) {}
    }
  };
})();

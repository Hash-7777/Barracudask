// ==============================================================
// platform/tauri/keychain.js
//
// API keys are stored in localStorage, in the app's own WebKit storage.
//
// Why not the macOS Keychain: keychain items carry an ACL bound to
// the binary's code signature. Each new build has a different
// signature, so macOS would prompt for every key on every rebuild.
// localStorage lives in the app's WebKit data dir, keyed by the
// bundle identifier (not the binary), so it survives rebuilds with
// zero prompts.
//
// Usage:
//   await HR.keychain.store("groqKey", "gsk-...")
//   const key = await HR.keychain.retrieve("groqKey")
//   const all = await HR.keychain.loadAll([...providers...])
// ==============================================================

(function () {
  "use strict";

  const LS_BUNDLE_KEY = "hr_api_bundle_v1";

  function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

  function getBundle() {
    try {
      const raw = lsGet(LS_BUNDLE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }

  function saveBundle(data) {
    lsSet(LS_BUNDLE_KEY, JSON.stringify(data));
  }

  window.HR = window.HR || {};

  HR.keychain = {
    async store(provider, secret) {
      const data = getBundle();
      if (secret) data[provider] = secret;
      else delete data[provider];
      saveBundle(data);
    },

    async retrieve(provider) {
      return getBundle()[provider] || null;
    },

    async delete(provider) {
      return this.store(provider, "");
    },

    async loadAll(providers) {
      const data = getBundle();
      const result = {};
      for (const p of providers) result[p] = data[p] || "";
      return result;
    },
  };
})();

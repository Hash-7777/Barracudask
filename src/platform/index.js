// ==============================================================
// platform/index.js — Runtime environment detection
//
// Branch between Tauri (desktop) and a plain browser (dev/preview).
// Never import Tauri APIs directly in feature code — go through HR.*
// ==============================================================

window.HR = window.HR || {};

// Escape text before it goes into HTML. Every name, summary and label
// that comes from a live source or a model passes through this.
HR.esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

HR.isTauri = !!(window.__TAURI__ || window.__TAURI_INTERNALS__);
HR.isWeb = !HR.isTauri;

HR.invoke = HR.isTauri
  ? (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args)
  : () => Promise.reject(new Error("Tauri not available in browser mode"));

// Open a URL in the OS default browser (data-source citations,
// provider signup pages). Falls back to window.open in web preview.
HR.openExternal = (url) => {
  if (!url) return;
  if (HR.isTauri) {
    HR.invoke("plugin:opener|open_url", { url }).catch(() => {});
  } else {
    window.open(url, "_blank", "noopener");
  }
};

// Token-usage log — one measured record per model response to
// ~/.barracudask/usage.jsonl, so a local usage meter can count it
// accurately. Best-effort + metadata-only; a failure never disturbs
// a chat.
HR.usageLog = {
  append: (record) =>
    HR.isTauri
      ? HR.invoke("usage_log_append", { record }).catch(() => {})
      : Promise.resolve(),
};

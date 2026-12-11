// ==============================================================
// Barracudask — Rust command modules
//
// Custom IPC commands invoked from JS via window.__TAURI__.
// Keep this surface small: each command is OS access the WebView
// otherwise cannot do.
// ==============================================================

pub mod provider;
pub mod usage_log;

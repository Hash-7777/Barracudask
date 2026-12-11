// ==============================================================
// Barracudask — Rust library entry point
//
// Registers the custom commands (the usage log and the provider
// bridge) and the opener plugin. Window control, notifications, etc. are
// handled by core Tauri permissions declared in capabilities.
// ==============================================================

mod commands;

use commands::provider::provider_bridge;
use commands::usage_log::usage_log_append;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            // Measured token-usage log (metadata only)
            usage_log_append,
            // SambaNova and NVIDIA, sent by the app to fixed addresses
            provider_bridge,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Barracudask");
}

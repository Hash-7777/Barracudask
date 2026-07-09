// ==============================================================
// Barracudask — Rust library entry point
//
// Registers the one custom command (the HashMeter usage log) and
// the opener plugin. Window control, notifications, etc. are
// handled by core Tauri permissions declared in capabilities.
// ==============================================================

mod commands;

use commands::usage_log::usage_log_append;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            // HashMeter ecosystem — measured token-usage log
            usage_log_append,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Barracudask");
}

// ==============================================================
// Barracudask — Tauri build script
//
// Cargo runs this BEFORE compiling the crate. tauri_build::build()
// validates tauri.conf.json, generates capability schemas, embeds
// the icon/metadata, and sets rerun-if-changed directives.
//
// You should never need to edit this. Custom build steps go AFTER
// the tauri_build::build() call, never before it.
// ==============================================================

fn main() {
    tauri_build::build()
}

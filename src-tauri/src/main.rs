// ==============================================================
// Barracudask — desktop binary entry point
//
// Intentionally tiny. All logic lives in lib.rs so it can be
// tested and reused by the mobile entry point.
// ==============================================================

// On Windows, strip the black console window from RELEASE builds
// only (debug keeps it so println! output is visible).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    barracudask_lib::run()
}

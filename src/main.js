// ==============================================================
// Barracudask — boot / intro controller
//
// 1. Restores the last window size & position (Tauri), centering on
//    first launch, then reveals the window (it starts hidden).
// 2. Runs a short intro splash; click / Enter / Space dismisses it
//    and cross-fades into the app.
// 3. Desktop guards: block right-click + native image drag.
// ==============================================================
(function () {
  "use strict";

  // ── Window position & size restore ───────────────────────────
  (async function initWindowState() {
    if (!window.__TAURI_INTERNALS__) return;
    const invoke = window.__TAURI_INTERNALS__.invoke;
    if (!invoke) return;

    const read = (key) => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch { return null; }
    };
    const finite = (v) => Number.isFinite(Number(v));
    const show = async () => { try { await invoke("plugin:window|show"); } catch {} };

    // Scale factor of the window's current monitor (2 on Retina, 1 on a
    // standard external display). Used to convert the physical size Tauri
    // reports into scale-independent LOGICAL pixels.
    const dpr = () => window.devicePixelRatio || 1;

    try {
      // Restore SIZE in logical pixels so the window is the same visual size
      // on any monitor regardless of its scale — this is what fixes the
      // window re-opening tiny after last being used on a different-DPI
      // screen. (New _v2 keys: the old keys stored physical pixels, so we
      // ignore them and start clean.)
      const size = read("hr_win_size_v2");
      if (size && finite(size.width) && finite(size.height)) {
        try {
          await invoke("plugin:window|set_size", {
            value: { Logical: { width: Math.round(+size.width), height: Math.round(+size.height) } },
          });
        } catch {}
      }
      // Restore POSITION as absolute physical coordinates so it lands back on
      // the same monitor (including a second screen).
      const pos = read("hr_win_pos_v2");
      if (pos && finite(pos.x) && finite(pos.y)) {
        try {
          await invoke("plugin:window|set_position", {
            value: { Physical: { x: Math.round(+pos.x), y: Math.round(+pos.y) } },
          });
        } catch { try { await invoke("plugin:window|center"); } catch {} }
      } else {
        try { await invoke("plugin:window|center"); } catch {}
      }

      let lx, ly, lw, lh;
      setInterval(async () => {
        try {
          const p = await invoke("plugin:window|outer_position");
          if (p && (p.x !== lx || p.y !== ly)) {
            lx = p.x; ly = p.y;
            localStorage.setItem("hr_win_pos_v2", JSON.stringify({ x: p.x, y: p.y }));
          }
        } catch {}
        try {
          const s = await invoke("plugin:window|inner_size");
          if (s) {
            const w = Math.round(s.width / dpr()), h = Math.round(s.height / dpr());
            if (w !== lw || h !== lh) {
              lw = w; lh = h;
              localStorage.setItem("hr_win_size_v2", JSON.stringify({ width: w, height: h }));
            }
          }
        } catch {}
      }, 3000);
    } catch {} finally {
      await show();
    }
  })();

  // ── Intro splash ─────────────────────────────────────────────
  let exited = false;
  const MIN_WAIT = 0; // the splash waits for the user — it never auto-opens
  const t0 = Date.now();

  // Hold the splash content hidden until the display font (Fraunces) is
  // ready, so the title never flashes from a fallback serif into Fraunces.
  // Reveal on document.fonts.ready, with a safety timeout for the offline
  // case where the web font never arrives.
  (function revealWhenFontReady() {
    const inner = document.querySelector(".intro-inner");
    if (!inner) return;
    let shown = false;
    const show = () => {
      if (shown) return; shown = true;
      inner.style.transition = "opacity .5s ease";
      inner.style.opacity = "1";
    };
    try {
      if (document.fonts) {
        if (document.fonts.load) document.fonts.load('600 46px "Fraunces"').then(show).catch(() => {});
        if (document.fonts.ready) document.fonts.ready.then(show);
      }
    } catch {}
    setTimeout(show, 1600); // fallback: never stay hidden
  })();

  function launchApp() {
    if (exited) return;
    if (Date.now() - t0 < MIN_WAIT) return;
    exited = true;
    const intro = document.getElementById("intro");
    const app = document.getElementById("app");
    requestAnimationFrame(() => {
      if (intro) { intro.style.transition = "opacity .8s ease"; intro.style.opacity = "0"; }
      if (app) { app.style.opacity = "0"; app.style.visibility = "visible"; }
    });
    setTimeout(() => {
      if (app) { app.style.transition = "opacity .7s ease"; app.style.opacity = "1"; }
    }, 220);
    setTimeout(() => {
      if (intro) { intro.style.visibility = "hidden"; intro.style.pointerEvents = "none"; }
      document.getElementById("chatInput")?.focus();
    }, 900);
  }

  const intro = document.getElementById("intro");
  if (intro) intro.addEventListener("click", launchApp);
  window.addEventListener("keydown", function onKey(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      launchApp();
      window.removeEventListener("keydown", onKey);
    }
  });

  // ── Desktop guards ───────────────────────────────────────────
  document.addEventListener("contextmenu", (e) => {
    const t = e.target;
    if (!t) { e.preventDefault(); return; }
    const ok = t.closest('input, textarea, [contenteditable="true"], .bubble, pre, code, .selectable');
    if (!ok) e.preventDefault();
  });
  document.addEventListener("dragstart", (e) => {
    const tag = e.target?.tagName;
    if (tag === "IMG" || tag === "CANVAS") e.preventDefault();
  });
})();

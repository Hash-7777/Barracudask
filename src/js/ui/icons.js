// ==============================================================
// ui/icons.js — Premium inline-SVG icon system (no emoji anywhere)
//
// Injects one hidden <svg> sprite of <symbol>s, and exposes
// HR.icon(name, cls) → an <svg><use/></svg> string for JS-built markup.
// Line icons are stroke-based (feather-style, MIT), the logo + fish are
// filled silhouettes. Everything inherits `currentColor`.
// ==============================================================

window.HR = window.HR || {};

(function () {
  "use strict";

  // stroke helpers keep the sprite readable
  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const F = 'fill="currentColor"';

  const SYMBOLS = `
  <symbol id="bk-fish" viewBox="0 0 24 24">
    <path ${F} fill-rule="evenodd" d="M3 12 C7 7 14 6 20 9 C21.6 9.8 22.6 11 22.6 12 C22.6 13 21.6 14.2 20 15 C14 18 7 17 3 12 Z M17.5 11 m-1 0 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 Z"/>
    <path ${F} d="M3 12 L-0.2 8 M3 12 L-0.2 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  </symbol>

  <symbol id="bk-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" ${S}/><path d="M21 21l-4.3-4.3" ${S}/></symbol>
  <symbol id="bk-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" ${S}/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" ${S}/></symbol>
  <symbol id="bk-moon" viewBox="0 0 24 24"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3 6.6 6.6 0 0 0 21 12.8Z" ${S}/></symbol>
  <symbol id="bk-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" ${S}/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 8 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H2a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 3.6 8a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H8a1.6 1.6 0 0 0 1-1.5V2a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V8a1.6 1.6 0 0 0 1.5 1H22a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" ${S}/></symbol>
  <symbol id="bk-send" viewBox="0 0 24 24"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" ${S}/></symbol>
  <symbol id="bk-calendar" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2.5" ${S}/><path d="M16 2.5v4M8 2.5v4M3 10h18" ${S}/></symbol>
  <symbol id="bk-stop" viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="2" ${F}/></symbol>
  <symbol id="bk-compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" ${S}/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" ${S}/></symbol>
  <symbol id="bk-tool" viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a1.8 1.8 0 0 0 2.6 2.6l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.3-.5-.5-2.3 2.6-2.6Z" ${S}/></symbol>
  <symbol id="bk-trash" viewBox="0 0 24 24"><path d="M3.5 6h17M8.5 6V4.2c0-.7.5-1.2 1.2-1.2h4.6c.7 0 1.2.5 1.2 1.2V6M6 6l1 13.6c.1.8.7 1.4 1.5 1.4h7c.8 0 1.4-.6 1.5-1.4L18 6" ${S}/></symbol>
  <symbol id="bk-check" viewBox="0 0 24 24"><path d="M4.5 12.5 9.5 17.5 19.5 6.5" ${S}/></symbol>
  <symbol id="bk-alert" viewBox="0 0 24 24"><path d="M12 3.5 2.5 20h19L12 3.5Z" ${S}/><path d="M12 10v4.5M12 17.4v.1" ${S}/></symbol>
  <symbol id="bk-spinner" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 1-9 9" ${S}/></symbol>
  <symbol id="bk-x" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" ${S}/></symbol>
  <symbol id="bk-chat" viewBox="0 0 24 24"><path d="M21 11.5a8 8 0 0 1-11.5 7.2L3 21l2.3-6.5A8 8 0 1 1 21 11.5Z" ${S}/></symbol>
  <symbol id="bk-chevron-right" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" ${S}/></symbol>
  <symbol id="bk-chevron-left" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6" ${S}/></symbol>
  <symbol id="bk-crosshair" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" ${S}/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" ${S}/><circle cx="12" cy="12" r="2.4" ${F}/></symbol>
  <symbol id="bk-pin" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" ${S}/><circle cx="12" cy="10" r="2.6" ${S}/></symbol>
  <symbol id="bk-route" viewBox="0 0 24 24"><circle cx="5" cy="19" r="2.4" ${S}/><circle cx="19" cy="5" r="2.4" ${S}/><path d="M7.2 18C13 16 8 8 16.8 6" ${S} stroke-dasharray="1 3"/></symbol>
  <symbol id="bk-anchor" viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.4" ${S}/><path d="M12 22V7M5 12H3a9 9 0 0 0 18 0h-2M8 9l4-2 4 2" ${S}/></symbol>
  <symbol id="bk-hook" viewBox="0 0 24 24"><path d="M12 3v9a5 5 0 1 1-5-5" ${S}/><circle cx="12" cy="3.4" r="1.3" ${F}/></symbol>
  <symbol id="bk-droplet" viewBox="0 0 24 24"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" ${S}/></symbol>
  <symbol id="bk-waves" viewBox="0 0 24 24"><path d="M2 7c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 13c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 19c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" ${S}/></symbol>
  <symbol id="bk-external" viewBox="0 0 24 24"><path d="M15 3h6v6M21 3l-9 9M18 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" ${S}/></symbol>
  <symbol id="bk-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" ${S}/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" ${S}/></symbol>
  <symbol id="bk-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" ${S}/><path d="M12 16v-4M12 8h.01" ${S}/></symbol>
  <symbol id="bk-ruler" viewBox="0 0 24 24"><path d="M3 15 15 3l6 6L9 21 3 15Z" ${S}/><path d="M7 11l2 2M11 7l2 2M15 11l1 1" ${S}/></symbol>
  <symbol id="bk-thermometer" viewBox="0 0 24 24"><path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z" ${S}/></symbol>
  <symbol id="bk-gauge" viewBox="0 0 24 24"><path d="M12 14l4-4M3.5 18a9 9 0 1 1 17 0" ${S}/><circle cx="12" cy="14" r="1.4" ${F}/></symbol>
  <symbol id="bk-shield" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" ${S}/></symbol>
  `;

  function injectSprite() {
    if (document.getElementById("bk-sprite")) return;
    const wrap = document.createElement("div");
    wrap.id = "bk-sprite";
    wrap.setAttribute("aria-hidden", "true");
    wrap.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${SYMBOLS}</svg>`;
    document.body.insertBefore(wrap, document.body.firstChild);
  }

  if (document.body) injectSprite();
  else document.addEventListener("DOMContentLoaded", injectSprite);

  HR.icon = (name, cls) =>
    `<svg class="ico${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true"><use href="#bk-${name}"/></svg>`;

  // Water-type → glyph mapping used by the catalog.
  HR.waterIcon = (water) =>
    ({
      saltwater: "waves",
      freshwater: "droplet",
      anadromous: "route",
      catadromous: "route",
      brackish: "waves",
    }[water] || "fish");
})();

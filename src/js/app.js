// ==============================================================
// app.js — Orchestrator
//
// Holds app state, boots the globe + UI, executes the agent's globe
// actions, and renders the fish info cards. This is the hub every
// other module talks to via HR.app.
// ==============================================================

window.HR = window.HR || {};

HR.app = (function () {
  "use strict";

  const STATE_KEY = "hr_state_v1";
  const DEFAULTS = {
    connectivity: "auto", // auto | online | offline
    imagery: "night", // night | day
    provider: "groq", // no key → graceful local fallback until configured
    model: "",
    ollamaHost: "http://127.0.0.1:11434",
  };

  function loadState() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STATE_KEY) || "{}");
    } catch {}
    HR.state = Object.assign({}, DEFAULTS, saved);
  }

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(HR.state));
    } catch {}
  }

  // ── Info card rendering ────────────────────────────────────────
  const infoEl = () => document.getElementById("fishInfo");

  function showInfo(html) {
    const el = infoEl();
    el.innerHTML =
      `<button class="info-close" id="infoClose" title="Close">✕</button>` + html;
    el.classList.add("show");
    const c = document.getElementById("infoClose");
    if (c) c.addEventListener("click", () => el.classList.remove("show"));
  }

  function badge(text, cls) {
    return `<span class="badge ${cls || ""}">${text}</span>`;
  }

  function migBadge(m) {
    if (!m.migratory) return badge("Resident", "b-res");
    return m.confidence === "estimated"
      ? badge("Migratory · estimated route", "b-est")
      : badge("Migratory · documented route", "b-known");
  }

  function renderFishInfo(f) {
    const m = f.migration;
    const stats = [
      ["Max size", `${f.maxLengthCm} cm · ${f.maxWeightKg} kg`],
      ["Depth", `${f.depthM[0]}–${f.depthM[1]} m`],
      ["Water temp", `${f.tempC[0]}–${f.tempC[1]} °C`],
      ["IUCN", iucnLabel(f.iucn)],
    ];
    showInfo(`
      <div class="info-head">
        <div>
          <h2>${f.common}</h2>
          <div class="info-sci">${f.scientific} · ${f.family}</div>
        </div>
      </div>
      <div class="badge-row">${badge(f.water)} ${badge(f.category)} ${migBadge(m)}</div>
      <p class="info-summary">${f.summary}</p>
      <div class="stat-grid">
        ${stats.map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join("")}
      </div>
      <div class="info-block">
        <h3>How to catch</h3>
        <p><b>Methods:</b> ${f.angling.methods.join(", ")}<br>
        <b>Baits:</b> ${f.angling.baits.join(", ")}<br>
        <b>Best season:</b> ${f.angling.seasons} · <b>Difficulty:</b> ${f.angling.difficulty}</p>
      </div>
      <div class="info-block">
        <h3>Migration</h3>
        <p><b>${m.pattern}.</b> ${m.note}</p>
      </div>
      <div class="info-block">
        <h3>Catch hotspots</h3>
        <ul class="spot-list">
          ${f.hotspots.map((h) => `<li>${h.name}</li>`).join("")}
        </ul>
      </div>
      <button class="info-live-btn" data-live="${f.scientific}">🌍 Overlay real records (live)</button>
    `);
  }

  function renderLiveInfo(profile) {
    const wiki = profile.wiki;
    const est = profile.estimatedMigration;
    showInfo(`
      <div class="info-head">
        <div>
          <h2>${cap(profile.common || profile.query)} ${badge("LIVE", "b-live")}</h2>
          <div class="info-sci">${profile.scientific}</div>
        </div>
      </div>
      ${wiki && wiki.thumbnail ? `<img class="live-photo" src="${wiki.thumbnail}" alt="">` : ""}
      <p class="info-summary">${wiki ? wiki.extract : "No encyclopedia summary found for this species."}</p>
      <div class="stat-grid">
        <div class="stat"><span>Records shown</span><b>${profile.occurrences.length}</b></div>
        <div class="stat"><span>Source</span><b>${profile.source}</b></div>
        <div class="stat"><span>Route</span><b>${est ? "estimated" : "—"}</b></div>
      </div>
      ${
        est
          ? `<div class="info-block"><h3>Estimated movement</h3><p>${est.note}</p></div>`
          : `<div class="info-block"><p class="muted">Not enough dated records to estimate a seasonal route — the dots show where it has been recorded.</p></div>`
      }
      <div class="info-links">
        ${wiki && wiki.url ? `<a href="#" data-ext="${wiki.url}">Wikipedia ↗</a>` : ""}
        <a href="#" data-ext="https://www.gbif.org/species/search?q=${encodeURIComponent(profile.scientific)}">GBIF ↗</a>
      </div>
    `);
  }

  function iucnLabel(code) {
    const map = {
      LC: "Least Concern", NT: "Near Threatened", VU: "Vulnerable",
      EN: "Endangered", CR: "Critically Endangered", DD: "Data Deficient",
    };
    return `${code} · ${map[code] || "—"}`;
  }
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  // ── Mean position (rough camera framing for live lookups) ──────
  function meanPos(points) {
    if (!points || !points.length) return { lat: 20, lng: 0 };
    const lat = points.reduce((a, b) => a + b.lat, 0) / points.length;
    const lng = points.reduce((a, b) => a + b.lng, 0) / points.length;
    return { lat, lng };
  }

  // ── Select a curated fish (catalog click or showFish action) ───
  function selectFish(id) {
    let fish = HR.fishById(id) || HR.findFish(id);
    if (!fish) {
      // Not curated → treat the id as a species name and look it up.
      return lookupSpecies(id);
    }
    HR.catalog.highlight(fish.id);
    renderFishInfo(fish);
    HR.globe.clear();
    const m = fish.migration;
    if (m.migratory && m.route && m.route.length > 1) {
      HR.globe.drawRoute(m.route, m.confidence, { hotspots: fish.hotspots });
    } else {
      HR.globe.showHotspots(fish.hotspots);
    }
  }

  // ── Live species lookup (agent 'lookup' action / live button) ──
  async function lookupSpecies(name) {
    if (!HR.sources.online()) {
      showInfo(
        `<div class="info-head"><h2>${cap(name)}</h2></div>
         <p class="muted">You're in <b>offline</b> mode, so I can't fetch live records.
         Switch to Online or Auto in Settings, or pick a fish from the curated list.</p>`
      );
      return;
    }
    showInfo(
      `<div class="info-head"><h2>${cap(name)} ${badge("searching…", "b-live")}</h2></div>
       <p class="muted">Fetching live records and photo…</p>`
    );
    const profile = await HR.sources.profile(name);
    if (!profile || (!profile.occurrences.length && !profile.wiki)) {
      showInfo(
        `<div class="info-head"><h2>${cap(name)}</h2></div>
         <p class="muted">I couldn't find live records for “${name}”. Try the scientific name, or a nearby species.</p>`
      );
      return;
    }
    renderLiveInfo(profile);
    HR.globe.clear();
    HR.globe.showOccurrences(profile.occurrences);
    if (profile.estimatedMigration) {
      HR.globe.drawRoute(profile.estimatedMigration.route, "estimated");
    } else if (profile.occurrences.length) {
      const c = meanPos(profile.occurrences);
      HR.globe.flyTo(c.lat, c.lng, 2.2, 1400);
    }
  }

  // ── Execute a batch of agent globe actions ─────────────────────
  async function runActions(actions) {
    for (const a of actions || []) {
      try {
        if (!a || !a.type) continue;
        if (a.type === "showFish") selectFish(a.id || a.name);
        else if (a.type === "lookup") await lookupSpecies(a.name || a.id);
        else if (a.type === "flyTo")
          HR.globe.flyTo(a.lat, a.lng, a.altitude || 1.6, 1300);
        else if (a.type === "clear") { HR.globe.clear(); infoEl().classList.remove("show"); }
        else if (a.type === "home") { HR.globe.home(); infoEl().classList.remove("show"); }
      } catch (e) {
        console.warn("action failed", a, e);
      }
    }
  }

  // ── Apply settings to the live UI ──────────────────────────────
  function applySettings() {
    HR.globe.setImagery(HR.state.imagery);
    const online = HR.sources.online();
    const pill = document.getElementById("connPill");
    if (pill) {
      pill.textContent = online ? "● Online" : "○ Offline";
      pill.className = "conn-pill " + (online ? "online" : "offline");
    }
    const imgBtn = document.getElementById("btnImagery");
    if (imgBtn) imgBtn.textContent = HR.state.imagery === "night" ? "🌙" : "☀️";
    const active = document.getElementById("providerPill");
    if (active) {
      HR.agent.resolveActive().then((r) => {
        if (!r) return;
        active.textContent = r.usable
          ? `${HR.agent.PROVIDERS[r.providerId].label}`
          : "No model — local mode";
        active.className = "provider-pill " + (r.usable ? "" : "warn");
      });
    }
  }

  // ── Boot ───────────────────────────────────────────────────────
  function init() {
    loadState();

    const container = document.getElementById("globeViz");
    if (container && window.Globe) HR.globe.init(container);

    HR.catalog.init();
    HR.chat.init();
    HR.settings.init();

    // Header buttons
    const home = document.getElementById("btnHome");
    if (home) home.addEventListener("click", () => {
      HR.globe.home();
      infoEl().classList.remove("show");
      document.querySelectorAll(".fish-item.active").forEach((n) => n.classList.remove("active"));
    });
    const imgBtn = document.getElementById("btnImagery");
    if (imgBtn) imgBtn.addEventListener("click", () => {
      HR.state.imagery = HR.state.imagery === "night" ? "day" : "night";
      saveState();
      applySettings();
    });

    // Live-records overlay button + external links (event delegation)
    infoEl().addEventListener("click", (e) => {
      const live = e.target.closest("[data-live]");
      if (live) { lookupSpecies(live.getAttribute("data-live")); return; }
      const ext = e.target.closest("[data-ext]");
      if (ext) { e.preventDefault(); HR.openExternal(ext.getAttribute("data-ext")); }
    });

    // React to real connectivity changes when in Auto mode.
    window.addEventListener("online", applySettings);
    window.addEventListener("offline", applySettings);

    applySettings();
  }

  return {
    init,
    selectFish,
    lookupSpecies,
    runActions,
    saveState,
    applySettings,
    renderFishInfo,
  };
})();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", HR.app.init);
} else {
  HR.app.init();
}

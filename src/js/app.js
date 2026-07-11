// ==============================================================
// app.js — Orchestrator
//
// Holds app state, boots the globe + UI, executes the agent's globe
// actions, renders fish detail (in the LEFT panel, so it never covers
// the globe), and wires the panel toggles.
// ==============================================================

window.HR = window.HR || {};

HR.app = (function () {
  "use strict";

  const STATE_KEY = "hr_state_v1";
  const DEFAULTS = {
    connectivity: "auto",
    imagery: "day",
    provider: "groq",
    model: "",
    ollamaHost: "http://127.0.0.1:11434",
  };

  function loadState() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STATE_KEY) || "{}"); } catch {}
    HR.state = Object.assign({}, DEFAULTS, saved);
  }
  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(HR.state)); } catch {}
  }

  // ── Left panel: species (top) and details (bottom) are stacked and
  //    both always visible. Picking a fish fills the details section in
  //    place; a draggable divider sets the split (see initDetailDivider). ─
  const $ = (id) => document.getElementById(id);
  let currentFishId = null; // curated fish currently shown in details
  let detailReturn = null;  // fish id to return to from a live overlay

  function updateBack() {
    const b = $("detailBack");
    if (b) b.hidden = !detailReturn;
  }
  // Make sure the details section is on screen (open the left panel; on
  // mobile the drawer overlaps chat, so bring it in front and scroll to it).
  function revealDetail() {
    const ws = $("workspace");
    ws.classList.remove("left-collapsed");
    $("expandLeft").hidden = true;
    if (isMobile()) {
      ws.classList.add("chat-hidden");
      $("detailView").scrollIntoView({ block: "nearest" });
    }
  }
  function fillDetail(html) {
    $("fishInfo").innerHTML = html;
    revealDetail();
  }
  // Reset the details section to a prompt (home / clear actions).
  function clearDetail() {
    currentFishId = null;
    detailReturn = null;
    updateBack();
    $("fishInfo").innerHTML = `<p class="detail-empty muted">Select a species above to see its details.</p>`;
  }

  // ── Rendering helpers ──────────────────────────────────────────
  const badge = (t, c) => `<span class="badge ${c || ""}">${t}</span>`;
  function migBadge(m) {
    if (!m.migratory) return badge("Resident", "b-res");
    return m.confidence === "estimated"
      ? badge("Migratory · estimated route", "b-est")
      : badge("Migratory · documented route", "b-known");
  }
  const iucnLabel = (code) =>
    `${code} · ${({ LC: "Least Concern", NT: "Near Threatened", VU: "Vulnerable",
      EN: "Endangered", CR: "Critically Endangered", DD: "Data Deficient" }[code] || "—")}`;
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  function statRow(icon, k, v) {
    return `<div class="stat">${HR.icon(icon, "stat-ico")}<span>${k}</span><b>${v}</b></div>`;
  }

  function renderFishInfo(f) {
    const m = f.migration;
    fillDetail(`
      <div class="info-head">
        <h2>${f.common}</h2>
        <div class="info-sci">${f.scientific} · ${f.family}</div>
      </div>
      <div class="badge-row">${badge(f.water)} ${badge(f.category)} ${migBadge(m)}</div>
      <p class="info-summary">${f.summary}</p>
      <div class="stat-grid">
        ${statRow("ruler", "Max size", `${f.maxLengthCm} cm · ${f.maxWeightKg} kg`)}
        ${statRow("gauge", "Depth", `${f.depthM[0]}–${f.depthM[1]} m`)}
        ${statRow("thermometer", "Water", `${f.tempC[0]}–${f.tempC[1]} °C`)}
        ${statRow("shield", "Status", iucnLabel(f.iucn))}
      </div>
      <div class="info-block">
        <h3>${HR.icon("hook")} How to catch</h3>
        <p><b>Methods:</b> ${f.angling.methods.join(", ")}<br>
        <b>Baits:</b> ${f.angling.baits.join(", ")}<br>
        <b>Season:</b> ${f.angling.seasons} · <b>Difficulty:</b> ${f.angling.difficulty}</p>
      </div>
      <div class="info-block">
        <h3>${HR.icon("route")} Migration</h3>
        <p><b>${m.pattern}.</b> ${m.note}</p>
      </div>
      <div class="info-block">
        <h3>${HR.icon("pin")} Catch hotspots</h3>
        <ul class="spot-list">${f.hotspots.map((h) => `<li>${h.name}</li>`).join("")}</ul>
      </div>
      <button class="info-live-btn" data-live="${f.scientific}">${HR.icon("globe")} Overlay real records (live)</button>
    `);
  }

  function renderLiveInfo(p) {
    const wiki = p.wiki, est = p.estimatedMigration;
    fillDetail(`
      <div class="info-head">
        <h2>${cap(p.common || p.query)} ${badge("LIVE", "b-live")}</h2>
        <div class="info-sci">${p.scientific}</div>
      </div>
      ${wiki && wiki.thumbnail ? `<img class="live-photo" src="${wiki.thumbnail}" alt="">` : ""}
      <p class="info-summary">${wiki ? wiki.extract : "No encyclopedia summary found for this species."}</p>
      <div class="stat-grid">
        ${statRow("pin", "Records", p.occurrences.length)}
        ${statRow("globe", "Source", p.source)}
        ${statRow("route", "Route", est ? "estimated" : "—")}
      </div>
      ${est
        ? `<div class="info-block"><h3>${HR.icon("route")} Estimated movement</h3><p>${est.note}</p></div>`
        : `<div class="info-block"><p class="muted">Not enough dated records to estimate a seasonal route — the dots show where it's recorded.</p></div>`}
      <div class="info-links">
        ${wiki && wiki.url ? `<a href="#" data-ext="${wiki.url}">${HR.icon("external")} Wikipedia</a>` : ""}
        <a href="#" data-ext="https://www.gbif.org/species/search?q=${encodeURIComponent(p.scientific)}">${HR.icon("external")} GBIF</a>
      </div>
    `);
  }

  function meanPos(points) {
    if (!points || !points.length) return { lat: 18, lng: 0 };
    return {
      lat: points.reduce((a, b) => a + b.lat, 0) / points.length,
      lng: points.reduce((a, b) => a + b.lng, 0) / points.length,
    };
  }

  // ── Selecting / looking up fish ────────────────────────────────
  // A fish belongs in the water unless it's a pure freshwater resident
  // (lake/river species that legitimately sit inland). Marine and
  // sea-run species get their markers snapped off any land they landed on.
  function isMarine(fish) {
    return !(fish.water === "freshwater" && !fish.migration.migratory);
  }

  function selectFish(id) {
    const fish = HR.fishById(id) || HR.findFish(id);
    if (!fish) return lookupSpecies(id);
    currentFishId = fish.id;
    detailReturn = null; // a fresh fish view — nothing to go back to
    updateBack();
    HR.catalog.highlight(fish.id);
    renderFishInfo(fish);
    HR.globe.clear();
    const marine = isMarine(fish);
    const hotspots = marine ? HR.geo.snapPoints(fish.hotspots, 350) : fish.hotspots;
    const m = fish.migration;
    if (m.migratory && m.route && m.route.length > 1) {
      const route = marine ? HR.geo.snapPoints(m.route, 350) : m.route;
      HR.globe.drawRoute(route, m.confidence, { hotspots });
    } else HR.globe.showHotspots(hotspots);
  }

  // Keep only route points that sit on water (after snapping); drop the rest.
  const waterOnly = (pts) => (pts || []).filter((p) => HR.geo.isWater(p.lat, p.lng));

  // Thin the live-record dots so a densely-sampled species (e.g. octopus,
  // ~160 records stacked into overlapping blobs) doesn't crowd the globe.
  // Collapse points onto a grid — one dot per cell — widening the cell until
  // we're under the cap; if a genuinely wide spread is still too dense,
  // fall back to a uniform sample. Estimation still uses the full record set.
  function thinOccurrences(points, cap = 90) {
    if (!points || points.length <= cap) return points || [];
    for (const step of [0.1, 0.25, 0.5, 1, 2, 4]) {
      const seen = new Set(), out = [];
      for (const p of points) {
        const key = Math.round(p.lat / step) + "," + Math.round(p.lng / step);
        if (seen.has(key)) continue;
        seen.add(key); out.push(p);
      }
      if (out.length <= cap) return out;
    }
    const stride = Math.ceil(points.length / cap);
    return points.filter((_, i) => i % stride === 0);
  }

  // Decide whether monthly centroids form a route worth drawing. Too large
  // a span is scattered noise (global records averaging across continents);
  // too small means every month lands on the same spot (e.g. octopus, whose
  // 12 waypoints collapsed into ~2° so their month labels piled on top of
  // each other) — that's a cluster, not a migration, so show only the
  // record cloud.
  function plausibleRoute(pts) {
    if (!pts || pts.length < 3) return false;
    let a = 90, b = -90, c = 180, d = -180;
    for (const p of pts) {
      a = Math.min(a, p.lat); b = Math.max(b, p.lat);
      c = Math.min(c, p.lng); d = Math.max(d, p.lng);
    }
    const latSpan = b - a, lngSpan = d - c;
    return Math.max(latSpan, lngSpan) >= 5 && latSpan < 90 && lngSpan < 140;
  }

  async function lookupSpecies(name, { fromFishId = null } = {}) {
    // When launched from a curated fish's "Overlay real records" button we
    // remember that fish so Back can return to it; list/agent lookups pass
    // nothing, so Back stays hidden.
    detailReturn = fromFishId;
    updateBack();
    if (!HR.sources.online()) {
      fillDetail(`<div class="info-head"><h2>${cap(name)}</h2></div>
        <p class="muted">You're in <b>offline</b> mode, so I can't fetch live records.
        Switch to Online or Auto in Settings, or pick a featured fish.</p>`);
      return;
    }
    fillDetail(`<div class="info-head"><h2>${cap(name)} ${badge("searching…", "b-live")}</h2></div>
      <p class="muted">Fetching live records and photo…</p>`);
    const p = await HR.sources.profile(name);
    if (!p || (!p.occurrences.length && !p.wiki)) {
      fillDetail(`<div class="info-head"><h2>${cap(name)}</h2></div>
        <p class="muted">I couldn't find live records for “${name}”. Try the scientific name, or a nearby species.</p>`);
      return;
    }
    renderLiveInfo(p);
    HR.globe.clear();

    // Live records → pins, pulled off any coastline they overshot, then
    // thinned so dense record clouds don't stack into an unreadable blob.
    const occ = thinOccurrences(HR.geo.snapPoints(p.occurrences, 200));
    HR.globe.showOccurrences(occ);

    // If this species is in our curated atlas, show its clean, documented
    // route and let the live records sit on top — live data augments the
    // atlas, it never replaces it with a noisier guess.
    const cur = HR.fishById(name) || HR.findFish(name) || HR.findFish(p.scientific);
    if (cur && cur.migration.migratory && cur.migration.route && cur.migration.route.length > 1) {
      const marine = isMarine(cur);
      const route = marine ? HR.geo.snapPoints(cur.migration.route, 350) : cur.migration.route;
      const hotspots = marine ? HR.geo.snapPoints(cur.hotspots, 350) : cur.hotspots;
      HR.globe.drawRoute(route, cur.migration.confidence, { hotspots });
      return; // pins (points layer) stay visible above the route
    }

    // Non-curated: draw the estimated route only if every waypoint sits in
    // the water and it reads like a regional migration, not a global scatter.
    if (p.estimatedMigration) {
      const snapped = waterOnly(HR.geo.snapPoints(p.estimatedMigration.route, 700));
      if (plausibleRoute(snapped)) { HR.globe.drawRoute(snapped, "estimated"); return; }
    }
    if (occ.length) {
      const c = meanPos(occ);
      HR.globe.flyTo(c.lat, c.lng, 2.2, 1500);
    }
  }

  async function runActions(actions) {
    for (const a of actions || []) {
      try {
        if (!a || !a.type) continue;
        if (a.type === "showFish") selectFish(a.id || a.name);
        else if (a.type === "lookup") await lookupSpecies(a.name || a.id);
        else if (a.type === "flyTo") HR.globe.flyTo(a.lat, a.lng, a.altitude || 1.6, 1300);
        else if (a.type === "clear") { HR.globe.clear(); clearDetail(); }
        else if (a.type === "home") { HR.globe.home(); clearDetail(); }
      } catch (e) { console.warn("action failed", a, e); }
    }
  }

  // ── Responsive: below this width panels become overlay drawers ──
  const MOBILE_MQ = window.matchMedia("(max-width: 860px)");
  const isMobile = () => MOBILE_MQ.matches;
  function applyViewportLayout() {
    const ws = $("workspace");
    if (isMobile()) {
      // full-bleed globe; both drawers closed until the user opens one
      ws.classList.add("is-mobile", "left-collapsed", "chat-hidden");
      $("expandLeft").hidden = false;
    } else {
      ws.classList.remove("is-mobile", "left-collapsed", "chat-hidden");
      $("expandLeft").hidden = true;
    }
  }

  // ── Panel toggles ──────────────────────────────────────────────
  function toggleChat(force) {
    const ws = $("workspace");
    const hidden = force === undefined ? !ws.classList.contains("chat-hidden") : !force;
    ws.classList.toggle("chat-hidden", hidden);
    // opening chat on mobile closes the left drawer (they overlap)
    if (!hidden && isMobile()) collapseLeft(true);
  }
  function collapseLeft(collapsed) {
    const ws = $("workspace");
    ws.classList.toggle("left-collapsed", collapsed);
    $("expandLeft").hidden = !collapsed;
    // opening the left drawer on mobile closes chat
    if (!collapsed && isMobile()) ws.classList.add("chat-hidden");
  }

  // ── Left panel: drag the divider to resize the species / details split.
  //    The species (top) section takes an explicit, clamped height and the
  //    details section fills the rest; the choice persists as you browse. ─
  function initDetailDivider() {
    const divider = $("detailDivider"), cat = $("catalogView"), panel = $("leftPanel");
    if (!divider || !cat || !panel) return;
    let dragging = false;
    const clamp = (y) => {
      const top = cat.getBoundingClientRect().top;
      const maxH = panel.getBoundingClientRect().bottom - top - 150; // keep details usable
      return Math.max(96, Math.min(y - top, maxH));
    };
    divider.addEventListener("pointerdown", (e) => {
      dragging = true;
      cat.classList.add("resized");
      try { divider.setPointerCapture(e.pointerId); } catch {}
      document.body.style.userSelect = "none";
      e.preventDefault();
    });
    divider.addEventListener("pointermove", (e) => {
      if (dragging) cat.style.height = clamp(e.clientY) + "px";
    });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      document.body.style.userSelect = "";
      try { divider.releasePointerCapture(e.pointerId); } catch {}
    };
    divider.addEventListener("pointerup", end);
    divider.addEventListener("pointercancel", end);
  }

  // ── Apply settings ─────────────────────────────────────────────
  function applySettings() {
    HR.globe.setImagery(HR.state.imagery);
    const online = HR.sources.online();
    const pill = $("connPill");
    if (pill) { pill.textContent = online ? "Online" : "Offline"; pill.className = "conn-pill " + (online ? "online" : "offline"); }
    const imgUse = document.querySelector("#btnImagery use");
    if (imgUse) imgUse.setAttribute("href", HR.state.imagery === "night" ? "#bk-moon" : "#bk-sun");
    const prov = $("providerPill");
    if (prov) HR.agent.resolveActive().then((r) => {
      if (!r) return;
      prov.textContent = r.usable ? HR.agent.PROVIDERS[r.providerId].label : "Local mode";
      prov.className = "provider-pill " + (r.usable ? "" : "warn");
    });
  }

  // ── Boot ───────────────────────────────────────────────────────
  function init() {
    loadState();
    const container = $("globeViz");
    if (container && window.Globe) HR.globe.init(container);

    HR.catalog.init();
    HR.chat.init();
    HR.settings.init();

    $("btnHome").addEventListener("click", () => {
      HR.globe.home(); clearDetail();
      document.querySelectorAll(".fish-item.active").forEach((n) => n.classList.remove("active"));
    });
    $("btnImagery").addEventListener("click", () => {
      HR.state.imagery = HR.state.imagery === "night" ? "day" : "night";
      saveState(); applySettings();
    });
    $("btnChat").addEventListener("click", () => toggleChat());
    $("hideChat").addEventListener("click", () => toggleChat(false));
    $("collapseLeft").addEventListener("click", () => collapseLeft(true));
    $("expandLeft").addEventListener("click", () => collapseLeft(false));
    // Back returns from a live-records overlay to the fish it was launched
    // from; with nothing to return to it just clears the details section.
    $("detailBack").addEventListener("click", () => {
      if (detailReturn) selectFish(detailReturn);
      else clearDetail();
    });
    initDetailDivider();
    clearDetail(); // start with the "select a species" prompt

    $("fishInfo").addEventListener("click", (e) => {
      const live = e.target.closest("[data-live]");
      if (live) { lookupSpecies(live.getAttribute("data-live"), { fromFishId: currentFishId }); return; }
      const ext = e.target.closest("[data-ext]");
      if (ext) { e.preventDefault(); HR.openExternal(ext.getAttribute("data-ext")); }
    });

    window.addEventListener("online", applySettings);
    window.addEventListener("offline", applySettings);

    // Responsive: set the drawer layout now and whenever we cross the
    // mobile breakpoint (covers desktop-window resize and rotation).
    MOBILE_MQ.addEventListener("change", applyViewportLayout);
    applyViewportLayout();

    applySettings();
  }

  return {
    init, selectFish, lookupSpecies, runActions, saveState, applySettings,
    toggleChat, clearDetail,
  };
})();

if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", HR.app.init);
else HR.app.init();

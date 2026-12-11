// ==============================================================
// app.js — Orchestrator
//
// Holds app state, boots the globe + UI, renders fish details in the left
// panel (so they never cover the globe), wires the panel toggles, and is
// the one place that draws on the globe for both the person and the agent.
//
// Coordinates are drawn exactly as they are held: curated points are
// checked against the land map by scripts/checks/atlas.mjs, and live
// records are drawn where they were recorded, never nudged.
// ==============================================================

window.HR = window.HR || {};

HR.app = (function () {
  "use strict";

  const STATE_KEY = "hr_state_v1";
  const DEFAULTS = {
    connectivity: "auto",
    imagery: "day",
    provider: "auto",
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

  const $ = (id) => document.getElementById(id);
  const esc = HR.esc;
  let currentFishId = null; // curated fish currently shown in details
  let detailReturn = null;  // fish id to return to from a live overlay
  let liveView = null;      // { profile, month } for the live month filter

  function updateBack() {
    const b = $("detailBack");
    if (b) b.hidden = !detailReturn;
  }
  // Make sure the details section is on screen (open the left panel; on
  // mobile the drawer overlaps chat, so bring it in front).
  function revealDetail({ quiet = false } = {}) {
    const ws = $("workspace");
    if (isMobile()) {
      if (quiet) return; // the agent is talking: keep the chat in front
      ws.classList.add("chat-hidden");
    }
    ws.classList.remove("left-collapsed");
    $("expandLeft").hidden = true;
    const d = $("detailView");
    if (d && isMobile()) d.scrollIntoView({ block: "nearest" });
  }
  function fillDetail(html, opts) {
    $("fishInfo").innerHTML = html;
    $("fishInfo").scrollTop = 0;
    revealDetail(opts);
  }
  function clearDetail() {
    currentFishId = null;
    detailReturn = null;
    liveView = null;
    updateBack();
    $("fishInfo").innerHTML = `<p class="detail-empty muted">Pick a species, search any fish, or ask the specialist.</p>`;
  }

  // ── Rendering helpers ──────────────────────────────────────────
  const badge = (t, c) => `<span class="badge ${c || ""}">${esc(t)}</span>`;
  function migBadge(m) {
    if (!m.migratory) return badge("Resident", "b-res");
    return m.confidence === "estimated"
      ? badge("Migratory · approximate route", "b-est")
      : badge("Migratory · documented route", "b-known");
  }
  const IUCN = { LC: "Least Concern", NT: "Near Threatened", VU: "Vulnerable",
    EN: "Endangered", CR: "Critically Endangered", DD: "Data Deficient" };
  const iucnLabel = (code) => `${code} · ${IUCN[code] || "not assessed"}`;
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const statRow = (icon, k, v) =>
    `<div class="stat">${HR.icon(icon, "stat-ico")}<span>${esc(k)}</span><b>${esc(v)}</b></div>`;
  const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function renderFishInfo(f, opts) {
    const m = f.migration;
    fillDetail(`
      <div class="info-head">
        <h2>${esc(f.common)}</h2>
        <div class="info-sci">${esc(f.scientific)} · ${esc(f.family)}</div>
      </div>
      <div class="badge-row">${badge(f.water)} ${badge(f.category)} ${migBadge(m)}</div>
      <p class="info-summary">${esc(f.summary)}</p>
      <div class="stat-grid">
        ${statRow("ruler", "Max size", `${f.maxLengthCm} cm · ${f.maxWeightKg} kg`)}
        ${statRow("gauge", "Depth", `${f.depthM[0]}–${f.depthM[1]} m`)}
        ${statRow("thermometer", "Water", `${f.tempC[0]}–${f.tempC[1]} °C`)}
        ${statRow("shield", "Status", iucnLabel(f.iucn))}
      </div>
      <div class="info-block">
        <h3>${HR.icon("hook")} How to catch</h3>
        <p><b>Methods:</b> ${esc(f.angling.methods.join(", "))}<br>
        <b>Baits:</b> ${esc(f.angling.baits.join(", "))}<br>
        <b>Season:</b> ${esc(f.angling.seasons)} · <b>Difficulty:</b> ${esc(f.angling.difficulty)}</p>
      </div>
      <div class="info-block">
        <h3>${HR.icon("route")} Migration</h3>
        <p><b>${esc(m.pattern)}.</b> ${esc(m.note)}</p>
      </div>
      <div class="info-block">
        <h3>${HR.icon("pin")} Catch hotspots</h3>
        <ul class="spot-list">${f.hotspots.map((h) =>
          `<li><button class="spot-btn" data-fly="${h.lat},${h.lng}">${esc(h.name)}<span>${h.lat.toFixed(2)}, ${h.lng.toFixed(2)}</span></button></li>`).join("")}</ul>
      </div>
      <button class="info-live-btn" data-live="${esc(f.scientific)}">${HR.icon("globe")} Show real records (live)</button>
    `, opts);
  }

  // Live records for the chosen month (or all of them).
  function liveMonthPoints() {
    if (!liveView) return [];
    const pts = liveView.profile.occurrences;
    return liveView.month ? pts.filter((p) => p.month === liveView.month) : pts;
  }
  function monthCounts(points) {
    const c = new Array(12).fill(0);
    for (const p of points) if (p.month) c[p.month - 1]++;
    return c;
  }

  function renderLiveInfo(p, opts) {
    const wiki = p.wiki;
    // Exact counts over every record when the source gives them, else the
    // sample's own.
    const exact = Array.isArray(p.monthTotals) && p.monthTotals.some((n) => n > 0);
    const counts = exact ? p.monthTotals : monthCounts(p.occurrences);
    const peak = Math.max(1, ...counts);
    const title = p.common ? cap(p.common) : p.scientific;
    fillDetail(`
      <div class="info-head">
        <h2>${esc(title)} ${badge("Live", "b-live")}</h2>
        <div class="info-sci">${esc(p.scientific)}${p.family ? " · " + esc(p.family) : ""}</div>
      </div>
      ${wiki && wiki.thumbnail ? `<img class="live-photo" src="${esc(wiki.thumbnail)}" alt="">` : ""}
      <p class="info-summary">${wiki ? esc(wiki.extract) : "No encyclopedia summary found for this species."}</p>
      <div class="stat-grid">
        ${statRow("pin", "Records worldwide", (p.totalRecords || 0).toLocaleString())}
        ${statRow("globe", "Source", p.source)}
        ${statRow("route", "Sampled records", String(p.occurrences.length))}
      </div>
      <div class="info-block">
        <h3>${HR.icon("calendar")} Records by month</h3>
        <div class="month-bars" role="group" aria-label="Filter records by month">
          <button class="month-all ${liveView && liveView.month ? "" : "active"}" data-month="0">All</button>
          ${counts.map((n, i) => `
            <button class="month-bar ${liveView && liveView.month === i + 1 ? "active" : ""}" data-month="${i + 1}" title="${MONTH[i]}: ${n.toLocaleString()} records">
              <i style="height:${Math.round((n / peak) * 100)}%"></i><span>${MONTH[i][0]}</span>
            </button>`).join("")}
        </div>
        <p class="muted small">Bars: ${exact ? "all dated records worldwide" : "records in the sample"}. Each dot is a real sighting or catch record; pick a month to see where it was recorded then.</p>
      </div>
      ${p.countries && p.countries.length ? `
      <div class="info-block">
        <h3>${HR.icon("pin")} Most records</h3>
        <p>${p.countries.slice(0, 6).map((c) => `${esc(c.code)} <span class="muted">${c.records.toLocaleString()}</span>`).join(" · ")}</p>
      </div>` : ""}
      <div class="info-links">
        ${wiki && wiki.url ? `<a href="#" data-ext="${esc(wiki.url)}">${HR.icon("external")} Wikipedia</a>` : ""}
        ${p.gbifKey ? `<a href="#" data-ext="https://www.gbif.org/species/${encodeURIComponent(p.gbifKey)}">${HR.icon("external")} GBIF</a>` : ""}
      </div>
    `, opts);
  }

  // ── Thinning dense record clouds ────────────────────────────────
  // Collapse points onto a grid, one dot per cell, widening the cell until
  // under the cap; a genuinely wide spread falls back to a uniform sample.
  function thinOccurrences(points, cap = 160) {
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

  function drawLiveRecords({ fly = true } = {}) {
    const pts = thinOccurrences(liveMonthPoints());
    HR.globe.showOccurrences(pts, { fly });
    return pts.length;
  }

  // ── Selecting / looking up fish ────────────────────────────────
  // Draws a curated fish and returns a compact summary of what it drew.
  function selectFish(id, { quiet = false } = {}) {
    const fish = HR.fishById(id) || HR.findFish(id);
    if (!fish) return null;
    currentFishId = fish.id;
    detailReturn = null;
    liveView = null;
    updateBack();
    HR.catalog.highlight(fish.id);
    renderFishInfo(fish, { quiet });
    HR.globe.clear();
    const m = fish.migration;
    if (m.migratory && m.route && m.route.length > 1) {
      HR.globe.drawRoute(m.route, m.confidence, { hotspots: fish.hotspots });
    } else HR.globe.showHotspots(fish.hotspots);
    return fish;
  }

  // Fetches and draws a live species. Returns the profile (or null).
  async function lookupSpecies(name, { fromFishId = null, quiet = false } = {}) {
    detailReturn = fromFishId;
    updateBack();
    if (!HR.sources.online()) {
      fillDetail(`<div class="info-head"><h2>${esc(cap(name))}</h2></div>
        <p class="muted">You're offline, so live records can't be fetched.
        Switch to Online or Auto in Settings, or pick a featured fish.</p>`, { quiet });
      return null;
    }
    fillDetail(`<div class="info-head"><h2>${esc(cap(name))} ${badge("Searching", "b-live")}</h2></div>
      <div class="loading-line"><span></span></div>
      <p class="muted">Gathering records from every month of the year, and a photo.</p>`, { quiet });
    const p = await HR.sources.profile(name);
    if (!p || (!p.occurrences.length && !p.wiki)) {
      fillDetail(`<div class="info-head"><h2>${esc(cap(name))}</h2></div>
        <p class="muted">No live records found for “${esc(name)}”. Try the scientific name, or a related species.</p>`, { quiet });
      return null;
    }
    liveView = { profile: p, month: 0 };
    renderLiveInfo(p, { quiet });
    HR.globe.clear();

    // A species in the curated atlas also gets its documented route.
    const cur = HR.findFish(p.scientific) || (fromFishId && HR.fishById(fromFishId));
    if (cur && cur.migration.migratory && cur.migration.route.length > 1) {
      HR.globe.drawRoute(cur.migration.route, cur.migration.confidence, { hotspots: cur.hotspots });
      drawLiveRecords({ fly: false });
    } else {
      drawLiveRecords({ fly: true });
    }
    return p;
  }

  async function setLiveMonth(month) {
    if (!liveView) return 0;
    const view = liveView;
    view.month = month;
    renderLiveInfo(view.profile, { quiet: true });
    drawLiveRecords({ fly: false });
    // The sample is four seasonal pages; a month it holds few records of is
    // fetched on its own, then merged in.
    const p = view.profile;
    const have = month ? p.occurrences.filter((o) => o.month === month).length : Infinity;
    if (month && have < 40 && p.gbifKey && p.source === "GBIF") {
      const more = await HR.sources.monthRecords(p.gbifKey, month);
      if (liveView !== view) return have; // another fish was opened meanwhile
      const seen = new Set(p.occurrences.map((o) => o.id));
      p.occurrences = p.occurrences.concat(more.filter((o) => !seen.has(o.id)));
      if (view.month === month) drawLiveRecords({ fly: false });
    }
    return liveMonthPoints().length;
  }

  // ── Places the agent names ─────────────────────────────────────
  function markPlaces(spots, { fly = true } = {}) {
    const clean = (spots || [])
      .map((s) => ({ name: String(s.name || "").slice(0, 60), lat: Number(s.lat), lng: Number(s.lng) }))
      .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng) && Math.abs(s.lat) <= 90 && Math.abs(s.lng) <= 180)
      .slice(0, 12);
    if (!clean.length) return 0;
    HR.globe.showPlaces(clean, { fly });
    return clean.length;
  }

  function showArea(lat, lng, radiusKm, label) {
    HR.globe.showArea(lat, lng, radiusKm, label);
  }

  // Executes actions from the text protocol (models without tool calls).
  async function runActions(actions) {
    for (const a of actions || []) {
      try {
        if (!a || !a.type) continue;
        if (a.type === "showFish") selectFish(a.id || a.name, { quiet: true });
        else if (a.type === "lookup") await lookupSpecies(a.name || a.id, { quiet: true });
        else if (a.type === "flyTo") HR.globe.flyTo(+a.lat, +a.lng, +a.altitude || 1.6, 1300);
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
    if (!hidden && isMobile()) collapseLeft(true);
    if (!hidden) setTimeout(() => { const i = $("chatInput"); if (i) i.focus(); }, 60);
  }
  function collapseLeft(collapsed) {
    const ws = $("workspace");
    ws.classList.toggle("left-collapsed", collapsed);
    $("expandLeft").hidden = !collapsed;
    if (!collapsed && isMobile()) ws.classList.add("chat-hidden");
  }

  // ── Left panel: drag the divider to resize species / details ───
  function initDetailDivider() {
    const divider = $("detailDivider"), cat = $("catalogView"), panel = $("leftPanel");
    if (!divider || !cat || !panel) return;
    let dragging = false;
    const clamp = (y) => {
      const top = cat.getBoundingClientRect().top;
      const maxH = panel.getBoundingClientRect().bottom - top - 150;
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
    if (imgUse) imgUse.setAttribute("href", HR.state.imagery === "night" ? "#bk-sun" : "#bk-moon");
    const prov = $("providerPill");
    if (prov) HR.agent.resolveActive().then((r) => {
      const usable = r && r.usable;
      prov.textContent = usable ? r.p.label : "Local mode";
      prov.title = usable ? `The specialist runs on ${r.p.label}` : "Add a provider key in Settings for full conversations";
      prov.className = "provider-pill " + (usable ? "" : "warn");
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
    $("detailBack").addEventListener("click", () => {
      if (detailReturn) selectFish(detailReturn);
      else clearDetail();
    });
    initDetailDivider();
    clearDetail();

    $("fishInfo").addEventListener("click", (e) => {
      const live = e.target.closest("[data-live]");
      if (live) { lookupSpecies(live.getAttribute("data-live"), { fromFishId: currentFishId }); return; }
      const month = e.target.closest("[data-month]");
      if (month) { setLiveMonth(Number(month.getAttribute("data-month")) || 0); return; }
      const fly = e.target.closest("[data-fly]");
      if (fly) {
        const [lat, lng] = fly.getAttribute("data-fly").split(",").map(Number);
        HR.globe.flyTo(lat, lng, 0.9, 1200);
        return;
      }
      const ext = e.target.closest("[data-ext]");
      if (ext) { e.preventDefault(); HR.openExternal(ext.getAttribute("data-ext")); }
    });

    // Keyboard: "/" focuses search, Escape closes settings or stops a reply.
    document.addEventListener("keydown", (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "");
      if (e.key === "/" && !typing) { e.preventDefault(); $("catalogSearch").focus(); }
      if (e.key === "Escape") {
        if (HR.settings.isOpen()) HR.settings.close();
        else HR.chat.stop();
      }
    });

    window.addEventListener("online", applySettings);
    window.addEventListener("offline", applySettings);
    MOBILE_MQ.addEventListener("change", applyViewportLayout);
    applyViewportLayout();
    applySettings();
  }

  return {
    init, selectFish, lookupSpecies, runActions, saveState, applySettings,
    toggleChat, clearDetail, markPlaces, showArea, setLiveMonth,
  };
})();

if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", HR.app.init);
else HR.app.init();

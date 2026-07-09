// ==============================================================
// ui/catalog.js — Species browser (left panel)
//
// Two scopes:
//   • Featured — the curated offline set (instant, works offline)
//   • All species (live) — searches the world's fishes via GBIF
//
// Clicking a fish drives the globe + shows the detail view.
// ==============================================================

window.HR = window.HR || {};

HR.catalog = (function () {
  "use strict";

  let listEl, searchEl, countEl, scopeEl;
  let scope = "curated";
  let liveTimer = null;

  function tag(text, cls) {
    return `<span class="tag ${cls || ""}">${text}</span>`;
  }

  function curatedItem(f) {
    const mig = f.migration.migratory
      ? tag(f.migration.confidence === "estimated" ? "migratory ~" : "migratory", "tag-mig")
      : tag("resident", "tag-res");
    return `
      <button class="fish-item" data-id="${f.id}" title="${f.scientific}">
        <span class="fish-ico">${HR.icon(HR.waterIcon(f.water))}</span>
        <span class="fish-item-body">
          <span class="fish-name">${f.common}</span>
          <span class="fish-sci">${f.scientific}</span>
          <span class="fish-tags">${tag(f.water)} ${mig}</span>
        </span>
      </button>`;
  }

  function liveItem(r) {
    const name = r.common || r.scientific;
    return `
      <button class="fish-item" data-name="${r.scientific}" title="${r.scientific}">
        <span class="fish-ico">${HR.icon("fish")}</span>
        <span class="fish-item-body">
          <span class="fish-name">${name}</span>
          <span class="fish-sci">${r.scientific}${r.family ? " · " + r.family : ""}</span>
          <span class="fish-tags">${tag("live")}</span>
        </span>
      </button>`;
  }

  function renderCurated(filter) {
    const q = (filter || "").trim().toLowerCase();
    const rows = HR.FISH.filter(
      (f) => !q ||
        f.common.toLowerCase().includes(q) ||
        f.scientific.toLowerCase().includes(q) ||
        f.family.toLowerCase().includes(q) ||
        f.water.includes(q)
    );
    listEl.innerHTML = rows.map(curatedItem).join("") ||
      `<div class="catalog-empty">No featured fish match “${filter}”.<br>Try <b>All species · live</b> above.</div>`;
    countEl.textContent = `${rows.length} featured`;
  }

  async function renderLive(query) {
    const q = (query || "").trim();
    if (q.length < 2) {
      listEl.innerHTML = `<div class="catalog-empty">Type a fish name to search the world's species.</div>`;
      countEl.textContent = "live";
      return;
    }
    if (!HR.sources.online()) {
      listEl.innerHTML = `<div class="catalog-empty">Live search needs a connection. Switch to Online in Settings, or use Featured.</div>`;
      return;
    }
    listEl.innerHTML = `<div class="catalog-loading">${HR.icon("search")}<span>Searching…</span></div>`;
    const results = await HR.sources.searchSpecies(q, { limit: 30 });
    if (query !== searchEl.value) return; // stale
    listEl.innerHTML = results.map(liveItem).join("") ||
      `<div class="catalog-empty">No fish found for “${q}”.</div>`;
    countEl.textContent = `${results.length} found`;
  }

  function render() {
    if (scope === "curated") renderCurated(searchEl.value);
    else renderLive(searchEl.value);
  }

  function setScope(next) {
    scope = next;
    scopeEl.querySelectorAll(".seg-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.scope === scope)
    );
    searchEl.placeholder = scope === "curated" ? "Search featured…" : "Search all species…";
    render();
  }

  function init() {
    listEl = document.getElementById("catalogList");
    searchEl = document.getElementById("catalogSearch");
    countEl = document.getElementById("catalogCount");
    scopeEl = document.getElementById("catalogScope");
    if (!listEl) return;

    renderCurated("");

    searchEl.addEventListener("input", () => {
      if (scope === "curated") { renderCurated(searchEl.value); return; }
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => renderLive(searchEl.value), 320);
    });

    // In live mode, Enter looks up exactly what you typed (robust path).
    searchEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && scope === "live" && searchEl.value.trim().length >= 2) {
        e.preventDefault();
        HR.app.lookupSpecies(searchEl.value.trim());
      }
    });

    scopeEl.addEventListener("click", (e) => {
      const b = e.target.closest(".seg-btn");
      if (b) setScope(b.dataset.scope);
    });

    listEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".fish-item");
      if (!btn) return;
      listEl.querySelectorAll(".fish-item.active").forEach((n) => n.classList.remove("active"));
      btn.classList.add("active");
      if (btn.dataset.id) HR.app.selectFish(btn.dataset.id);
      else if (btn.dataset.name) HR.app.lookupSpecies(btn.dataset.name);
    });
  }

  function highlight(id) {
    if (!listEl) return;
    listEl.querySelectorAll(".fish-item.active").forEach((n) => n.classList.remove("active"));
    const btn = listEl.querySelector(`.fish-item[data-id="${id}"]`);
    if (btn) { btn.classList.add("active"); btn.scrollIntoView({ block: "nearest" }); }
  }

  return { init, render, highlight, setScope };
})();

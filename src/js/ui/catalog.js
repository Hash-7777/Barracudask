// ==============================================================
// ui/catalog.js — Curated species browser (left sidebar)
//
// Renders the curated fish as a searchable list. Clicking a fish
// drives the globe (via HR.app.selectFish) and fills the info card.
// ==============================================================

window.HR = window.HR || {};

HR.catalog = (function () {
  "use strict";

  let listEl, searchEl, countEl;

  const WATER_ICON = {
    saltwater: "🌊",
    freshwater: "🏞️",
    anadromous: "🐟",
    catadromous: "🐍",
    brackish: "🐚",
  };

  function tag(text, cls) {
    return `<span class="tag ${cls || ""}">${text}</span>`;
  }

  function itemHTML(f) {
    const mig = f.migration.migratory
      ? tag(f.migration.confidence === "estimated" ? "migratory ~" : "migratory", "tag-mig")
      : tag("resident", "tag-res");
    return `
      <button class="fish-item" data-id="${f.id}" title="${f.scientific}">
        <span class="fish-emoji">${WATER_ICON[f.water] || "🐟"}</span>
        <span class="fish-item-body">
          <span class="fish-name">${f.common}</span>
          <span class="fish-sci">${f.scientific}</span>
          <span class="fish-tags">${tag(f.water)} ${mig}</span>
        </span>
      </button>`;
  }

  function render(filter) {
    const q = (filter || "").trim().toLowerCase();
    const rows = HR.FISH.filter(
      (f) =>
        !q ||
        f.common.toLowerCase().includes(q) ||
        f.scientific.toLowerCase().includes(q) ||
        f.family.toLowerCase().includes(q) ||
        f.water.includes(q)
    );
    listEl.innerHTML = rows.map(itemHTML).join("") ||
      `<div class="catalog-empty">No fish match “${filter}”.<br>Try the chat to look up any species live.</div>`;
    countEl.textContent = `${rows.length} species`;
  }

  function init() {
    listEl = document.getElementById("catalogList");
    searchEl = document.getElementById("catalogSearch");
    countEl = document.getElementById("catalogCount");
    if (!listEl) return;

    render("");

    searchEl.addEventListener("input", () => render(searchEl.value));

    listEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".fish-item");
      if (!btn) return;
      const id = btn.dataset.id;
      listEl.querySelectorAll(".fish-item.active").forEach((n) => n.classList.remove("active"));
      btn.classList.add("active");
      HR.app.selectFish(id);
    });
  }

  function highlight(id) {
    if (!listEl) return;
    listEl.querySelectorAll(".fish-item.active").forEach((n) => n.classList.remove("active"));
    const btn = listEl.querySelector(`.fish-item[data-id="${id}"]`);
    if (btn) {
      btn.classList.add("active");
      btn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  return { init, render, highlight };
})();

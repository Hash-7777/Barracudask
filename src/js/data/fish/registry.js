// ==============================================================
// data/fish/registry.js — Curated atlas registry & lookups
//
// The curated offline core. Species live in per-habitat files
// (pelagic.js, reef-demersal.js, diadromous.js, freshwater.js);
// each appends to the shared HR.FISH array. This file exposes the
// lookups the rest of the app uses. Load order (see index.html):
// the habitat files first, then this registry.
//
// Live GBIF/OBIS/Wikipedia lookups (data/sources.js) extend the atlas
// for any other species on demand.
//
// ── Species shape ─────────────────────────────────────────────
//   id           kebab-case unique key
//   common       display name
//   scientific   binomial name
//   family       "Family — plain-English group"
//   water        saltwater | freshwater | anadromous | catadromous | brackish
//   category     pelagic | reef | demersal | anadromous | catadromous | freshwater
//                  (category also decides which habitat file it belongs in)
//   iucn         LC | NT | VU | EN | CR | DD
//   maxLengthCm, maxWeightKg, depthM:[min,max], tempC:[min,max], diet, summary
//   angling      { methods[], baits[], seasons, difficulty }
//   hotspots     [ { name, lat, lng } ]  → catch-spot pins
//   migration    { migratory, confidence, pattern, note, route[] }
//     confidence "known"     — a well-documented, tracked route
//                "estimated" — a seasonal tendency drawn to illustrate
//                              movement, not a tracked path (labelled)
//                "resident"  — non-migratory (route: [])
//     route      [ { name, lat, lng, month? } ]  → globe arc waypoints
//
// Coordinates are [lat, lng] in degrees. Facts are approximate and
// meant as a starting atlas — the agent and live data refine them.
// ==============================================================

window.HR = window.HR || {};
HR.FISH = HR.FISH || [];

// ── Lookups ────────────────────────────────────────────────────
HR.fishById = (id) => HR.FISH.find((f) => f.id === id) || null;

HR.findFish = (query) => {
  if (!query) return null;
  const q = String(query).trim().toLowerCase();
  // exact id / common / scientific
  let hit = HR.FISH.find(
    (f) =>
      f.id === q ||
      f.common.toLowerCase() === q ||
      f.scientific.toLowerCase() === q
  );
  if (hit) return hit;
  // partial contains (common or scientific or a distinctive word)
  hit = HR.FISH.find(
    (f) =>
      f.common.toLowerCase().includes(q) ||
      f.scientific.toLowerCase().includes(q) ||
      q.includes(f.common.toLowerCase())
  );
  return hit || null;
};

// A compact directory the agent is grounded on (kept small on tokens).
HR.fishDirectory = () =>
  HR.FISH.map((f) => ({
    id: f.id,
    common: f.common,
    scientific: f.scientific,
    water: f.water,
    migratory: f.migration.migratory,
  }));

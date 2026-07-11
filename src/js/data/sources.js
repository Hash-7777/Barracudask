// ==============================================================
// data/sources.js — Live fish data (online)
//
// Free, keyless, CORS-open science APIs, fetched straight from JS:
//   • GBIF   — global occurrence records (where a species is seen/caught)
//   • OBIS   — marine occurrence records (ocean species)
//   • Wikipedia REST — a plain-language species blurb + photo
//
// These extend the curated offline set (data/fish.js) to ANY species
// on demand. When the app is in offline mode, every call short-circuits
// to null so nothing hits the network.
// ==============================================================

window.HR = window.HR || {};

HR.sources = (function () {
  "use strict";

  const GBIF = "https://api.gbif.org/v1";
  const OBIS = "https://api.obis.org/v3";
  const WIKI = "https://en.wikipedia.org/api/rest_v1";

  function online() {
    // app.js sets HR.state.connectivity to "online" | "offline" | "auto"
    const mode = HR.state && HR.state.connectivity;
    if (mode === "offline") return false;
    if (mode === "online") return true;
    return typeof navigator === "undefined" ? true : navigator.onLine;
  }

  async function getJSON(url, { timeout = 12000, headers = {} } = {}) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, {
        signal: ctrl.signal,
        headers: { Accept: "application/json", ...headers },
        referrerPolicy: "no-referrer",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }

  // ── GBIF: resolve a name → taxon key + canonical/vernacular name ──
  // /match is fuzzy on SCIENTIFIC names; if that misses (e.g. the user
  // gave a common name like "great barracuda") fall back to full-text
  // species search and take the best accepted species.
  async function matchSpecies(name) {
    if (!online() || !name) return null;

    // Prefer a common-name (vernacular) hit that is a fish. This rescues
    // queries like "koi": GBIF's fuzzy scientific match sends it to a
    // look-alike species epithet (the parasite "Myxobolus koi", 0 records),
    // while a vernacular search resolves it to Cyprinus rubrofuscus.
    const vhit = (await vernacularFish(name, { limit: 1 }))[0];
    if (vhit)
      return { gbifKey: vhit.key, canonicalName: vhit.scientific, rank: "SPECIES", vernacular: vhit.common, classKey: null };

    let usageKey = null, canonicalName = null, rank = null, classKey = null;
    try {
      const m = await getJSON(
        `${GBIF}/species/match?name=${encodeURIComponent(name)}`
      );
      if (m && m.usageKey && m.matchType && m.matchType !== "NONE") {
        usageKey = m.usageKey;
        canonicalName = m.canonicalName || m.scientificName;
        rank = m.rank;
        classKey = m.classKey;
      }
    } catch {}

    if (!usageKey) {
      try {
        const s = await getJSON(
          `${GBIF}/species/search?q=${encodeURIComponent(
            name
          )}&rank=SPECIES&status=ACCEPTED&limit=5`
        );
        const hit = (s.results || []).find((r) => (r.nubKey || r.key) && r.canonicalName);
        if (hit) {
          usageKey = hit.nubKey || hit.key; // occurrence API needs the backbone key
          canonicalName = hit.canonicalName;
          rank = hit.rank;
          classKey = hit.classKey;
        }
      } catch {}
    }
    if (!usageKey) return null;

    let vernacular = null;
    try {
      const v = await getJSON(`${GBIF}/species/${usageKey}/vernacularNames?limit=30`);
      const en = (v.results || []).find(
        (r) => (r.language || "").toLowerCase() === "eng"
      );
      vernacular = en ? en.vernacularName : null;
    } catch {}

    return { gbifKey: usageKey, canonicalName: canonicalName || name, rank, vernacular, classKey };
  }

  function mapOcc(results) {
    return (results || [])
      .filter(
        (r) =>
          Number.isFinite(r.decimalLatitude) &&
          Number.isFinite(r.decimalLongitude)
      )
      .map((r) => ({
        lat: r.decimalLatitude,
        lng: r.decimalLongitude,
        month: r.month || null, // 1..12
        year: r.year || null,
        country: r.country || null,
        waterBody: r.waterBody || null,
        basis: r.basisOfRecord || null,
        source: "GBIF",
      }));
  }

  // ── GBIF: georeferenced occurrences (pins) ──────────────────────
  async function occurrences(name, { limit = 300, match } = {}) {
    if (!online() || !name) return [];
    try {
      if (match === undefined) match = await matchSpecies(name);
      const key = match && match.gbifKey;
      const common = "&hasCoordinate=true&hasGeospatialIssue=false&limit=" + limit;

      // Primary: taxonKey (catches synonyms). Fallback: exact scientific
      // name — some backbone keys have no occurrences under that exact id.
      let out = [];
      if (key) {
        const d = await getJSON(`${GBIF}/occurrence/search?taxonKey=${key}${common}`);
        out = mapOcc(d.results);
      }
      if (!out.length) {
        const sci = (match && match.canonicalName) || name;
        const d = await getJSON(
          `${GBIF}/occurrence/search?scientificName=${encodeURIComponent(sci)}${common}`
        );
        out = mapOcc(d.results);
      }
      return out;
    } catch {
      return [];
    }
  }

  // ── OBIS: marine occurrences (fallback / ocean-focused) ─────────
  async function obisOccurrences(name, { limit = 300 } = {}) {
    if (!online() || !name) return [];
    try {
      const data = await getJSON(
        `${OBIS}/occurrence?scientificname=${encodeURIComponent(
          name
        )}&size=${limit}`
      );
      return (data.results || [])
        .filter(
          (r) =>
            Number.isFinite(r.decimalLatitude) &&
            Number.isFinite(r.decimalLongitude)
        )
        .map((r) => ({
          lat: r.decimalLatitude,
          lng: r.decimalLongitude,
          month: r.month || null,
          year: r.year || null,
          country: null,
          basis: "MarineOccurrence",
          source: "OBIS",
        }));
    } catch {
      return [];
    }
  }

  // ── Wikipedia: a friendly blurb + a photo ───────────────────────
  async function wikiSummary(title) {
    if (!online() || !title) return null;
    try {
      const s = await getJSON(
        `${WIKI}/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`,
        { headers: { "Api-User-Agent": "Barracudask/0.1 (fishing atlas)" } }
      );
      if (!s || s.type === "disambiguation" || !s.extract) return null;
      return {
        title: s.title,
        extract: s.extract,
        thumbnail: s.thumbnail ? s.thumbnail.source : null,
        url:
          s.content_urls && s.content_urls.desktop
            ? s.content_urls.desktop.page
            : null,
      };
    } catch {
      return null;
    }
  }

  // ── Build an ESTIMATED seasonal route from monthly occurrence
  //    centroids. This is a tendency, not a tracked path — the UI
  //    always labels it "estimated". ──────────────────────────────
  function estimateRoute(points) {
    if (!points || points.length < 8) return null;
    const byMonth = new Map();
    for (const p of points) {
      if (!p.month) continue;
      if (!byMonth.has(p.month)) byMonth.set(p.month, []);
      byMonth.get(p.month).push(p);
    }
    if (byMonth.size < 3) return null; // not enough seasonal spread

    const MONTHS = [
      "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    const route = [];
    for (let m = 1; m <= 12; m++) {
      const pts = byMonth.get(m);
      if (!pts || pts.length < 2) continue;
      // Mean position (simple centroid; fine for illustrative routes).
      const lat = pts.reduce((a, b) => a + b.lat, 0) / pts.length;
      const lng = pts.reduce((a, b) => a + b.lng, 0) / pts.length;
      route.push({ name: MONTHS[m], lat, lng, month: null });
    }
    if (route.length < 3) return null;
    return {
      migratory: true,
      confidence: "estimated",
      pattern: "Estimated seasonal movement (from occurrence data)",
      note: "Drawn from the average position of records in each month — a general tendency, not a tracked route.",
      route,
    };
  }

  // ── One call to assemble a live species profile ─────────────────
  async function profile(name) {
    if (!online() || !name) return null;
    // Resolve the taxon once, then fetch occurrences + facts together.
    const match = await matchSpecies(name);
    const [occ, wiki] = await Promise.all([
      occurrences(name, { limit: 300, match: match || null }),
      wikiSummary(name), // the caller's title (redirects resolve sci↔common)
    ]);
    let pts = occ;
    if ((!pts || pts.length === 0)) {
      pts = await obisOccurrences(name, { limit: 300 });
    }
    const est = estimateRoute(pts);
    return {
      query: name,
      scientific: match ? match.canonicalName : name,
      common: match && match.vernacular ? match.vernacular : name,
      wiki,
      occurrences: pts,
      estimatedMigration: est,
      source: pts.length ? pts[0].source : "GBIF",
    };
  }

  // ── GBIF species search restricted to fishes (for "All species") ──
  // GBIF leaves `class` empty for ray-finned fishes, so we can't filter
  // by a fish class key. Instead: keep phylum Chordata and drop the
  // tetrapod classes (mammals, birds, reptiles, amphibians). Whatever
  // Chordata is left is fish (ray-finned with no class, plus sharks,
  // lampreys, hagfish, coelacanths).
  const NON_FISH_CLASS = /mammalia|aves|amphibia|reptilia|squamata|testudines|crocodyl|lepidosaur|archelosaur/i;

  // Full-text species search (matches on scientific names), fish only.
  async function scientificSearch(q, { limit = 30 } = {}) {
    if (!online() || !q || q.trim().length < 2) return [];
    try {
      const data = await getJSON(
        `${GBIF}/species/search?q=${encodeURIComponent(q)}&rank=SPECIES&status=ACCEPTED&limit=80`
      );
      const seen = new Set();
      const out = [];
      for (const r of data.results || []) {
        const sci = r.canonicalName || r.scientificName;
        if (!sci || seen.has(sci)) continue;
        if (r.phylum !== "Chordata") continue;
        if (r.class && NON_FISH_CLASS.test(r.class)) continue;
        seen.add(sci);
        const vn = (r.vernacularNames || []).find(
          (v) => (v.language || "").toLowerCase() === "eng"
        );
        out.push({
          scientific: sci,
          common: vn ? vn.vernacularName : null,
          key: r.nubKey || r.key,
          family: r.family || null,
        });
        if (out.length >= limit) break;
      }
      return out;
    } catch {
      return [];
    }
  }

  // Common-name (vernacular) search → fish hits only. GBIF's default
  // full-text search matches scientific epithets, so a common name like
  // "koi" never surfaces the actual fish; this asks GBIF to match on
  // vernacular names instead, then keeps only fishes whose English common
  // name really contains the query.
  async function vernacularFish(q, { limit = 10 } = {}) {
    if (!online() || !q || q.trim().length < 2) return [];
    const needle = q.trim().toLowerCase();
    try {
      const data = await getJSON(
        `${GBIF}/species/search?q=${encodeURIComponent(q)}&qField=VERNACULAR&rank=SPECIES&status=ACCEPTED&limit=40`
      );
      const seen = new Set();
      const out = [];
      for (const r of data.results || []) {
        const sci = r.canonicalName || r.scientificName;
        if (!sci || seen.has(sci)) continue;
        if (r.phylum !== "Chordata") continue;
        if (r.class && NON_FISH_CLASS.test(r.class)) continue;
        const vn = (r.vernacularNames || []).find(
          (v) =>
            (v.language || "").toLowerCase() === "eng" &&
            (v.vernacularName || "").toLowerCase().includes(needle)
        );
        if (!vn) continue; // the query must really be this taxon's common name
        seen.add(sci);
        out.push({ scientific: sci, common: vn.vernacularName, key: r.nubKey || r.key, family: r.family || null });
        if (out.length >= limit) break;
      }
      return out;
    } catch {
      return [];
    }
  }

  // The list search the "All species · live" scope uses: common-name hits
  // first (so "koi" → Cyprinus rubrofuscus), then scientific-name hits,
  // deduped. Keeps the list consistent with the details lookup.
  async function searchSpecies(q, { limit = 30 } = {}) {
    if (!online() || !q || q.trim().length < 2) return [];
    const [vern, sci] = await Promise.all([
      vernacularFish(q, { limit: 8 }),
      scientificSearch(q, { limit }),
    ]);
    const seen = new Set();
    const out = [];
    for (const r of [...vern, ...sci]) {
      if (!r.scientific || seen.has(r.scientific)) continue;
      seen.add(r.scientific);
      out.push(r);
      if (out.length >= limit) break;
    }
    return out;
  }

  return {
    online,
    matchSpecies,
    occurrences,
    obisOccurrences,
    wikiSummary,
    estimateRoute,
    profile,
    searchSpecies,
  };
})();

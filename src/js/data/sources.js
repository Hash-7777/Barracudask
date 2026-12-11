// ==============================================================
// data/sources.js — Live fish, ocean and place data (online)
//
// Free, keyless science APIs that permit a request from the app's page,
// fetched straight from JS:
//   • GBIF            — global occurrence records (where a species is seen)
//   • OBIS            — marine records, and which fish are recorded in an area
//   • Wikipedia REST  — a plain-language species summary + photo
//   • Open-Meteo      — sea state, sea temperature, wind, sunrise and sunset,
//                       and place-name search
//
// These extend the curated offline atlas to any species and any place on
// demand. In offline mode every call returns empty so nothing hits the
// network. Every host here is listed in the CSP in tauri.conf.json.
// ==============================================================

window.HR = window.HR || {};

HR.sources = (function () {
  "use strict";

  const GBIF = "https://api.gbif.org/v1";
  const OBIS = "https://api.obis.org/v3";
  const WIKI = "https://en.wikipedia.org/api/rest_v1";
  const MARINE = "https://marine-api.open-meteo.com/v1/marine";
  const WEATHER = "https://api.open-meteo.com/v1/forecast";
  const GEOCODE = "https://geocoding-api.open-meteo.com/v1/search";

  // WoRMS ids OBIS files fish under: ray-finned fishes, and sharks + rays.
  const OBIS_FISH_TAXA = [10194, 10193];

  function online() {
    // app.js sets HR.state.connectivity to "online" | "offline" | "auto"
    const mode = HR.state && HR.state.connectivity;
    if (mode === "offline") return false;
    if (mode === "online") return true;
    return typeof navigator === "undefined" ? true : navigator.onLine;
  }

  // GBIF and OBIS answer "too many requests" (429) when a client sends a
  // burst, so requests to one host go out at most two at a time, and a 429
  // or a dropped connection is retried after a pause (the server's
  // Retry-After when it gives one, capped at a few seconds).
  const MAX_PER_HOST = 2;
  const active = new Map(), queued = new Map();
  async function slot(host) {
    if ((active.get(host) || 0) >= MAX_PER_HOST) {
      await new Promise((resolve) => {
        if (!queued.has(host)) queued.set(host, []);
        queued.get(host).push(resolve);
      });
    }
    active.set(host, (active.get(host) || 0) + 1);
    return () => {
      active.set(host, active.get(host) - 1);
      const next = (queued.get(host) || []).shift();
      if (next) next();
    };
  }
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));

  // Answers are kept for 15 minutes: going back to a fish, or a question
  // about one just shown, costs no new requests.
  const CACHE_MS = 15 * 60 * 1000;
  const cache = new Map();
  function getJSON(url, opts = {}) {
    const hit = cache.get(url);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.promise;
    const promise = fetchJSON(url, opts);
    cache.set(url, { at: Date.now(), promise });
    promise.catch(() => cache.delete(url));
    if (cache.size > 400) cache.delete(cache.keys().next().value);
    return promise;
  }

  async function fetchJSON(url, { timeout = 15000, headers = {}, tries = 3 } = {}) {
    const host = new URL(url).host;
    for (let attempt = 1; ; attempt++) {
      const release = await slot(host);
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeout);
      let res;
      try {
        res = await fetch(url, {
          signal: ctrl.signal,
          headers: { Accept: "application/json", ...headers },
          referrerPolicy: "no-referrer",
        });
        if (res.ok) return await res.json();
      } catch (e) {
        if (attempt >= tries) throw e;
        res = null;
      } finally {
        clearTimeout(t);
        release();
      }
      const retryable = !res || res.status === 429 || res.status >= 500;
      if (!retryable || attempt >= tries) throw new Error(`HTTP ${res ? res.status : "error"}`);
      const after = res && Number(res.headers.get("retry-after"));
      await pause(Math.min(4000, Number.isFinite(after) && after > 0 ? after * 1000 : 700 * attempt * attempt));
    }
  }

  const round = (n, d = 2) => (Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : null);
  const validLatLng = (lat, lng) =>
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  // ── Fish only ────────────────────────────────────────────────────
  // GBIF leaves `class` empty for ray-finned fishes, so the filter keeps
  // phylum Chordata and drops the tetrapod (and tunicate) classes. What is
  // left is fish: ray-finned with no class, plus sharks, rays, lampreys.
  // Some checklists file a whale with no class but a tetrapod order, or
  // under a plain-English class ("Mammals"), so orders are checked too.
  const NON_FISH_CLASS = /mammal|aves|bird|amphibia|reptil|squamata|testudines|crocodyl|lepidosaur|archelosaur|ascidiacea|thaliacea|appendicularia|leptocardii/i;
  const NON_FISH_ORDER = /^(cetacea|artiodactyla|carnivora|sirenia|primates|rodentia|chiroptera|lagomorpha|perissodactyla|proboscidea|diprotodontia|eulipotyphla|testudines|squamata|crocodylia|crocodilia|anura|caudata|urodela|gymnophiona|[a-z]+formes)$/i;
  const FISH_ORDER = /^(perciformes|scombriformes|carangiformes|cypriniformes|siluriformes|salmoniformes|esociformes|anguilliformes|gadiformes|clupeiformes|pleuronectiformes|tetraodontiformes|scorpaeniformes|beloniformes|cyprinodontiformes|characiformes|osteoglossiformes|lophiiformes|syngnathiformes|atheriniformes|mugiliformes|acanthuriformes|lutjaniformes|eupercaria|spariformes|centrarchiformes|labriformes|blenniiformes|gobiiformes|cichliformes|synbranchiformes|anabantiformes|elopiformes|albuliformes|gonorynchiformes|gymnotiformes|osmeriformes|argentiniformes|stomiiformes|aulopiformes|myctophiformes|lampriformes|polymixiiformes|zeiformes|beryciformes|holocentriformes|trachichthyiformes|ophidiiformes|batrachoidiformes|gobiesociformes|mulliformes|pempheriformes|uranoscopiformes|istiophoriformes|scombrolabraciformes|acipenseriformes|lepisosteiformes|amiiformes|polypteriformes|ceratodontiformes|coelacanthiformes|carcharhiniformes|lamniformes|orectolobiformes|squaliformes|heterodontiformes|hexanchiformes|pristiophoriformes|squatiniformes|echinorhiniformes|myliobatiformes|rajiformes|rhinopristiformes|torpediniformes|chimaeriformes|petromyzontiformes|myxiniformes|ateleopodiformes|stephanoberyciformes|kurtiformes|incertae sedis)$/i;
  function isFishRecord(r) {
    if (r.phylum && r.phylum !== "Chordata") return false;
    // With no phylum the record must name a fish order outright.
    if (!r.phylum) return !!(r.order && FISH_ORDER.test(r.order));
    if (r.class && NON_FISH_CLASS.test(r.class)) return false;
    // "-formes" orders belong to birds and fishes alike: a fish order is
    // named outright, every other "-formes" order is a bird.
    if (r.order && NON_FISH_ORDER.test(r.order) && !FISH_ORDER.test(r.order)) return false;
    return true;
  }

  // ── GBIF: resolve a name → taxon key + canonical/vernacular name ──
  // A common-name hit that is a fish wins first: GBIF's fuzzy scientific
  // match sends a word like "koi" to a look-alike epithet of a parasite,
  // while a vernacular search resolves it to the fish. Then the fuzzy
  // scientific match, then a full-text species search.
  async function matchSpecies(name) {
    if (!online() || !name) return null;

    // A fish in the curated atlas is matched by its exact scientific name,
    // and keeps its atlas name.
    const curated = HR.findFish && HR.findFish(name);
    if (curated && curated.scientific.toLowerCase() !== String(name).trim().toLowerCase()) {
      const m = await matchSpecies(curated.scientific);
      return m ? { ...m, vernacular: curated.common } : m;
    }
    if (curated) {
      const m = await gbifMatch(name);
      if (m) return { ...m, vernacular: curated.common };
    }

    const vhit = await bestVernacular(name);
    if (vhit)
      return { gbifKey: vhit.key, canonicalName: vhit.scientific, rank: "SPECIES", vernacular: vhit.common, family: vhit.family };
    return gbifMatch(name);
  }

  // GBIF's fuzzy scientific match, then a full-text species search.
  async function gbifMatch(name) {
    let usageKey = null, canonicalName = null, rank = null, family = null;
    try {
      const m = await getJSON(`${GBIF}/species/match?name=${encodeURIComponent(name)}`);
      if (m && m.usageKey && m.matchType && m.matchType !== "NONE" && (!m.phylum || isFishRecord(m))) {
        usageKey = m.speciesKey || m.usageKey;
        canonicalName = m.species || m.canonicalName || m.scientificName;
        rank = m.rank;
        family = m.family || null;
      }
    } catch {}

    if (!usageKey) {
      try {
        const s = await getJSON(
          `${GBIF}/species/search?q=${encodeURIComponent(name)}&rank=SPECIES&status=ACCEPTED&limit=10`
        );
        const hit = (s.results || []).find((r) => (r.nubKey || r.key) && r.canonicalName && isFishRecord(r));
        if (hit) {
          usageKey = hit.nubKey || hit.key; // the occurrence API needs the backbone key
          canonicalName = hit.canonicalName;
          rank = hit.rank;
          family = hit.family || null;
        }
      } catch {}
    }
    if (!usageKey) return null;

    // The English name most sources agree on: the first one listed can be
    // a regional nickname ("Barra" for the great barracuda).
    let vernacular = null;
    try {
      const v = await getJSON(`${GBIF}/species/${usageKey}/vernacularNames?limit=100`);
      const tally = new Map();
      for (const r of v.results || []) {
        if ((r.language || "").toLowerCase() !== "eng" || !r.vernacularName) continue;
        const k = r.vernacularName.trim().toLowerCase();
        tally.set(k, { name: r.vernacularName.trim(), n: ((tally.get(k) || {}).n || 0) + 1 });
      }
      const best = [...tally.values()].sort((a, b) => b.n - a.n || b.name.length - a.name.length)[0];
      vernacular = best ? best.name : null;
    } catch {}

    return { gbifKey: usageKey, canonicalName: canonicalName || name, rank, vernacular, family };
  }

  function mapOcc(results, source = "GBIF") {
    return (results || [])
      .filter((r) => validLatLng(r.decimalLatitude, r.decimalLongitude))
      // (0, 0) is a placeholder some datasets write for "unknown", not a
      // real record in the Gulf of Guinea.
      .filter((r) => !(r.decimalLatitude === 0 && r.decimalLongitude === 0))
      .map((r) => ({
        id: r.key || r.id || null,
        lat: r.decimalLatitude,
        lng: r.decimalLongitude,
        month: r.month || (r.eventDate ? Number(String(r.eventDate).slice(5, 7)) || null : null),
        year: r.year || null,
        country: r.country || null,
        basis: r.basisOfRecord || null,
        source,
      }));
  }

  function dedupe(points) {
    const seen = new Set();
    return points.filter((p) => {
      const k = p.id || `${p.lat.toFixed(4)},${p.lng.toFixed(4)},${p.month || ""},${p.year || ""}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // ── GBIF: georeferenced occurrences ─────────────────────────────
  // The first page of a search is often one dataset from one coast, so the
  // sample is four pages, one per season, from different depths.
  // The per-month and per-country counts come from GBIF's own facets, so
  // they describe every record, not just the sample. Five requests in all:
  // GBIF refuses bursts. Coordinates are kept exactly as recorded.
  async function occurrences(name, { match, pageSize = 100 } = {}) {
    const empty = { points: [], total: 0, countries: [], months: new Array(12).fill(0) };
    if (!online() || !name) return empty;
    if (match === undefined) match = await matchSpecies(name);
    const key = match && match.gbifKey;
    const base = "&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT";
    const by = key ? `taxonKey=${key}` : `scientificName=${encodeURIComponent((match && match.canonicalName) || name)}`;

    const summary = await getJSON(
      `${GBIF}/occurrence/search?${by}${base}&limit=0&facet=country&facet=month&country.facetLimit=8&month.facetLimit=12`
    ).catch(() => null);
    const total = (summary && summary.count) || 0;
    const facet = (field) => (((summary && summary.facets) || []).find((f) => f.field === field) || {}).counts || [];
    const months = new Array(12).fill(0);
    for (const c of facet("MONTH")) { const m = Number(c.name); if (m >= 1 && m <= 12) months[m - 1] = c.count; }

    // One page per season, each starting at a different depth so the pages
    // come from different datasets. GBIF slows sharply past an offset of
    // about 10,000, so no page starts deeper than 9,000.
    const SEASONS = [[1, 3], [4, 6], [7, 9], [10, 12]];
    const DEPTH = [0.1, 0.55, 0.3, 0.8];
    const lists = await Promise.all(SEASONS.map(([a, b], i) => {
      const inSeason = months.slice(a - 1, b).reduce((x, y) => x + y, 0);
      if (summary && !inSeason) return [];
      const room = Math.max(0, Math.min(inSeason, 9000) - pageSize);
      const offset = Math.round(room * DEPTH[i]);
      return getJSON(`${GBIF}/occurrence/search?${by}${base}&month=${a},${b}&limit=${pageSize}&offset=${offset}`)
        .then((d) => mapOcc(d.results)).catch(() => []);
    }));
    // Records with no month are missed above; a sparse species gets a top-up.
    if (lists.flat().length < 60) {
      lists.push(await getJSON(`${GBIF}/occurrence/search?${by}${base}&limit=${pageSize * 2}`)
        .then((d) => mapOcc(d.results)).catch(() => []));
    }
    return {
      points: dedupe(lists.flat()),
      total,
      months,
      countries: facet("COUNTRY").map((c) => ({ code: c.name, records: c.count })),
    };
  }

  // Records for one month, fetched when the month filter has too few.
  async function monthRecords(gbifKey, month, { limit = 150 } = {}) {
    if (!online() || !gbifKey || !(month >= 1 && month <= 12)) return [];
    try {
      const d = await getJSON(`${GBIF}/occurrence/search?taxonKey=${encodeURIComponent(gbifKey)}&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&month=${month}&limit=${limit}`);
      return mapOcc(d.results);
    } catch {
      return [];
    }
  }

  // ── OBIS: marine occurrences (fallback for ocean species) ─────────
  async function obisOccurrences(scientific, { limit = 400 } = {}) {
    if (!online() || !scientific) return [];
    try {
      const data = await getJSON(
        `${OBIS}/occurrence?scientificname=${encodeURIComponent(scientific)}&size=${limit}`
      );
      return dedupe(mapOcc(data.results, "OBIS"));
    } catch {
      return [];
    }
  }

  // ── Wikipedia: a friendly summary + a photo ───────────────────────
  async function wikiPage(title) {
    const s = await getJSON(
      `${WIKI}/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      { headers: { "Api-User-Agent": "Barracudask (fishing atlas)" } }
    );
    if (!s || s.type === "disambiguation" || !s.extract) return null;
    return {
      title: s.title,
      extract: s.extract,
      thumbnail: s.thumbnail ? s.thumbnail.source : null,
      url: s.content_urls && s.content_urls.desktop ? s.content_urls.desktop.page : null,
    };
  }
  // Tries each title in turn: a common name can land on a page about
  // something else, the scientific name redirects to the species page.
  // A page counts only when it is about the species: it names the genus,
  // or reads as a fish. A common name can be an island, a town or a film.
  async function wikiSummary(scientific, ...titles) {
    if (!online()) return null;
    const genus = String(scientific || "").split(" ")[0].toLowerCase();
    const FISHY = /\b(fish|fishes|species|genus|family|ray-finned|shark|ray|eel|trout|salmon|tuna|bass)\b/i;
    const about = (p) => {
      const text = `${p.title} ${p.extract}`.toLowerCase();
      return (genus && text.includes(genus)) || FISHY.test(p.extract);
    };
    for (const t of [scientific, ...titles].filter(Boolean)) {
      try {
        const page = await wikiPage(t);
        if (page && about(page)) return page;
      } catch {}
    }
    return null;
  }

  // ── One call to assemble a live species profile ─────────────────
  async function profile(name) {
    if (!online() || !name) return null;
    const match = await matchSpecies(name);
    const scientific = match ? match.canonicalName : name;
    const [occ, wiki] = await Promise.all([
      occurrences(name, { match: match || null }),
      wikiSummary(scientific, match && match.vernacular, name),
    ]);
    let pts = occ.points, source = "GBIF", total = occ.total;
    if (!pts.length) {
      pts = await obisOccurrences(scientific);
      source = "OBIS";
      total = pts.length;
    }
    return {
      query: name,
      scientific,
      common: match && match.vernacular ? match.vernacular : null,
      family: match ? match.family : null,
      gbifKey: match ? match.gbifKey : null,
      wiki,
      occurrences: pts,
      totalRecords: total,
      monthTotals: source === "GBIF" ? occ.months : null,
      countries: occ.countries,
      source,
    };
  }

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
        if (!sci || seen.has(sci) || !isFishRecord(r)) continue;
        seen.add(sci);
        const vn = (r.vernacularNames || []).find((v) => (v.language || "").toLowerCase() === "eng");
        out.push({ scientific: sci, common: vn ? vn.vernacularName : null, key: r.nubKey || r.key, family: r.family || null });
        if (out.length >= limit) break;
      }
      return out;
    } catch {
      return [];
    }
  }

  // Common-name search → fish only, and only where the English common name
  // really contains the query.
  async function vernacularFish(q, { limit = 10, deep = false } = {}) {
    if (!online() || !q || q.trim().length < 2) return [];
    const needle = q.trim().toLowerCase();
    try {
      const data = await getJSON(
        `${GBIF}/species/search?q=${encodeURIComponent(q)}&qField=VERNACULAR&rank=SPECIES&status=ACCEPTED&limit=${deep ? 200 : 40}`
      );
      const seen = new Set();
      const out = [];
      for (const r of data.results || []) {
        const sci = r.canonicalName || r.scientificName;
        if (!sci || seen.has(sci) || !isFishRecord(r)) continue;
        const vn = (r.vernacularNames || []).find(
          (v) => (v.language || "").toLowerCase() === "eng" &&
            (v.vernacularName || "").toLowerCase().includes(needle)
        );
        if (!vn) continue;
        seen.add(sci);
        out.push({ scientific: sci, common: vn.vernacularName, key: r.nubKey || r.key, family: r.family || null });
        if (out.length >= limit) break;
      }
      return out;
    } catch {
      return [];
    }
  }

  // The common-name candidate a person most likely means. "Great white
  // shark" is the English name of an old synonym as well as of the real
  // species, and "pike" is part of a dozen names, so candidates are ranked
  // by how exactly the name matches and then by how many records each has
  // — the fish people actually catch and log outnumbers its namesakes.
  async function bestVernacular(q) {
    const needle = String(q).trim().toLowerCase();
    const list = await vernacularFish(q, { limit: 12, deep: true });
    if (!list.length) return null;
    const word = new RegExp(`(^|[\\s-])${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[\\s-])`, "i");
    const score = (c) => {
      const n = (c.common || "").toLowerCase();
      if (n === needle) return 3;
      if (n === `common ${needle}` || n === `northern ${needle}` || n === `european ${needle}`) return 2.5;
      if (word.test(n)) return 2;
      return 1;
    };
    // Whole-word matches compete on records, an exact name counting triple;
    // a name that only contains the query is the last resort.
    const strong = list.filter((c) => score(c) >= 2);
    const tier = (strong.length ? strong : list).slice(0, 4);
    if (tier.length === 1) return tier[0];
    const counts = await Promise.all(tier.map((c) =>
      getJSON(`${GBIF}/occurrence/search?taxonKey=${c.key}&limit=0`).then((d) => d.count || 0).catch(() => 0)));
    const weight = (i) => counts[i] * (score(tier[i]) === 3 ? 3 : 1);
    let pick = 0;
    tier.forEach((_, i) => { if (weight(i) > weight(pick)) pick = i; });
    return tier[pick];
  }

  // Common-name hits first (so "koi" → Cyprinus rubrofuscus), then
  // scientific-name hits, deduped.
  async function searchSpecies(q, { limit = 30 } = {}) {
    if (!online() || !q || q.trim().length < 2) return [];
    const [best, vern, sci] = await Promise.all([
      bestVernacular(q),
      vernacularFish(q, { limit: 8 }),
      scientificSearch(q, { limit }),
    ]);
    const seen = new Set();
    const out = [];
    // The fish most people mean first, then other common-name hits, then
    // scientific-name hits.
    for (const r of [best, ...vern, ...sci].filter(Boolean)) {
      if (!r.scientific || seen.has(r.scientific)) continue;
      seen.add(r.scientific);
      out.push(r);
      if (out.length >= limit) break;
    }
    return out;
  }

  // ── Places: name → coordinates (Open-Meteo geocoding) ────────────
  async function geocode(name, { count = 5 } = {}) {
    if (!online() || !name || !String(name).trim()) return [];
    try {
      const d = await getJSON(`${GEOCODE}?name=${encodeURIComponent(String(name).trim())}&count=${count}&language=en&format=json`);
      return (d.results || []).map((r) => ({
        name: r.name,
        region: r.admin1 || null,
        country: r.country || null,
        lat: round(r.latitude, 4),
        lng: round(r.longitude, 4),
      }));
    } catch {
      return [];
    }
  }

  // ── Fish recorded in an area (OBIS checklist) ────────────────────
  // A square of the given radius around the point, searched for ray-finned
  // fishes and for sharks and rays. OBIS is marine and coastal, so an
  // inland lake returns little or nothing, and the caller says so.
  function boxAround(lat, lng, km) {
    const dLat = km / 111.32;
    const dLng = km / (111.32 * Math.max(0.05, Math.cos((lat * Math.PI) / 180)));
    const s = Math.max(-89.9, lat - dLat), n = Math.min(89.9, lat + dLat);
    const w = Math.max(-180, lng - dLng), e = Math.min(180, lng + dLng);
    const f = (x) => x.toFixed(4);
    return `POLYGON((${f(w)} ${f(s)},${f(e)} ${f(s)},${f(e)} ${f(n)},${f(w)} ${f(n)},${f(w)} ${f(s)}))`;
  }
  async function fishNear(lat, lng, { radiusKm = 50, limit = 15 } = {}) {
    if (!online() || !validLatLng(lat, lng)) return null;
    const km = Math.max(5, Math.min(300, Number(radiusKm) || 50));
    const geometry = encodeURIComponent(boxAround(lat, lng, km));
    const lists = await Promise.all(OBIS_FISH_TAXA.map((taxon) =>
      getJSON(`${OBIS}/checklist?taxonid=${taxon}&geometry=${geometry}&taxonrank=Species&size=${limit}`)
        .catch(() => null)));
    const species = [];
    let total = 0;
    for (const l of lists) {
      if (!l) continue;
      total += l.total || 0;
      for (const r of l.results || []) {
        species.push({ scientific: r.scientificName, records: r.records || 0, family: r.family || null });
      }
    }
    species.sort((a, b) => b.records - a.records);
    return { lat, lng, radiusKm: km, speciesTotal: total, species: species.slice(0, limit), source: "OBIS" };
  }

  // ── Conditions at a spot (Open-Meteo marine + weather) ───────────
  const COMPASS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const compass = (deg) => (Number.isFinite(deg) ? COMPASS[Math.round(deg / 22.5) % 16] : null);

  // Moon phase from the date alone (mean synodic month), which is all a
  // fishing calendar asks of it.
  function moonPhase(date = new Date()) {
    const synodic = 29.530588853;
    const ref = Date.UTC(2000, 0, 6, 18, 14); // a known new moon
    const age = ((((date.getTime() - ref) / 86400000) % synodic) + synodic) % synodic;
    const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous",
      "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
    const idx = Math.floor((age / synodic) * 8 + 0.5) % 8;
    const illumination = Math.round(((1 - Math.cos((2 * Math.PI * age) / synodic)) / 2) * 100);
    return { phase: names[idx], ageDays: round(age, 1), illuminationPct: illumination };
  }

  async function conditions(lat, lng) {
    if (!online() || !validLatLng(lat, lng)) return null;
    const q = `latitude=${lat}&longitude=${lng}&timezone=auto`;
    const [marine, weather] = await Promise.all([
      getJSON(`${MARINE}?${q}&current=wave_height,wave_direction,wave_period,swell_wave_height,sea_surface_temperature,ocean_current_velocity,ocean_current_direction`).catch(() => null),
      getJSON(`${WEATHER}?${q}&current=temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,cloud_cover,precipitation&daily=sunrise,sunset&forecast_days=1&wind_speed_unit=kn`).catch(() => null),
    ]);
    const m = (marine && marine.current) || {};
    const w = (weather && weather.current) || {};
    const d = (weather && weather.daily) || {};
    const sea = Number.isFinite(m.wave_height) || Number.isFinite(m.sea_surface_temperature);
    return {
      lat, lng,
      localTime: w.time || m.time || null,
      sea: sea ? {
        waveHeightM: m.wave_height ?? null,
        wavePeriodS: m.wave_period ?? null,
        waveFrom: compass(m.wave_direction),
        swellHeightM: m.swell_wave_height ?? null,
        seaTempC: m.sea_surface_temperature ?? null,
        currentKmh: m.ocean_current_velocity ?? null,
        currentToward: compass(m.ocean_current_direction),
      } : null,
      seaNote: sea ? null : "No sea data here: the point is on land or on inland water.",
      weather: weather ? {
        airTempC: w.temperature_2m ?? null,
        windKn: w.wind_speed_10m ?? null,
        gustKn: w.wind_gusts_10m ?? null,
        windFrom: compass(w.wind_direction_10m),
        pressureHpa: w.pressure_msl ?? null,
        cloudPct: w.cloud_cover ?? null,
        rainMm: w.precipitation ?? null,
      } : null,
      sunrise: (d.sunrise || [])[0] || null,
      sunset: (d.sunset || [])[0] || null,
      moon: moonPhase(),
      source: "Open-Meteo",
    };
  }

  return {
    online,
    matchSpecies,
    occurrences,
    monthRecords,
    obisOccurrences,
    wikiSummary,
    profile,
    searchSpecies,
    geocode,
    fishNear,
    conditions,
    moonPhase,
  };
})();

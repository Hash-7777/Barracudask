// ==============================================================
// agent/tools.js — What the fish specialist can do
//
// Each tool has a definition the model reads (name, description, JSON
// schema) and a runner that does the work in the app: it draws on the
// globe and returns what it found, as compact JSON, so the model answers
// from data instead of memory. A model never supplies a coordinate it was
// not given: places come from find_place, fish from the atlas or live
// records, conditions from the forecast.
//
// Runners never throw. A failure comes back as { error } so the model can
// say what went wrong and try something else.
// ==============================================================

window.HR = window.HR || {};

HR.agentTools = (function () {
  "use strict";

  const num = (v) => (v === null || v === undefined || v === "" ? NaN : Number(v));
  const okLatLng = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const DEFS = [
    {
      name: "show_fish",
      description: "Show a species from the curated atlas on the globe: flies there and draws its documented migration route or its catch hotspots. Returns the atlas facts (size, depth, temperature, status, baits, methods, season, hotspots with coordinates, migration). Use for any fish in the atlas list.",
      parameters: {
        type: "object",
        properties: { id: { type: "string", description: "Atlas id, e.g. atlantic-bluefin-tuna" } },
        required: ["id"],
      },
    },
    {
      name: "lookup_species",
      description: "Fetch live records for ANY fish by common or scientific name (GBIF, OBIS, Wikipedia) and show them on the globe. Returns the resolved scientific name, total records, the countries with most records, how many records fall in each month, and an encyclopedia summary.",
      parameters: {
        type: "object",
        properties: { name: { type: "string", description: "Common or scientific name" } },
        required: ["name"],
      },
    },
    {
      name: "search_species",
      description: "Search the world's fish by a name or part of one. Returns up to 10 candidates with scientific name, common name and family, without drawing anything. Use when a name is ambiguous.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    },
    {
      name: "find_place",
      description: "Find a place by name (town, island, bay, lake, region) and return its coordinates. Use it before naming coordinates for any place.",
      parameters: {
        type: "object",
        properties: { name: { type: "string", description: "Place name, add the country if known" } },
        required: ["name"],
      },
    },
    {
      name: "fish_near",
      description: "List the fish species recorded around a place (marine and coastal records from OBIS), most-recorded first, and outline the searched area on the globe. Give a place name, or lat and lng from an earlier result.",
      parameters: {
        type: "object",
        properties: {
          place: { type: "string" },
          lat: { type: "number" },
          lng: { type: "number" },
          radius_km: { type: "number", description: "5 to 300, default 50" },
        },
      },
    },
    {
      name: "fishing_conditions",
      description: "Current conditions at a spot: wave height and period, swell, sea temperature, current, wind and gusts in knots, air temperature, pressure, cloud, rain, sunrise, sunset and moon phase (Open-Meteo). Give a place name, or lat and lng.",
      parameters: {
        type: "object",
        properties: { place: { type: "string" }, lat: { type: "number" }, lng: { type: "number" } },
      },
    },
    {
      name: "mark_spots",
      description: "Drop labelled pins on the globe for places whose coordinates came from find_place or another tool result. Up to 12.",
      parameters: {
        type: "object",
        properties: {
          spots: {
            type: "array",
            items: {
              type: "object",
              properties: { name: { type: "string" }, lat: { type: "number" }, lng: { type: "number" } },
              required: ["name", "lat", "lng"],
            },
          },
        },
        required: ["spots"],
      },
    },
    {
      name: "show_month",
      description: "After lookup_species, show only the records from one month (1-12), or 0 for all months.",
      parameters: {
        type: "object",
        properties: { month: { type: "number" } },
        required: ["month"],
      },
    },
    {
      name: "fly_to",
      description: "Move the camera to coordinates from a tool result. altitude 0.45 (close) to 3 (whole hemisphere).",
      parameters: {
        type: "object",
        properties: { lat: { type: "number" }, lng: { type: "number" }, altitude: { type: "number" } },
        required: ["lat", "lng"],
      },
    },
    {
      name: "reset_globe",
      description: "Clear routes and pins and return to the slowly turning earth.",
      parameters: { type: "object", properties: {} },
    },
  ];

  // ── Helpers ────────────────────────────────────────────────────
  async function resolvePlace(args) {
    const lat = num(args.lat), lng = num(args.lng);
    if (okLatLng(lat, lng)) return { name: args.place || `${lat.toFixed(2)}, ${lng.toFixed(2)}`, lat, lng };
    if (!args.place) return { error: "Give a place name, or lat and lng." };
    const hits = await HR.sources.geocode(args.place, { count: 1 });
    if (!hits.length) return { error: `No place called "${args.place}" was found. Try a nearby town with its country.` };
    const h = hits[0];
    return { name: [h.name, h.country].filter(Boolean).join(", "), lat: h.lat, lng: h.lng };
  }
  const needOnline = () => (HR.sources.online() ? null : { error: "The app is offline, so live data cannot be fetched. Only the curated atlas (show_fish) works." });

  function atlasFacts(f) {
    return {
      id: f.id, common: f.common, scientific: f.scientific, family: f.family,
      water: f.water, iucn: f.iucn, maxLengthCm: f.maxLengthCm, maxWeightKg: f.maxWeightKg,
      depthM: f.depthM, tempC: f.tempC, diet: f.diet,
      angling: f.angling,
      hotspots: f.hotspots.map((h) => ({ name: h.name, lat: h.lat, lng: h.lng })),
      migration: {
        migratory: f.migration.migratory, confidence: f.migration.confidence,
        pattern: f.migration.pattern, note: f.migration.note,
        route: f.migration.route.map((r) => r.month ? `${r.name} (${r.month})` : r.name),
      },
      shownOnGlobe: f.migration.migratory ? "migration route and hotspots" : "catch hotspots",
    };
  }

  // ── Runners ────────────────────────────────────────────────────
  const RUN = {
    async show_fish({ id }) {
      const f = HR.app.selectFish(String(id || ""), { quiet: true });
      if (!f) return { error: `"${id}" is not in the atlas. Use lookup_species for live records instead.` };
      return atlasFacts(f);
    },

    async lookup_species({ name }) {
      const off = needOnline(); if (off) return off;
      if (!name) return { error: "Give a species name." };
      const p = await HR.app.lookupSpecies(String(name), { quiet: true });
      if (!p) return { error: `No live records found for "${name}".` };
      let counts = p.monthTotals;
      if (!counts || !counts.some((n) => n > 0)) {
        counts = new Array(12).fill(0);
        p.occurrences.forEach((o) => { if (o.month) counts[o.month - 1]++; });
      }
      const cur = HR.findFish(p.scientific);
      return {
        scientific: p.scientific, common: p.common, family: p.family,
        recordsWorldwide: p.totalRecords, recordsShown: p.occurrences.length, source: p.source,
        topCountries: (p.countries || []).slice(0, 6),
        recordsByMonth: Object.fromEntries(MONTHS.map((m, i) => [m, counts[i]])),
        summary: p.wiki ? p.wiki.extract.slice(0, 700) : null,
        inAtlas: cur ? cur.id : null,
        note: "Records show where the fish was seen or caught, weighted toward places with many observers. They are not a tracked migration.",
      };
    },

    async search_species({ query }) {
      const off = needOnline(); if (off) return off;
      const list = await HR.sources.searchSpecies(String(query || ""), { limit: 10 });
      return { results: list.map((r) => ({ scientific: r.scientific, common: r.common, family: r.family, inAtlas: (HR.findFish(r.scientific) || {}).id || null })) };
    },

    async find_place({ name }) {
      const off = needOnline(); if (off) return off;
      const hits = await HR.sources.geocode(String(name || ""), { count: 5 });
      if (!hits.length) return { error: `No place called "${name}" was found.` };
      return { results: hits };
    },

    async fish_near(args) {
      const off = needOnline(); if (off) return off;
      const place = await resolvePlace(args);
      if (place.error) return place;
      const r = await HR.sources.fishNear(place.lat, place.lng, { radiusKm: num(args.radius_km) || 50, limit: 15 });
      if (!r) return { error: "The records service did not answer." };
      HR.app.showArea(place.lat, place.lng, r.radiusKm, place.name);
      return {
        place: place.name, lat: place.lat, lng: place.lng, radiusKm: r.radiusKm,
        speciesRecorded: r.speciesTotal,
        mostRecorded: r.species.map((s) => ({ ...s, inAtlas: (HR.findFish(s.scientific) || {}).id || null })),
        note: r.speciesTotal ? "Counts are survey and observation records, not catch rates." :
          "No marine fish records here. This source covers seas and coasts, not inland lakes and rivers.",
      };
    },

    async fishing_conditions(args) {
      const off = needOnline(); if (off) return off;
      const place = await resolvePlace(args);
      if (place.error) return place;
      const c = await HR.sources.conditions(place.lat, place.lng);
      if (!c) return { error: "The forecast service did not answer." };
      HR.app.markPlaces([{ name: place.name, lat: place.lat, lng: place.lng }]);
      return { place: place.name, ...c };
    },

    async mark_spots({ spots }) {
      const n = HR.app.markPlaces(Array.isArray(spots) ? spots : []);
      return n ? { marked: n } : { error: "No valid coordinates were given." };
    },

    async show_month({ month }) {
      const m = Math.max(0, Math.min(12, Math.round(num(month) || 0)));
      const shown = await HR.app.setLiveMonth(m);
      return { showing: m ? MONTHS[m - 1] : "all months", recordsShown: shown || 0 };
    },

    async fly_to({ lat, lng, altitude }) {
      lat = num(lat); lng = num(lng);
      if (!okLatLng(lat, lng)) return { error: "lat must be -90..90 and lng -180..180." };
      HR.globe.flyTo(lat, lng, num(altitude) || 1.2, 1300);
      return { ok: true };
    },

    async reset_globe() {
      HR.globe.home();
      HR.app.clearDetail();
      return { ok: true };
    },
  };

  // What the chat shows while a tool runs, in plain words.
  function describe(name, args) {
    const a = args || {};
    const where = a.place || (Number.isFinite(num(a.lat)) ? `${num(a.lat).toFixed(2)}, ${num(a.lng).toFixed(2)}` : "");
    switch (name) {
      case "show_fish": { const f = HR.fishById(a.id); return `Showing ${f ? f.common : a.id}`; }
      case "lookup_species": return `Looking up live records for ${a.name}`;
      case "search_species": return `Searching species for “${a.query}”`;
      case "find_place": return `Finding ${a.name}`;
      case "fish_near": return `Listing fish recorded near ${where}`;
      case "fishing_conditions": return `Reading conditions at ${where}`;
      case "mark_spots": return `Marking ${(a.spots || []).length} spot${(a.spots || []).length === 1 ? "" : "s"}`;
      case "show_month": return `Showing ${num(a.month) ? MONTHS[num(a.month) - 1] : "all"} records`;
      case "fly_to": return "Moving the camera";
      case "reset_globe": return "Resetting the globe";
      default: return name;
    }
  }

  // Runs one call. Results are capped so a long list cannot crowd out the
  // conversation.
  async function run(name, args) {
    const fn = RUN[name];
    if (!fn) return { error: `There is no tool called ${name}.` };
    try {
      return await fn(args || {});
    } catch (e) {
      return { error: (e && e.message) || "The tool failed." };
    }
  }
  function serialise(result, cap = 6000) {
    const s = JSON.stringify(result);
    return s.length > cap ? s.slice(0, cap) + "…(cut)" : s;
  }

  return { DEFS, run, describe, serialise, names: DEFS.map((d) => d.name) };
})();

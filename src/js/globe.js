// ==============================================================
// globe.js — The 3D earth (globe.gl / Three.js)
//
// HR.globe API the app drives. "The earth moves and draws the path":
//   flyTo() camera · drawRoute() glowing arcs · showHotspots() pins
//   with sonar rings · showOccurrences() live record dots.
//
// Sharpness: 8K bundled textures + anisotropic filtering + a zoom
// clamp so you can never zoom past the texture resolution (fixes the
// pixelation on close zoom). All imagery is local → renders offline.
// ==============================================================

window.HR = window.HR || {};

HR.globe = (function () {
  "use strict";

  const ASSET = "vendor/assets/";
  const IMG = {
    day: ASSET + "8k_earth_daymap.jpg",
    night: ASSET + "earth-nightmap.jpg", // lit night earth (4K, decodes fast)
    bump: ASSET + "earth-topology.png",
    sky: ASSET + "night-sky.png",
  };

  const COLOR = {
    known: ["#7bffe6", "#35ccff"],
    estimated: ["#ffd257", "#ff9a2e"],
    hotspot: "#ff7a59",
    occurrence: "#8ff3ff",
    place: "#dcefff",
    label: "rgba(230,246,255,0.95)",
  };

  let world = null;
  let el = null;
  let focused = false;
  let imagery = "day";

  function fitSize() {
    if (world && el) world.width(el.clientWidth).height(el.clientHeight);
  }

  // Sharpen the globe texture: max anisotropy + high-quality mips.
  // The map loads async, so retry a few times until it exists.
  function sharpen(tries = 0) {
    if (!world) return;
    try {
      const mat = world.globeMaterial();
      const maxAniso = world.renderer().capabilities.getMaxAnisotropy();
      let done = false;
      ["map", "bumpMap"].forEach((slot) => {
        const tex = mat[slot];
        if (tex) {
          tex.anisotropy = maxAniso;
          tex.needsUpdate = true;
          done = true;
        }
      });
      if (mat.bumpScale !== undefined) mat.bumpScale = 6;
      mat.needsUpdate = true;
      if (!done && tries < 8) setTimeout(() => sharpen(tries + 1), 250);
    } catch {
      if (tries < 8) setTimeout(() => sharpen(tries + 1), 250);
    }
  }

  function init(container) {
    el = container;
    world = Globe()(el)
      .globeImageUrl(IMG[imagery])
      .bumpImageUrl(IMG.bump)
      .backgroundImageUrl(IMG.sky)
      .showAtmosphere(true)
      .atmosphereColor("#4aa8e0")
      .atmosphereAltitude(0.2)
      .pointOfView({ lat: 18, lng: 0, altitude: 2.6 }, 0);

    world
      .arcStartLat((d) => d.startLat).arcStartLng((d) => d.startLng)
      .arcEndLat((d) => d.endLat).arcEndLng((d) => d.endLng)
      .arcColor((d) => d.color)
      .arcStroke((d) => d.stroke || 0.6)
      .arcAltitude((d) => d.altitude)
      .arcDashLength((d) => d.dashLength || 0.5)
      .arcDashGap((d) => d.dashGap || 0.25)
      .arcDashInitialGap((d) => d.i || 0)
      .arcDashAnimateTime((d) => d.speed || 0)
      .arcsTransitionDuration(700);

    world
      .labelLat((d) => d.lat).labelLng((d) => d.lng)
      .labelText((d) => d.name)
      .labelSize((d) => d.size || 0.9)
      .labelDotRadius((d) => d.dot || 0.4)
      .labelColor((d) => d.color || COLOR.label)
      .labelResolution(2)
      .labelsTransitionDuration(700);

    world
      .pointLat((d) => d.lat).pointLng((d) => d.lng)
      .pointColor((d) => d.color || COLOR.occurrence)
      .pointAltitude((d) => d.alt || 0.008)
      .pointRadius((d) => d.r || 0.18)
      .pointsMerge(true)
      .pointsTransitionDuration(500);

    // Sonar rings — layered fishing-sounder pulses (a soft fade-out).
    world
      .ringLat((d) => d.lat).ringLng((d) => d.lng)
      .ringColor((d) => {
        const [r, g, b] = d.col || [255, 122, 89];
        return (t) => `rgba(${r},${g},${b},${(1 - t) * (d.a || 0.85)})`;
      })
      .ringMaxRadius((d) => d.maxR || 4)
      .ringPropagationSpeed(2.1)
      .ringRepeatPeriod((d) => d.period || 1500);

    const c = world.controls();
    c.autoRotate = true;
    c.autoRotateSpeed = 0.32;
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.rotateSpeed = 0.7;
    c.minDistance = 145; // globe radius is 100 → never zoom into pixels
    c.maxDistance = 520;
    c.addEventListener("start", () => (c.autoRotate = false));

    // Warm both imagery textures so switching day/night doesn't stall on
    // a first-time decode.
    [IMG.day, IMG.night].forEach((src) => { const im = new Image(); im.src = src; });

    fitSize();
    sharpen();
    window.addEventListener("resize", fitSize);
    return world;
  }

  function setImagery(mode) {
    imagery = mode === "day" ? "day" : "night";
    if (world) {
      world.globeImageUrl(IMG[imagery]);
      sharpen();
    }
  }

  function flyTo(lat, lng, altitude = 1.6, ms = 1300) {
    if (!world || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
    world.controls().autoRotate = false;
    // Never closer than the zoom clamp allows (minDistance 145 = altitude 0.45).
    world.pointOfView({ lat, lng, altitude: Math.max(0.45, Math.min(3.2, altitude || 1.6)) }, ms);
  }

  // Each segment is one clean, flat line hugging the surface, with a
  // slow-travelling dash for a calm, classy sense of movement — no glow
  // tube around it.
  function routeToArcs(route, confidence) {
    const est = confidence === "estimated";
    const color = est ? COLOR.estimated : COLOR.known;
    const arcs = [];
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i], b = route[i + 1];
      arcs.push({
        startLat: a.lat, startLng: a.lng, endLat: b.lat, endLng: b.lng,
        altitude: 0.01,                              // flat: follows the earth
        color,                                        // bright gradient, no halo
        stroke: est ? 0.5 : 0.65,
        dashLength: est ? 0.4 : 0.85,                 // documented ≈ continuous
        dashGap: est ? 0.5 : 0.14,                    // estimated = clearly dashed
        speed: 7000,                                  // slow, gentle running flow
        i: i * 0.1,
      });
    }
    return arcs;
  }

  // Two layered sonar rings per catch spot, gently out of phase.
  function ringsFor(spots, col) {
    const out = [];
    (spots || []).forEach((h) => {
      out.push({ lat: h.lat, lng: h.lng, maxR: 4.6, period: 1700, col, a: 0.8 });
      out.push({ lat: h.lat, lng: h.lng, maxR: 2.7, period: 1150, col, a: 0.55 });
    });
    return out;
  }

  function centreOf(points) {
    if (!points || !points.length) return { lat: 18, lng: 0 };
    let x = 0, y = 0, z = 0;
    for (const p of points) {
      const la = (p.lat * Math.PI) / 180, lo = (p.lng * Math.PI) / 180;
      x += Math.cos(la) * Math.cos(lo);
      y += Math.cos(la) * Math.sin(lo);
      z += Math.sin(la);
    }
    const n = points.length; x /= n; y /= n; z /= n;
    return {
      lat: (Math.atan2(z, Math.sqrt(x * x + y * y)) * 180) / Math.PI,
      lng: (Math.atan2(y, x) * 180) / Math.PI,
    };
  }

  function spreadAltitude(points) {
    if (!points || points.length < 2) return 1.9;
    let a = 90, b = -90, c = 180, d = -180;
    for (const p of points) {
      a = Math.min(a, p.lat); b = Math.max(b, p.lat);
      c = Math.min(c, p.lng); d = Math.max(d, p.lng);
    }
    const span = Math.max(b - a, (d - c) * 0.6);
    return Math.max(1.15, Math.min(3.0, 0.85 + span / 42));
  }

  function drawRoute(route, confidence, { hotspots = [] } = {}) {
    if (!world) return;
    focused = true;
    world.controls().autoRotate = false;

    world.arcsData(route && route.length > 1 ? routeToArcs(route, confidence) : []);

    const est = confidence === "estimated";
    const wp = (route || []).map((p) => ({
      lat: p.lat, lng: p.lng,
      name: p.month ? `${p.name} · ${p.month}` : p.name,
      size: est ? 0.58 : 0.82, dot: est ? 0.24 : 0.3,
      color: est ? "#ffd9a0" : "#bff6ff",
    }));
    const hs = hotspots.map((h) => ({ lat: h.lat, lng: h.lng, name: h.name, size: 1.0, dot: 0.48, color: COLOR.hotspot }));
    world.labelsData([...hs, ...wp]);
    world.ringsData(ringsFor(hotspots, [255, 122, 89]));

    const frame = (route && route.length ? route : hotspots).slice();
    const ctr = centreOf(frame);
    flyTo(ctr.lat, ctr.lng, spreadAltitude(frame), 1500);
    return ctr;
  }

  function showHotspots(hotspots) {
    if (!world) return;
    focused = true;
    world.controls().autoRotate = false;
    world.arcsData([]);
    world.labelsData((hotspots || []).map((h) => ({ lat: h.lat, lng: h.lng, name: h.name, size: 1.0, dot: 0.48, color: COLOR.hotspot })));
    world.ringsData(ringsFor(hotspots, [255, 122, 89]));
    const ctr = centreOf(hotspots);
    flyTo(ctr.lat, ctr.lng, spreadAltitude(hotspots), 1500);
    return ctr;
  }

  // Live records, drawn exactly where they were recorded. The camera only
  // moves when asked: changing the month filter must not throw the view.
  function showOccurrences(points, { fly = true } = {}) {
    if (!world) return;
    focused = true;
    world.controls().autoRotate = false;
    world.pointsData((points || []).map((p) => ({ lat: p.lat, lng: p.lng, color: COLOR.occurrence, r: 0.24, alt: 0.008 })));
    if (fly && points && points.length) {
      const ctr = centreOf(points);
      flyTo(ctr.lat, ctr.lng, spreadAltitude(points), 1500);
    }
  }

  // Named places (from place search or the agent's tool results), as pins
  // with a single quiet sonar ring.
  function showPlaces(spots, { fly = true } = {}) {
    if (!world || !spots || !spots.length) return;
    focused = true;
    world.controls().autoRotate = false;
    const labels = spots.map((h) => ({ lat: h.lat, lng: h.lng, name: h.name, size: 0.95, dot: 0.45, color: COLOR.place }));
    world.labelsData(world.labelsData().filter((d) => !d.place).concat(labels.map((l) => ({ ...l, place: true }))));
    world.ringsData(spots.map((h) => ({ lat: h.lat, lng: h.lng, maxR: 3.4, period: 1600, col: [180, 220, 255], a: 0.7 })));
    if (fly) {
      const ctr = centreOf(spots);
      flyTo(ctr.lat, ctr.lng, spots.length > 1 ? spreadAltitude(spots) : 0.9, 1500);
    }
  }

  // The square searched for "fish near here", as a thin outline.
  function showArea(lat, lng, radiusKm, label) {
    if (!world) return;
    focused = true;
    world.controls().autoRotate = false;
    const dLat = radiusKm / 111.32;
    const dLng = radiusKm / (111.32 * Math.max(0.05, Math.cos((lat * Math.PI) / 180)));
    const c = [[lat - dLat, lng - dLng], [lat - dLat, lng + dLng], [lat + dLat, lng + dLng], [lat + dLat, lng - dLng]];
    world.arcsData(c.map((a, i) => {
      const b = c[(i + 1) % 4];
      return { startLat: a[0], startLng: a[1], endLat: b[0], endLng: b[1], altitude: 0.002,
        color: ["rgba(180,220,255,0.85)", "rgba(180,220,255,0.85)"], stroke: 0.35, dashLength: 1, dashGap: 0, speed: 0 };
    }));
    world.labelsData([{ lat, lng, name: label || "Search area", size: 0.9, dot: 0.4, color: COLOR.place }]);
    world.ringsData([{ lat, lng, maxR: 2.6, period: 1800, col: [180, 220, 255], a: 0.6 }]);
    world.pointsData([]);
    flyTo(lat, lng, Math.max(0.45, Math.min(1.6, radiusKm / 120)), 1500);
  }

  function clear() {
    if (!world) return;
    focused = false;
    world.arcsData([]);
    world.labelsData([]);
    world.pointsData([]);
    world.ringsData([]);
  }

  function home() {
    if (!world) return;
    clear();
    world.controls().autoRotate = true;
    flyTo(18, 0, 2.6, 1500);
  }

  return {
    init, setImagery, flyTo, drawRoute, showHotspots, showOccurrences, showPlaces, showArea, clear, home,
    get instance() { return world; },
    get isFocused() { return focused; },
  };
})();

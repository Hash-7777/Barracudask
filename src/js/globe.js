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
    night: ASSET + "8k_earth_nightmap.jpg",
    bump: ASSET + "earth-topology.png",
    sky: ASSET + "night-sky.png",
  };

  const COLOR = {
    known: ["#7bffe6", "#35ccff"],
    estimated: ["#ffd257", "#ff9a2e"],
    hotspot: "#ff7a59",
    occurrence: "#67e8f9",
    label: "rgba(230,246,255,0.95)",
  };

  let world = null;
  let el = null;
  let focused = false;
  let imagery = "night";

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
    if (world) world.pointOfView({ lat, lng, altitude }, ms);
  }

  function gcKm(la1, lo1, la2, lo2) {
    const R = 6371, t = Math.PI / 180;
    const dLa = (la2 - la1) * t, dLo = (lo2 - lo1) * t;
    const a = Math.sin(dLa / 2) ** 2 +
      Math.cos(la1 * t) * Math.cos(la2 * t) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  // Each segment becomes two arcs: a soft translucent "halo" tube for
  // glow, and a bright, dashed, flowing "core" on top. Longer ocean
  // crossings lift higher off the surface for a sense of distance.
  function routeToArcs(route, confidence) {
    const est = confidence === "estimated";
    const core = est ? COLOR.estimated : COLOR.known;
    // A saturated, clearly-coloured glow tube — reads on the bright day
    // map as well as the night map, never as muddy grey.
    const halo = est ? "rgba(255,178,60,0.55)" : "rgba(70,255,224,0.55)";
    const arcs = [];
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i], b = route[i + 1];
      const len = gcKm(a.lat, a.lng, b.lat, b.lng);
      // lift higher over long crossings so the arc rides against dark
      // space/atmosphere, not against bright land — big contrast win.
      const altitude = Math.max(0.16, Math.min(0.78, (len / 18000) * 0.72 + 0.14));
      const base = { startLat: a.lat, startLng: a.lng, endLat: b.lat, endLng: b.lng, altitude };
      // halo: wide, saturated, static glow
      arcs.push(Object.assign({}, base, {
        color: halo, stroke: est ? 2.9 : 3.4, dashLength: 1, dashGap: 0, speed: 0, i: 0,
      }));
      // core: bright, dashed, animated flow (staggered per segment)
      arcs.push(Object.assign({}, base, {
        color: core, stroke: est ? 0.85 : 1.05,
        dashLength: est ? 0.28 : 0.5, dashGap: est ? 0.5 : 0.16,
        speed: 2200, i: i * 0.12,
      }));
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

  function showOccurrences(points) {
    if (!world) return;
    world.pointsData((points || []).map((p) => ({ lat: p.lat, lng: p.lng, color: COLOR.occurrence, r: 0.15, alt: 0.006 })));
    // a gentle cyan pulse over where the records cluster
    if (points && points.length) {
      const c = centreOf(points);
      world.ringsData([
        { lat: c.lat, lng: c.lng, maxR: 6.5, period: 2200, col: [103, 232, 249], a: 0.5 },
        { lat: c.lat, lng: c.lng, maxR: 3.6, period: 1500, col: [103, 232, 249], a: 0.4 },
      ]);
    } else world.ringsData([]);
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
    init, setImagery, flyTo, drawRoute, showHotspots, showOccurrences, clear, home,
    get instance() { return world; },
    get isFocused() { return focused; },
  };
})();

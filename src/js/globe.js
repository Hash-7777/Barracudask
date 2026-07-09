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
    known: ["#22d3ee", "#5eead4"],
    estimated: ["#f7b955", "#f59e0b"],
    hotspot: "#ff7a59",
    occurrence: "#67e8f9",
    label: "rgba(226,244,255,0.92)",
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
      .arcDashLength((d) => d.dashLength || 0.5)
      .arcDashGap((d) => d.dashGap || 0.25)
      .arcDashInitialGap((d) => d.i || 0)
      .arcDashAnimateTime((d) => d.speed || 3500)
      .arcAltitudeAutoScale((d) => d.arc || 0.4)
      .arcsTransitionDuration(900);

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

    // Sonar rings for catch spots — a fishing-sounder pulse.
    world
      .ringLat((d) => d.lat).ringLng((d) => d.lng)
      .ringColor(() => (t) => `rgba(255,122,89,${1 - t})`)
      .ringMaxRadius((d) => d.maxR || 4)
      .ringPropagationSpeed(2.4)
      .ringRepeatPeriod((d) => d.period || 1300);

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

  function routeToArcs(route, confidence) {
    const grad = confidence === "estimated" ? COLOR.estimated : COLOR.known;
    const arcs = [];
    for (let i = 0; i < route.length - 1; i++) {
      arcs.push({
        startLat: route[i].lat, startLng: route[i].lng,
        endLat: route[i + 1].lat, endLng: route[i + 1].lng,
        color: grad,
        stroke: confidence === "estimated" ? 0.45 : 0.7,
        dashLength: confidence === "estimated" ? 0.35 : 0.55,
        dashGap: confidence === "estimated" ? 0.45 : 0.2,
        speed: 3000, arc: 0.45, i: i * 0.12,
      });
    }
    return arcs;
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

    const wp = (route || []).map((p) => ({
      lat: p.lat, lng: p.lng,
      name: p.month ? `${p.name} · ${p.month}` : p.name,
      size: 0.82, dot: 0.3,
      color: confidence === "estimated" ? "#ffd9a0" : "#bff6ff",
    }));
    const hs = hotspots.map((h) => ({ lat: h.lat, lng: h.lng, name: h.name, size: 1.0, dot: 0.48, color: COLOR.hotspot }));
    world.labelsData([...hs, ...wp]);
    world.ringsData(hotspots.map((h) => ({ lat: h.lat, lng: h.lng, maxR: 4, period: 1300 })));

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
    world.ringsData((hotspots || []).map((h) => ({ lat: h.lat, lng: h.lng, maxR: 5, period: 1200 })));
    const ctr = centreOf(hotspots);
    flyTo(ctr.lat, ctr.lng, spreadAltitude(hotspots), 1500);
    return ctr;
  }

  function showOccurrences(points) {
    if (!world) return;
    world.pointsData((points || []).map((p) => ({ lat: p.lat, lng: p.lng, color: COLOR.occurrence, r: 0.16, alt: 0.006 })));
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

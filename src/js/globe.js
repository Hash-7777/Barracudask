// ==============================================================
// globe.js — The 3D earth (globe.gl / Three.js)
//
// Wraps globe.gl into a small HR.globe API the rest of the app
// drives. This is where the "the earth moves and draws the path"
// magic lives:
//   • flyTo()        — pointOfView camera animation
//   • drawRoute()    — glowing animated arcs for a migration route
//   • showHotspots() — catch-spot pins
//   • showOccurrences() — live GBIF/OBIS record dots
//
// All imagery is bundled locally (src/vendor/assets), so the globe
// renders fully offline. Online mode only affects live *data*, not
// the map itself.
// ==============================================================

window.HR = window.HR || {};

HR.globe = (function () {
  "use strict";

  const ASSET = "vendor/assets/";
  const IMG = {
    day: ASSET + "earth-blue-marble.jpg",
    night: ASSET + "earth-night.jpg",
    bump: ASSET + "earth-topology.png",
    sky: ASSET + "night-sky.png",
  };

  const COLOR = {
    known: ["#22d3ee", "#34f5c5"], // cyan → teal gradient (documented routes)
    estimated: ["#f7b955", "#f59e0b"], // amber (illustrative routes)
    hotspot: "#ff7a59", // coral catch-spot pins
    occurrence: "#5eead4", // soft teal live-record dots
    label: "rgba(226,244,255,0.92)",
  };

  let world = null;
  let el = null;
  let focused = false; // true while a fish is in focus (stops idle spin)
  let imagery = "night";

  function fitSize() {
    if (!world || !el) return;
    world.width(el.clientWidth).height(el.clientHeight);
  }

  function init(container) {
    el = container;
    world = Globe()(el)
      .globeImageUrl(IMG[imagery])
      .bumpImageUrl(IMG.bump)
      .backgroundImageUrl(IMG.sky)
      .showAtmosphere(true)
      .atmosphereColor("#3a9bd6")
      .atmosphereAltitude(0.18)
      .pointOfView({ lat: 20, lng: 0, altitude: 2.5 }, 0);

    // Arc (migration route) accessors — animated dashes give the
    // flowing "current" glow.
    world
      .arcStartLat((d) => d.startLat)
      .arcStartLng((d) => d.startLng)
      .arcEndLat((d) => d.endLat)
      .arcEndLng((d) => d.endLng)
      .arcColor((d) => d.color)
      .arcStroke((d) => d.stroke || 0.6)
      .arcDashLength((d) => d.dashLength || 0.5)
      .arcDashGap((d) => d.dashGap || 0.25)
      .arcDashInitialGap((d) => d.i || 0)
      .arcDashAnimateTime((d) => d.speed || 3500)
      .arcAltitudeAutoScale((d) => d.arc || 0.4)
      .arcsTransitionDuration(700);

    // Catch-spot pins (curated hotspots) via labels: a dot + name.
    world
      .labelLat((d) => d.lat)
      .labelLng((d) => d.lng)
      .labelText((d) => d.name)
      .labelSize((d) => d.size || 0.9)
      .labelDotRadius((d) => d.dot || 0.4)
      .labelColor((d) => d.color || COLOR.label)
      .labelResolution(2)
      .labelsTransitionDuration(600);

    // Live occurrence dots via points (GPU-cheap for hundreds).
    world
      .pointLat((d) => d.lat)
      .pointLng((d) => d.lng)
      .pointColor((d) => d.color || COLOR.occurrence)
      .pointAltitude((d) => d.alt || 0.008)
      .pointRadius((d) => d.r || 0.18)
      .pointsMerge(true)
      .pointsTransitionDuration(500);

    // Gentle idle rotation; stops as soon as a fish is focused.
    const controls = world.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    controls.addEventListener("start", () => {
      controls.autoRotate = false; // user grabbed the globe
    });

    fitSize();
    window.addEventListener("resize", fitSize);
    return world;
  }

  function setImagery(mode) {
    imagery = mode === "day" ? "day" : "night";
    if (world) world.globeImageUrl(IMG[imagery]);
  }

  // Camera fly-to. altitude ~1.2 (close) … 2.5 (whole hemisphere).
  function flyTo(lat, lng, altitude = 1.6, ms = 1300) {
    if (!world) return;
    world.pointOfView({ lat, lng, altitude }, ms);
  }

  // Build arc segments from an ordered list of waypoints.
  function routeToArcs(route, confidence) {
    const grad = confidence === "estimated" ? COLOR.estimated : COLOR.known;
    const arcs = [];
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[i];
      const b = route[i + 1];
      arcs.push({
        startLat: a.lat,
        startLng: a.lng,
        endLat: b.lat,
        endLng: b.lng,
        color: grad,
        stroke: confidence === "estimated" ? 0.45 : 0.7,
        dashLength: confidence === "estimated" ? 0.35 : 0.55,
        dashGap: confidence === "estimated" ? 0.45 : 0.2,
        speed: 3200,
        arc: 0.45,
        i: i * 0.15,
      });
    }
    return arcs;
  }

  // Geographic centre of a set of points (for framing the camera).
  function centreOf(points) {
    if (!points || !points.length) return { lat: 20, lng: 0 };
    // Average via unit vectors so it behaves near the antimeridian.
    let x = 0, y = 0, z = 0;
    for (const p of points) {
      const la = (p.lat * Math.PI) / 180;
      const lo = (p.lng * Math.PI) / 180;
      x += Math.cos(la) * Math.cos(lo);
      y += Math.cos(la) * Math.sin(lo);
      z += Math.sin(la);
    }
    const n = points.length;
    x /= n; y /= n; z /= n;
    const lng = (Math.atan2(y, x) * 180) / Math.PI;
    const hyp = Math.sqrt(x * x + y * y);
    const lat = (Math.atan2(z, hyp) * 180) / Math.PI;
    return { lat, lng };
  }

  // Rough altitude from how spread-out the points are.
  function spreadAltitude(points) {
    if (!points || points.length < 2) return 1.9;
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    for (const p of points) {
      minLat = Math.min(minLat, p.lat); maxLat = Math.max(maxLat, p.lat);
      minLng = Math.min(minLng, p.lng); maxLng = Math.max(maxLng, p.lng);
    }
    const span = Math.max(maxLat - minLat, (maxLng - minLng) * 0.6);
    return Math.max(1.2, Math.min(3.0, 0.9 + span / 45));
  }

  // Draw a curated/estimated migration route + its waypoint labels,
  // and fly the camera to frame it. Returns the centre used.
  function drawRoute(route, confidence, { hotspots = [] } = {}) {
    if (!world) return;
    focused = true;
    world.controls().autoRotate = false;

    const arcs = route && route.length > 1 ? routeToArcs(route, confidence) : [];
    world.arcsData(arcs);

    const wpLabels = (route || []).map((p, idx) => ({
      lat: p.lat,
      lng: p.lng,
      name: p.month ? `${p.name} · ${p.month}` : p.name,
      size: 0.85,
      dot: 0.32,
      color: confidence === "estimated" ? "#ffd9a0" : "#bff6ff",
    }));
    const hsLabels = hotspots.map((h) => ({
      lat: h.lat,
      lng: h.lng,
      name: h.name,
      size: 1.0,
      dot: 0.5,
      color: COLOR.hotspot,
    }));
    world.labelsData([...hsLabels, ...wpLabels]);

    const framePoints = (route && route.length ? route : hotspots).slice();
    const c = centreOf(framePoints);
    flyTo(c.lat, c.lng, spreadAltitude(framePoints), 1400);
    return c;
  }

  // Just pins (for a resident, non-migratory fish): show hotspots.
  function showHotspots(hotspots) {
    if (!world) return;
    focused = true;
    world.controls().autoRotate = false;
    world.arcsData([]);
    world.labelsData(
      (hotspots || []).map((h) => ({
        lat: h.lat,
        lng: h.lng,
        name: h.name,
        size: 1.0,
        dot: 0.5,
        color: COLOR.hotspot,
      }))
    );
    const c = centreOf(hotspots);
    flyTo(c.lat, c.lng, spreadAltitude(hotspots), 1400);
    return c;
  }

  // Live occurrence records as a scatter of dots (GBIF/OBIS).
  function showOccurrences(points) {
    if (!world) return;
    world.pointsData(
      (points || []).map((p) => ({
        lat: p.lat,
        lng: p.lng,
        color: COLOR.occurrence,
        r: 0.16,
        alt: 0.006,
      }))
    );
  }

  function clear() {
    if (!world) return;
    focused = false;
    world.arcsData([]);
    world.labelsData([]);
    world.pointsData([]);
  }

  function home() {
    if (!world) return;
    clear();
    world.controls().autoRotate = true;
    flyTo(20, 0, 2.5, 1400);
  }

  return {
    init,
    setImagery,
    flyTo,
    drawRoute,
    showHotspots,
    showOccurrences,
    clear,
    home,
    get instance() { return world; },
    get isFocused() { return focused; },
  };
})();

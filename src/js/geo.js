// ==============================================================
// geo.js — Land / water awareness
//
// Keeps fish where fish actually are: in the water. Loads a compact
// equirectangular land mask (derived offline from the Blue Marble
// imagery — water = black, land = white) into an offscreen canvas and
// answers two questions:
//
//   HR.geo.isWater(lat, lng)              → boolean
//   HR.geo.snapToWater(lat, lng, maxKm)   → {lat, lng, moved}
//
// snapToWater nudges a point that fell on land out to the nearest sea
// pixel, but only within maxKm — so a genuinely inland freshwater
// record (a lake deep in a continent) is left exactly where it is.
// Marine markers that spilled onto a coastline slide back into the
// adjacent water. Until the mask has loaded (or if it can't), every
// call is a graceful no-op that returns the point unchanged.
// ==============================================================

window.HR = window.HR || {};

HR.geo = (function () {
  "use strict";

  const W = 3600, H = 1800;
  const KM_PER_PX = 40075 / W; // equatorial circumference / width ≈ 11.1 km
  let data = null;             // RGBA bytes of the mask
  let ready = false;
  const waiters = [];

  function load() {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = W; c.height = H;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, W, H);
          data = ctx.getImageData(0, 0, W, H).data;
          ready = true;
          waiters.splice(0).forEach((f) => { try { f(); } catch {} });
        } catch { /* tainted canvas → stay a no-op */ }
      };
      img.src = "vendor/assets/land-mask.png";
    } catch { /* no-op */ }
  }

  function toPx(lat, lng) {
    let x = Math.round((lng + 180) / 360 * W);
    x = ((x % W) + W) % W;
    let y = Math.round((90 - lat) / 180 * H);
    if (y < 0) y = 0; else if (y >= H) y = H - 1;
    return [x, y];
  }
  function pxWater(x, y) {
    if (!data) return true;         // unknown → treat as water (don't move)
    return data[(y * W + x) * 4] < 128; // black = water
  }
  function isWater(lat, lng) {
    if (!data) return true;
    const [x, y] = toPx(lat, lng);
    return pxWater(x, y);
  }

  function haversine(la1, lo1, la2, lo2) {
    const R = 6371, t = Math.PI / 180;
    const dLa = (la2 - la1) * t, dLo = (lo2 - lo1) * t;
    const a = Math.sin(dLa / 2) ** 2 +
      Math.cos(la1 * t) * Math.cos(la2 * t) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  // Ring-search outward from the point for the nearest water pixel.
  function snapToWater(lat, lng, maxKm = 250) {
    if (!ready || !data) return { lat, lng, moved: false };
    const [x, y] = toPx(lat, lng);
    if (pxWater(x, y)) return { lat, lng, moved: false };
    const maxR = Math.max(1, Math.round(maxKm / KM_PER_PX));
    for (let r = 1; r <= maxR; r++) {
      let best = null, bestD = Infinity;
      for (let dy = -r; dy <= r; dy++) {
        const ay = y + dy;
        if (ay < 0 || ay >= H) continue;
        const edge = Math.abs(dy) === r;
        for (let dx = -r; dx <= r; dx += edge ? 1 : 2 * r) {
          const ax = (((x + dx) % W) + W) % W;
          if (pxWater(ax, ay)) {
            const la = 90 - ay / H * 180, lo = ax / W * 360 - 180;
            const d = haversine(lat, lng, la, lo);
            if (d < bestD) { bestD = d; best = { lat: la, lng: lo }; }
          }
        }
      }
      if (best) return { lat: best.lat, lng: best.lng, moved: true };
    }
    return { lat, lng, moved: false }; // truly landlocked within maxKm
  }

  // Centre of a set of points on the sphere. A plain average of longitudes
  // is wrong across the 180th meridian (170 and -170 average to 0, the far
  // side of the earth), so the points are averaged as 3D unit vectors.
  function centroid(points) {
    const pts = (points || []).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    if (!pts.length) return null;
    let x = 0, y = 0, z = 0;
    const t = Math.PI / 180;
    for (const p of pts) {
      x += Math.cos(p.lat * t) * Math.cos(p.lng * t);
      y += Math.cos(p.lat * t) * Math.sin(p.lng * t);
      z += Math.sin(p.lat * t);
    }
    x /= pts.length; y /= pts.length; z /= pts.length;
    return {
      lat: Math.atan2(z, Math.sqrt(x * x + y * y)) / t,
      lng: Math.atan2(y, x) / t,
      // 1 when every point coincides, near 0 when they are spread over the
      // whole globe: how meaningful the centre is.
      tightness: Math.sqrt(x * x + y * y + z * z),
    };
  }

  // Snap an array of {lat,lng,...} points, preserving their other fields.
  function snapPoints(points, maxKm) {
    return (points || []).map((p) => {
      const s = snapToWater(p.lat, p.lng, maxKm);
      return s.moved ? Object.assign({}, p, { lat: s.lat, lng: s.lng }) : p;
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", load);
    else load();
  }

  return {
    isWater, snapToWater, snapPoints, centroid, distanceKm: haversine,
    whenReady: (f) => (ready ? f() : waiters.push(f)),
    get ready() { return ready; },
  };
})();

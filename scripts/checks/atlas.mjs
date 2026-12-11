// ==============================================================
// The curated atlas — checks
//
// Every species has the documented shape (data/fish/registry.js), facts in
// sane ranges, and coordinates on the earth. Every point of a sea or
// sea-run fish lies on water in the app's own land map, unless it is marked
// `river: true` (a river is narrower than the map can show). Lake and river
// residents are exempt: most lakes are smaller than one map pixel.
//
// Run with: node scripts/checks/atlas.mjs
// ==============================================================
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { loadMask } from './lib/land-mask.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const mask = loadMask(join(root, 'src/vendor/assets/land-mask.png'));
const ctx = { window: {} };
ctx.HR = ctx.window.HR = {};
vm.createContext(ctx);
for (const f of ['pelagic', 'reef-demersal', 'diadromous', 'freshwater', 'registry']) {
  vm.runInContext(readFileSync(join(root, 'src/js/data/fish', f + '.js'), 'utf8').replace(/window\.HR = window\.HR \|\| \{\};/, ''), ctx);
}

let fail = 0, pass = 0;
const bad = (m) => { fail++; console.log('  FAIL  ' + m); };
const IUCN = new Set(['LC', 'NT', 'VU', 'EN', 'CR', 'DD']);
const WATER = new Set(['saltwater', 'freshwater', 'anadromous', 'catadromous', 'brackish']);
const CONF = new Set(['known', 'estimated', 'resident']);
const ids = new Set();

for (const f of ctx.HR.FISH) {
  const where = f.id;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.id)) bad(`${where}: id is not kebab-case`);
  if (ids.has(f.id)) bad(`${where}: duplicate id`);
  ids.add(f.id);
  for (const k of ['common', 'scientific', 'family', 'summary', 'diet']) if (!f[k]) bad(`${where}: missing ${k}`);
  if (!/^[A-Z][a-z]+ [a-z]+$/.test(f.scientific)) bad(`${where}: scientific name is not a binomial`);
  if (!WATER.has(f.water)) bad(`${where}: unknown water ${f.water}`);
  if (!IUCN.has(f.iucn)) bad(`${where}: unknown IUCN code ${f.iucn}`);
  if (!(f.maxLengthCm > 5 && f.maxLengthCm < 2000)) bad(`${where}: max length out of range`);
  if (!(f.maxWeightKg > 0 && f.maxWeightKg < 3000)) bad(`${where}: max weight out of range`);
  if (!(f.depthM[0] >= 0 && f.depthM[1] > f.depthM[0])) bad(`${where}: depth range`);
  if (!(f.tempC[0] >= -2 && f.tempC[1] <= 40 && f.tempC[1] > f.tempC[0])) bad(`${where}: temperature range`);
  const m = f.migration;
  if (!CONF.has(m.confidence)) bad(`${where}: migration confidence`);
  if (m.migratory && m.route.length < 2) bad(`${where}: migratory with no route`);
  if (!m.migratory && m.route.length) bad(`${where}: resident with a route`);
  if (!f.hotspots.length) bad(`${where}: no hotspots`);
  const inland = f.water === 'freshwater' && !m.migratory;
  for (const [kind, pts] of [['hotspot', f.hotspots], ['route', m.route]]) {
    for (const p of pts) {
      if (!(Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180)) { bad(`${where}: ${kind} ${p.name} is off the earth`); continue; }
      if (!p.name) bad(`${where}: ${kind} without a name`);
      if (inland || p.river) continue;
      if (!mask.isWater(p.lat, p.lng)) bad(`${where}: ${kind} "${p.name}" (${p.lat}, ${p.lng}) is on land, ${mask.kmToWater(p.lat, p.lng)} km from water`);
    }
  }
  pass++;
}
console.log(`\natlas: ${pass} species checked, ${fail} problems`);
process.exit(fail ? 1 : 0);

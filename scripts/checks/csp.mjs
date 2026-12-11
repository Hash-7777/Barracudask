// ==============================================================
// Every address the page fetches is allowed by the CSP — checks
//
// A host missing from connect-src fails silently in the app (the request
// never leaves), so each https:// origin written in src/js must be listed,
// and the bridged providers must NOT be (they are not fetched by the page).
// ==============================================================
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './lib/files.mjs';

const conf = readFileSync(join(root, 'src-tauri/tauri.conf.json'), 'utf8');
const csp = (conf.match(/"csp":\s*"([^"]+)"/) || [])[1] || '';
const connect = (csp.match(/connect-src ([^;]+)/) || [])[1] || '';
const allowed = new Set(connect.split(/\s+/));
let fail = 0;
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  if (n === 'vendor') return [];
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : [];
});
const FETCHED = /(?:base|bases|modelsUrl|const [A-Z]+)\s*[:=]\s*\[?\s*"(https:\/\/[^/"]+)/g;
for (const file of walk(join(root, 'src/js'))) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(FETCHED)) {
    if (!allowed.has(m[1])) { fail++; console.log(`  FAIL  ${file.slice(root.length + 1)}: ${m[1]} is fetched but not in connect-src`); }
  }
  for (const m of text.matchAll(/bases:\s*\[([^\]]+)\]/g)) {
    for (const h of m[1].match(/https:\/\/[^/"]+/g) || []) if (!allowed.has(h)) { fail++; console.log(`  FAIL  ${h} not in connect-src`); }
  }
}
for (const h of ['https://api.sambanova.ai', 'https://integrate.api.nvidia.com']) {
  if (allowed.has(h)) { fail++; console.log(`  FAIL  ${h} is bridged and must not be in connect-src`); }
}
if (/connect-src[^;]*\s\*\s/.test(csp) || /https:\/\/\*/.test(connect)) { fail++; console.log('  FAIL  wildcard host in connect-src'); }
console.log(`\ncsp: ${fail ? fail + ' problems' : 'every fetched host is allowed'}`);
process.exit(fail ? 1 : 0);

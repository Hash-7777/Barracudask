// ==============================================================
// No other names — checks
//
// Barracudask speaks for itself: no other product, and nothing about the
// tools behind the work, in code, docs or config. The model providers the
// app connects to are named, because a person needs them to set it up.
// ==============================================================
import { shippedFiles, read } from './lib/files.mjs';
import { BARRED } from './lib/barred-names.mjs';

const SELF = new Set(['scripts/checks/lib/barred-names.mjs']);
let found = 0;
for (const f of shippedFiles()) {
  if (SELF.has(f)) continue;
  read(f).split('\n').forEach((line, i) => {
    for (const re of BARRED) {
      if (re.test(line)) { found++; console.log(`  FAIL  ${f}:${i + 1}  ${line.trim().slice(0, 80)}`); break; }
    }
  });
}
console.log(`\nno-names: ${found ? found + ' found' : 'clean'}`);
process.exit(found ? 1 : 0);

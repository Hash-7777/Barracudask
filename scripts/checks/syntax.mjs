// Every JavaScript file the app ships parses.
import { execFileSync } from 'node:child_process';
import { shippedFiles, root } from './lib/files.mjs';
import { join } from 'node:path';
let fail = 0, n = 0;
for (const f of shippedFiles().filter((x) => /\.(m?js)$/.test(x))) {
  n++;
  try { execFileSync(process.execPath, ['--check', join(root, f)], { stdio: 'pipe' }); }
  catch (e) { fail++; console.log(`  FAIL  ${f}\n${String(e.stderr).slice(0, 400)}`); }
}
console.log(`\nsyntax: ${n} files, ${fail} failed`);
process.exit(fail ? 1 : 0);

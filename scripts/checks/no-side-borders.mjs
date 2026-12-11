// ==============================================================
// No coloured stripe down one side — checks
//
// A coloured border on one side of a card, row or quote is a decoration
// this design does not use; a selected item shows by its fill or its whole
// outline. A neutral divider between two layout panes is allowed: it uses
// the --line colours.
// ==============================================================
import { shippedFiles, read } from './lib/files.mjs';

let found = 0;
for (const f of shippedFiles().filter((x) => /\.(css|html|js)$/.test(x))) {
  read(f).split('\n').forEach((line, i) => {
    const m = line.match(/border-(left|right|inline-start|inline-end)\s*:\s*([^;"]+)/);
    if (m && !/var\(--line(-strong)?\)|none|0\b/.test(m[2])) { found++; console.log(`  FAIL  ${f}:${i + 1}  ${line.trim().slice(0, 80)}`); }
    if (/box-shadow\s*:\s*inset\s+-?\d+px\s+0\s/.test(line)) { found++; console.log(`  FAIL  ${f}:${i + 1}  inset side bar`); }
  });
}
console.log(`\nno-side-borders: ${found ? found + ' found' : 'clean'}`);
process.exit(found ? 1 : 0);

// ==============================================================
// No emoji anywhere — checks
//
// Marks in this project are drawn as SVGs; a picture typed as text arrives
// in the platform's own colours and weight and looks pasted in. Fails naming
// the file, the line and the character. Plain typographic marks are allowed.
// The commit-msg hook applies the same rule to commit messages.
// ==============================================================
import { shippedFiles, read } from './lib/files.mjs';

const MARKS = '✓✔✗✘✕✖✦✧★☆❯❮·•—–…→←↑↓';
const PICTURE = new RegExp(`(?![${MARKS}])[\\u{1F000}-\\u{1FAFF}\\u{1F1E6}-\\u{1F1FF}\\u{2600}-\\u{27BF}\\u{2B00}-\\u{2BFF}\\u{FE0F}]`, 'u');
let found = 0;
for (const f of shippedFiles()) {
  read(f).split('\n').forEach((line, i) => {
    const m = line.match(PICTURE);
    if (m) { found++; console.log(`  FAIL  ${f}:${i + 1}  ${m[0]}  ${line.trim().slice(0, 70)}`); }
  });
}
console.log(`\nno-emoji: ${found ? found + ' found' : 'clean'}`);
process.exit(found ? 1 : 0);

// ==============================================================
// Secrets and private addresses — checks
//
// Every key shape a provider in Settings can be given, matched by pattern
// (never by a stored literal), plus private LAN addresses baked in as
// defaults. The pre-commit hook runs the same shapes over the staged diff.
// ==============================================================
import { shippedFiles, read } from './lib/files.mjs';

export const SHAPES = [
  [/\bsk-ant-[A-Za-z0-9_-]{16,}/, 'an Anthropic key'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'an OpenAI-style key'],
  [/\bcsk-[A-Za-z0-9_-]{20,}/, 'a Cerebras key'],
  [/\bnvapi-[A-Za-z0-9_-]{20,}/, 'an NVIDIA key'],
  [/gsk_[A-Za-z0-9]{32,}/, 'a Groq key'],
  [/AIza[A-Za-z0-9_-]{30,}/, 'a Google key'],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, 'a GitHub token'],
  [/AKIA[A-Z0-9]{16}/, 'an AWS key id'],
  [/xox[abprs]-[A-Za-z0-9-]{10,}/, 'a Slack token'],
  [/BEGIN [A-Z ]*PRIVATE KEY/, 'a private key block'],
  [/\b(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/, 'a private LAN address'],
];
const SELF = new Set(['scripts/checks/secret-scan.mjs', '.githooks/pre-commit']);
let found = 0;
for (const f of shippedFiles()) {
  if (SELF.has(f)) continue;
  read(f).split('\n').forEach((line, i) => {
    for (const [re, what] of SHAPES) {
      if (re.test(line)) { found++; console.log(`  FAIL  ${f}:${i + 1}  ${what}`); break; }
    }
  });
}
console.log(`\nsecret-scan: ${found ? found + ' found' : 'clean'}`);
process.exit(found ? 1 : 0);

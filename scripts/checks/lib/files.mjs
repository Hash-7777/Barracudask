// Every text file the repository ships, for the checks that read them all.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TEXT = /\.(js|mjs|cjs|rs|json|toml|md|html|css|yml|yaml|svg|txt)$|^\.githooks\/|^\.gitignore$/;

// Tracked files plus new ones not yet added, minus anything ignored and
// minus vendored third-party code (not ours to restyle).
export function shippedFiles() {
  const out = execSync('git ls-files --cached --others --exclude-standard', { cwd: root, encoding: 'utf8' });
  return out.split('\n').filter(Boolean)
    .filter((f) => TEXT.test(f) && !f.startsWith('src/vendor/') && f !== 'package-lock.json' && !f.endsWith('Cargo.lock') && !f.startsWith('src-tauri/gen/') && !f.startsWith('src-tauri/icons/'));
}
export const read = (f) => readFileSync(join(root, f), 'utf8');

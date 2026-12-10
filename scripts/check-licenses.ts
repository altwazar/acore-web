// Checks the licenses of the installed dependencies against the license of this
// repository, GPL-2.0-or-later. The rule lives in AGENTS.md; this script is the only
// place it is enforced, because `pnpm add` never looks at a LICENSE file and the
// result of forgetting is a bundle that cannot be distributed.
//
// What matters is where a package ends up. `dependencies` are banded into `dist/` by
// vite, so their license travels with what we ship; `devDependencies` stay an
// instrument of the developer and never reach a user. Hence two modes that differ in
// strictness on purpose:
//
//   --prod    an allowlist over the runtime tree. It is sixteen packages today, and
//             adding one is a decision somebody makes by hand, so an unknown license
//             here means "nobody looked" and fails the run (exit 1).
//   --all     the same allowlist over the whole tree, reporting only. The dev side
//             drags in licenses no one can remove - eslint itself is Apache-2.0 - so a
//             gate on that tree would be red forever and teach nobody anything. The
//             list is what a human reads when a name shows up where it should not.
//   --strict  makes --all fail on the licenses that are never acceptable anywhere
//             (strong copyleft, network copyleft, "all rights reserved").
//
// Usage: node scripts/check-licenses.ts --prod | --all [--strict]
// (Node >= 23 strips the types itself, as in scripts/record-gifs.ts.)

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

interface LicenseEntry {
  name: string;
  versions: string[];
  homepage?: string;
}

// `pnpm licenses list --json` groups the installed packages by their license id.
type LicenseReport = Record<string, LicenseEntry[]>;

// A license id of the report plus the two verdicts this project cares about: inside the
// allowlist of what may travel with the bundle, and copyleft that fits no tree at all.
interface LicenseGroup {
  id: string;
  packages: LicenseEntry[];
  allowed: boolean;
  neverOk: boolean;
}

// Permissive grants, public-domain dedications and our own GPL-2.0 family: everything
// that may be linked into a GPL-2.0-or-later bundle. Deliberately absent is Apache-2.0,
// which AGENTS.md forbids - its patent and NOTICE terms are restrictions GPL-2.0 does
// not allow adding to a covered work.
const ALLOWED = new Set([
  '0BSD',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BlueOak-1.0.0',
  'CC0-1.0',
  '(MIT OR CC0-1.0)',
  'ISC',
  'MIT',
  'MIT-0',
  'Unlicense',
  'GPL-2.0-only',
  'GPL-2.0-or-later',
  'LGPL-2.1-only',
  'LGPL-2.1-or-later',
]);

// Copyleft that cannot be reconciled with GPL-2.0 (GPL-3.0/AGPL add terms GPL-2.0
// forbids, SSPL is a network clause), and the private marker a package carries when it
// ships no grant at all. Even the dev tree should not see these.
const NEVER_OK = new Set([
  'AGPL-1.0-only',
  'AGPL-1.0-or-later',
  'AGPL-3.0-only',
  'AGPL-3.0-or-later',
  'GFDL-1.3-only',
  'GFDL-1.3-or-later',
  'GPL-3.0-only',
  'GPL-3.0-or-later',
  'SSPL-1.0',
  'SSPL-2.0',
  'UNLICENSED',
]);

function licensesOf(prod: boolean): LicenseReport {
  const out = execFileSync('pnpm', ['licenses', 'list', '--json', ...(prod ? ['--prod'] : [])], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(out) as LicenseReport;
}

const argv = process.argv.slice(2);
const scope = argv.includes('--prod') ? 'prod' : argv.includes('--all') ? 'all' : '';
const strict = argv.includes('--strict');

if (!scope) {
  console.error('usage: node scripts/check-licenses.ts --prod | --all [--strict]');
  process.exit(2);
}

const groups: LicenseGroup[] = Object.entries(licensesOf(scope === 'prod'))
  .map(([id, packages]) => ({ id, packages, allowed: ALLOWED.has(id), neverOk: NEVER_OK.has(id) }))
  .sort((left, right) => left.id.localeCompare(right.id));

const outside = groups.filter((group) => !group.allowed);
const neverOk = groups.filter((group) => group.neverOk);

console.log(`licenses of the ${scope === 'prod' ? 'runtime' : 'whole'} dependency tree:`);
for (const group of groups) {
  const mark = group.neverOk ? ' !!' : group.allowed ? '' : ' *';
  console.log(`  ${group.id.padEnd(22)} ${String(group.packages.length).padStart(4)}${mark}`);
}

if (outside.length > 0) {
  console.log('');
  console.log('outside the allowlist:');
  for (const group of outside) {
    console.log(`  ${group.id}:`);
    for (const entry of group.packages) {
      console.log(`    ${entry.name}@${entry.versions.join('|')}`);
    }
  }
}

if (scope === 'prod' && outside.length > 0) {
  console.error(
    `\n::error::a runtime dependency is outside the allowlist - its license travels with dist/. ` +
      `If it is compatible with GPL-2.0-or-later, add it to ALLOWED in ${path.relative(root, fileURLToPath(import.meta.url))} and say why.`,
  );
  process.exit(1);
}

if (neverOk.length > 0) {
  console.error(`\nnever acceptable with GPL-2.0-or-later: ${neverOk.map((group) => group.id).join(', ')}`);
  if (strict) process.exit(1);
}

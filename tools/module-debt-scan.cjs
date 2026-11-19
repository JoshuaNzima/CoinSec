// Debt scan: reports each file's line count plus the four debt counters the
// module plans quote - `as any`, bare `usePage()`, raw `route(`, `safeRoute()`.
// Usage: node tools/module-debt-scan.cjs <path> [...]
// Referenced by docs/docs/modules/marketing-module-improvement-plan.md.
const fs = require('fs');
const path = require('path');

const roots = process.argv.slice(2);

function walk(dir, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

// Archived editor backups are not source files and should not affect debt totals.
const files = roots
  .flatMap((root) => (fs.existsSync(root) && fs.statSync(root).isDirectory() ? walk(root) : [root]))
  .filter((file) => !file.toLowerCase().endsWith('.bak'));

const count = (text, re) => (text.match(re) || []).length;

const totals = { files: 0, lines: 0, any: 0, bare: 0, rawR: 0, safe: 0 };
const COUNTERS = ['lines', 'any', 'bare', 'rawR', 'safe'];

console.log(' lines   any  bare  rawR  safe  file');
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const row = {
    lines: text.split('\n').length,
    any: count(text, /as any/g),
    bare: count(text, /usePage\(\)/g),
    rawR: count(text, /(^|[^e])route\(/g),
    safe: count(text, /safeRoute\(/g),
  };

  totals.files += 1;
  for (const key of COUNTERS) totals[key] += row[key];

  console.log(
    [
      String(row.lines).padStart(6),
      String(row.any).padStart(4),
      String(row.bare).padStart(4),
      String(row.rawR).padStart(4),
      String(row.safe).padStart(4),
      file.replace(/\\/g, '/'),
    ].join('  '),
  );
}

// A module plan quotes a *module* figure, and until this line existed the rows
// had to be added up by hand to get it - which is where a hand-counted total
// drifts from the tool's. The last line is that sum, so the number a plan
// records is read off the run rather than recomputed for each revision.
console.log(
  [
    ...COUNTERS.map((key) => String(totals[key]).padStart(key === 'lines' ? 6 : 4)),
    `TOTAL (${totals.files} files)`,
  ].join('  '),
);

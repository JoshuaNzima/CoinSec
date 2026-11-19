// Icon check: resolves every IconMapper `name` literal in resources/js against
// the installed lucide-react, reporting names that fall back to Grid silently.
// Run: node tools/icon-check.mjs
// Referenced by docs/docs/design-contract.md section 4.1.4 and
// docs/docs/master-improvement-plan.md section 4.7.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import * as lucide from 'lucide-react';

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (['.ts', '.tsx'].includes(extname(entry))) out.push(full);
  }
  return out;
}

function resolveName(name) {
  if (!name) return null;
  const key = name.charAt(0).toUpperCase() + name.slice(1);
  const candidates = [
    key,
    key.replace(/[-_ ]+(.)/g, (_m, c) => c.toUpperCase()),
    name.toUpperCase(),
    name.toLowerCase(),
  ];
  for (const c of candidates) if (c in lucide) return c;
  return null;
}

const counts = new Map();
const unresolved = new Map();

for (const file of walk('resources/js')) {
  const text = readFileSync(file, 'utf8');
  // The match must open on a JSX tag. Without the leading `<`, the window
  // `[^>]*?` can start on the import path (`import IconMapper from
  // '@/Components/IconMapper'`) and run forward to an unrelated attribute
  // several statements later - `document.querySelector('meta[name="csrf-token"]')`
  // in Components/Common/NotificationBell.tsx was reported as a name that way.
  // `<IconMapper` keeps every real tag and drops both false positives.
  const re = /<IconMapper[^>]*?name=["']([^"']+)["']/gs;
  let m;
  while ((m = re.exec(text)) !== null) {
    const name = m[1];
    if (name.startsWith('{') || name.includes('$')) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
    if (!resolveName(name)) {
      if (!unresolved.has(name)) unresolved.set(name, []);
      unresolved.get(name).push(file);
    }
  }
}

console.log(`distinct IconMapper name literals: ${counts.size}`);
console.log(`lucide exports: ${Object.keys(lucide).length}`);
console.log(
  `lucide BarChart3: ${'BarChart3' in lucide}; BarChart2: ${'BarChart2' in lucide}; Users2: ${'Users2' in lucide}; Grid: ${'Grid' in lucide}`,
);
console.log(`UNRESOLVED: ${unresolved.size}`);
for (const [name, files] of [...unresolved].sort()) {
  console.log(`  ${name}  (${files.length} file(s))`);
  for (const f of [...new Set(files)].slice(0, 6)) console.log(`      ${f}`);
}

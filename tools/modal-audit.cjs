#!/usr/bin/env node
/**
 * Dialog shell audit - design contract section 7.2 (Rules 7.2.6-7.2.10) and
 * banned patterns 8.19-8.21. See docs/docs/design-contract.md section 10.5.
 *
 * WHY THIS EXISTS
 * `DialogContent` used to take its width as a class: callers wrote
 * `className="sm:max-w-lg"`. That class landed on the content wrapper INSIDE
 * the panel, so the panel itself stayed at its default `2xl` and the rest of
 * its width rendered as an empty band down the right-hand side of the dialog.
 * The defect was present at every legacy call site, and it is invisible to
 * `tsc` because it is a styling mistake, not a type error.
 *
 * WHAT IS ENFORCED
 * Every `<DialogContent>` open tag must take its panel width from the `size`
 * prop, and must not carry - in its `className` - any token from four groups:
 *
 *   width    max-w-* / w-*            contract 7.2.6 / 8.19
 *   surface  bg-* / border* /         contract 7.2.8 / 8.20
 *            rounded* / shadow*
 *   scroll   max-h-* / overflow-*     contract 7.2.8, 7.2.10 / 8.20
 *   gutter   p-* / px-* / py-* /      contract 7.2.7 / 8.21
 *            pt-* / pb-* / pl-* / pr-*
 *
 * The panel already owns the width, the surface, the radius, the elevation, the
 * 90vh scroll ceiling and the gutter. A class that repeats any of them cannot
 * add anything the shell is not already doing - it can only reintroduce the
 * void or break the shared inset that makes the header, body and footer line
 * up. Layout-only tokens (`flex`, `grid`, `gap-*`, `space-y-*`) are fine.
 *
 * The three regions the shell renders - `DialogHeader`, `DialogBody` and
 * `DialogFooter` - are checked as well, for horizontal padding only. Each owns
 * the gutter (`px-5 sm:px-6`), so a `p-*` / `px-*` / `pl-*` / `pr-*` / `ps-*` /
 * `pe-*` on one of them is the doubled inset rule 7.2.7 bans and banned entry
 * 8.21 names. Vertical padding is not flagged: only the shared left edge is at
 * stake. Content that keeps no `DialogBody` at all is not flagged either - rule
 * 7.2.9 permits its omission for a title, one line and one action, which no
 * scanner can tell apart from an omission that should have been a body.
 *
 *   node tools/modal-audit.cjs              # report; exit 1 on any finding
 *   node tools/modal-audit.cjs --summary    # counts only, no per-site detail
 *
 * The number of legacy call sites it prints may only fall.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const repoRoot = path.resolve(__dirname, '..');
const sourceRoot = path.join(repoRoot, 'resources', 'js');

/** The four banned token groups, in contract order. */
const BANNED_TOKEN_GROUPS = Object.freeze([
  Object.freeze({
    id: 'width',
    cites: '7.2.6 / 8.19',
    hint: 'use the `size` prop',
    matches: (segment) => /^max-w-/.test(segment) || /^w-/.test(segment),
  }),
  Object.freeze({
    id: 'surface',
    cites: '7.2.8 / 8.20',
    hint: 'the panel owns the surface',
    matches: (segment) =>
      /^bg-/.test(segment) || /^border/.test(segment) || /^rounded/.test(segment) || /^shadow/.test(segment),
  }),
  Object.freeze({
    id: 'scroll',
    cites: '7.2.8 / 7.2.10 / 8.20',
    hint: 'scroll inside DialogBody',
    matches: (segment) => /^max-h-/.test(segment) || /^overflow-/.test(segment),
  }),
  Object.freeze({
    id: 'gutter',
    cites: '7.2.7 / 8.21',
    hint: 'the shell owns the gutter',
    matches: (segment) => /^(?:p|px|py|pt|pb|pl|pr|ps|pe)-/.test(segment),
  }),
]);

/** The three regions the shell renders; each owns the shared gutter. */
const DIALOG_REGIONS = Object.freeze(['DialogHeader', 'DialogBody', 'DialogFooter']);

/**
 * Banned entry 8.21, second half - a region carrying its own horizontal
 * padding. Only the horizontal edges are banned: a `py-*` on a region is a
 * vertical tweak that leaves the shared left edge intact.
 */
const REGION_PADDING_GROUPS = Object.freeze([
  Object.freeze({
    id: 'region-gutter',
    cites: '7.2.7 / 8.21',
    hint: 'the shell owns the gutter',
    matches: (segment) => /^(?:p|px|pl|pr|ps|pe)-/.test(segment),
  }),
]);

const summaryOnly = process.argv.includes('--summary');

/**
 * Finds the index of the `>` that closes the tag opened at `start`, skipping
 * over quoted strings and over any `{...}` expression (which may itself contain
 * `>` from a comparison or an arrow function).
 */
function findTagEnd(source, start) {
  let quote = null;
  let braceDepth = 0;

  for (let index = start + 1; index < source.length; index += 1) {
    const char = source[index];

    if (quote !== null) {
      if (char === '\\') {
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') {
      braceDepth += 1;
      continue;
    }
    if (char === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      continue;
    }
    if (char === '>' && braceDepth === 0) {
      return index;
    }
  }

  return -1;
}

/** Every `<Name ...>` opening tag in `source`, with its character offset. */
function findOpeningTags(source, name) {
  const needle = `<${name}`;
  const tags = [];
  let index = source.indexOf(needle);

  while (index !== -1) {
    const nextChar = source[index + needle.length];
    // A longer identifier - `<DialogContentFoo` - is not this component.
    if (nextChar === undefined || !/[A-Za-z0-9_]/.test(nextChar)) {
      const end = findTagEnd(source, index);
      if (end !== -1) {
        tags.push({ start: index, raw: source.slice(index, end + 1) });
      }
    }
    index = source.indexOf(needle, index + needle.length);
  }

  return tags;
}

/** The literal value of a `className` attribute, or null when there is none. */
function extractClassName(rawTag) {
  const match = rawTag.match(/className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/);
  if (!match) {
    return null;
  }
  return match[1] ?? match[2] ?? match[3] ?? null;
}

function lineOf(source, offset) {
  let line = 1;
  for (let index = 0; index < offset; index += 1) {
    if (source[index] === '\n') {
      line += 1;
    }
  }
  return line;
}

function findNativeDialogCalls(source, file) {
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const calls = [];

  function visit(node) {
    if (ts.isCallExpression(node)) {
      let method = null;
      if (ts.isIdentifier(node.expression) && ['alert', 'confirm', 'prompt'].includes(node.expression.text)) {
        method = node.expression.text;
      } else if (
        ts.isPropertyAccessExpression(node.expression) &&
        ts.isIdentifier(node.expression.expression) &&
        node.expression.expression.text === 'window' &&
        ['alert', 'confirm', 'prompt'].includes(node.expression.name.text)
      ) {
        method = node.expression.name.text;
      }

      if (method) {
        calls.push({ method, offset: node.getStart(sourceFile) });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return calls;
}

function walkDirectory(directory, found) {
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return found;
  }

  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === 'node_modules') {
      continue;
    }
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      walkDirectory(full, found);
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      found.push(full);
    }
  }

  return found;
}

function auditTag(rawTag, groups = BANNED_TOKEN_GROUPS) {
  const className = extractClassName(rawTag);
  if (!className) {
    return [];
  }

  const findings = [];
  for (const token of className.split(/\s+/).filter(Boolean)) {
    // Drop the variant prefixes (`sm:`, `dark:hover:`) so the check reads the
    // utility itself, not the breakpoint it applies at.
    const segment = token.split(':').pop();
    const group = groups.find((candidate) => candidate.matches(segment));
    if (group) {
      findings.push({ token, group });
    }
  }
  return findings;
}

const files = walkDirectory(sourceRoot, []);
const violations = [];
const nativeDialogViolations = [];
let inspectedTags = 0;
let sizedTags = 0;
let inspectedRegions = 0;

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');

  for (const tag of findOpeningTags(source, 'DialogContent')) {
    inspectedTags += 1;
    if (/\bsize\s*=/.test(tag.raw)) {
      sizedTags += 1;
    }

    const findings = auditTag(tag.raw);
    if (findings.length > 0) {
      violations.push({ file: path.relative(repoRoot, file), line: lineOf(source, tag.start), findings });
    }
  }

  for (const region of DIALOG_REGIONS) {
    for (const tag of findOpeningTags(source, region)) {
      inspectedRegions += 1;

      const findings = auditTag(tag.raw, REGION_PADDING_GROUPS);
      if (findings.length > 0) {
        violations.push({ file: path.relative(repoRoot, file), line: lineOf(source, tag.start), findings });
      }
    }
  }

  for (const call of findNativeDialogCalls(source, file)) {
    nativeDialogViolations.push({
      file: path.relative(repoRoot, file),
      line: lineOf(source, call.offset),
      method: call.method,
    });
  }
}

const bannedTokens = violations.reduce((sum, entry) => sum + entry.findings.length, 0);

console.log('Dialog shell audit - design contract 7.2.6-7.2.10, banned 8.19-8.21');
console.log(`Scanned ${inspectedTags} DialogContent tag(s) in ${files.length} file(s); ${sizedTags} take a \`size\`.`);
console.log(`Checked ${inspectedRegions} dialog region tag(s) for a doubled gutter.`);
console.log(`Checked for native application dialogs; ${nativeDialogViolations.length} remain.`);
console.log('');

if (violations.length === 0 && nativeDialogViolations.length === 0) {
  console.log('OK - every DialogContent takes its width from `size` and carries no');
  console.log('surface, scroll-ceiling or gutter class, and no dialog region adds its');
  console.log('own horizontal padding. No native application dialogs remain.');
  process.exit(0);
}

if (!summaryOnly) {
  console.log('Legacy call sites (width as a class, or a class the shell already owns):');
  console.log('');
  for (const entry of violations) {
    console.log(`  ${entry.file}:${entry.line}`);
    for (const finding of entry.findings) {
      console.log(
        `      ${finding.group.id.padEnd(8)} ${finding.token.padEnd(28)} ${finding.group.cites}  ${finding.group.hint}`,
      );
    }
  }
  console.log('');

  if (nativeDialogViolations.length > 0) {
    console.log('Native application dialogs (use the shared modal dialog service):');
    console.log('');
    for (const entry of nativeDialogViolations) {
      console.log(`  ${entry.file}:${entry.line}  ${entry.method}()`);
    }
    console.log('');
  }
}

console.error(
  `FAIL - ${violations.length} dialog-shell site(s), ${bannedTokens} banned token(s), ` +
    `${nativeDialogViolations.length} native dialog call(s).`,
);
console.error('DialogContent must follow section 7.2 and application prompts must use the shared DialogHost.');
console.error('See docs/docs/design-contract.md sections 5.3 and 7.2.');
process.exit(1);

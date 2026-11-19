#!/usr/bin/env node
/**
 * ESLint baseline ratchet.
 * See docs/docs/core-system-improvement-plan.md Phase 8.1 and
 * docs/docs/master-improvement-plan.md Wave 1.2.
 *
 * WHY THIS EXISTS
 * The debt rules in eslint.config.js are declared at "warn", not "error": the
 * existing baseline is roughly three thousand problems, so `eslint .` must not
 * fail on it yet. Without an error channel the debt is unenforced, and between
 * the previous two audits it rose. This script IS that error channel. It runs
 * ESLint, counts the reported problems per tracked rule, and compares the
 * counts against a committed baseline (.eslint-baseline.json). A count that
 * RISES fails the run; a count that falls is reported so the baseline can be
 * lowered with --update. The rule severity in eslint.config.js is only promoted
 * to "error" once a count reaches zero (core 1.1, core 5.1, master Wave 4) -
 * until then the ratchet carries the enforcement.
 *
 * WHAT IS ENFORCED
 * Three debt categories are tracked, each with a stated exit criterion:
 *
 *   1. type safety    @typescript-eslint/no-explicit-any    (core 1.1)
 *                     no-restricted-syntax: bare usePage()  (core 1.1)
 *   2. routing        no-restricted-syntax: raw route(      (core 5.1)
 *   3. ui primitives  no-restricted-syntax: local fork of a (contract 8.4,
 *                     shared UI primitive                     Wave 1.3)
 *
 * WHY THE no-restricted-syntax BUCKET IS SPLIT
 * ESLint reports every no-restricted-syntax selector under one rule id, and
 * every violation of it carries the same messageId. Two different selectors - a
 * raw route( call and a bare usePage() - therefore landed in ONE count of 1301,
 * where adding a raw route( in one file was invisible if a bare usePage() was
 * removed in another. The plan requires the ratchet to stop a new cast OR a new
 * raw route(, and needs each selector's own count to reach zero, so the buckets
 * are split by the selector's message - the only field that distinguishes them.
 *
 *   node tools/lint-ratchet.cjs                          # check; exit 1 on a rise
 *   node tools/lint-ratchet.cjs --update                 # rewrite the baseline
 *   node tools/lint-ratchet.cjs --update --allow-rise    # accept a rise, on purpose
 *
 * --update refuses to absorb a rise in a rule that already has a baseline entry
 * unless --allow-rise is passed, so a regression cannot be laundered by one
 * command. A rule with no baseline entry yet is recorded without complaint:
 * there is nothing for it to have risen from.
 */
'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..');
const baselinePath = path.join(repoRoot, '.eslint-baseline.json');
const eslintBin = path.join(repoRoot, 'node_modules', 'eslint', 'bin', 'eslint.js');

const update = process.argv.includes('--update');
const allowRise = process.argv.includes('--allow-rise');

const RULE_NO_EXPLICIT_ANY = '@typescript-eslint/no-explicit-any';
const RULE_RESTRICTED = 'no-restricted-syntax';

const KEY_BARE_USE_PAGE = 'no-restricted-syntax:bare-usePage';
const KEY_RAW_ROUTE = 'no-restricted-syntax:raw-route';
const KEY_PRIMITIVE_FORK = 'no-restricted-syntax:primitive-fork';

// The message fragments that identify each no-restricted-syntax selector. They
// are duplicated from eslint.config.js deliberately: if a selector's message is
// reworded, ruleKey() stops recognising it, the key drops to zero and the
// ratchet reports that as a fall rather than silently miscounting it.
const SELECTOR_MESSAGES = Object.freeze([
  { key: KEY_BARE_USE_PAGE, fragment: 'Untyped usePage()' },
  { key: KEY_RAW_ROUTE, fragment: 'Raw route()' },
  { key: KEY_PRIMITIVE_FORK, fragment: 'Local fork of a shared UI primitive' },
]);

const DEBT_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'type-safety',
    label: 'type safety (Phase 1.1)',
    keys: Object.freeze([RULE_NO_EXPLICIT_ANY, KEY_BARE_USE_PAGE]),
  }),
  Object.freeze({
    id: 'routing',
    label: 'routing (Phase 5.1)',
    keys: Object.freeze([KEY_RAW_ROUTE]),
  }),
  Object.freeze({
    id: 'ui-primitives',
    label: 'shared UI primitives (contract 8.4)',
    keys: Object.freeze([KEY_PRIMITIVE_FORK]),
  }),
]);

// The selectors the plan needs to stop moving up. A rise in any of these fails
// the check; --update refuses to absorb one without --allow-rise.
const ENFORCED_KEYS = Object.freeze(DEBT_CATEGORIES.flatMap((category) => category.keys));

function ruleKey(message) {
  const ruleId = message.ruleId || '(parse error)';
  if (ruleId !== RULE_RESTRICTED) return ruleId;

  const text = message.message || '';
  const selector = SELECTOR_MESSAGES.find((entry) => text.includes(entry.fragment));
  return selector ? selector.key : `${RULE_RESTRICTED}:other`;
}

function runEslint() {
  const args = [eslintBin, '.', '--format', 'json'];
  try {
    return JSON.parse(
      execFileSync(process.execPath, args, {
        cwd: repoRoot,
        encoding: 'utf8',
        maxBuffer: 512 * 1024 * 1024,
      }),
    );
  } catch (error) {
    // ESLint exits non-zero when it reports an error-severity problem, but the
    // JSON report is still on stdout. Only a genuinely unparseable run fails.
    if (error.stdout) {
      return JSON.parse(error.stdout);
    }
    throw error;
  }
}

function countByRule(report) {
  const counts = {};
  for (const file of report) {
    for (const message of file.messages) {
      const key = ruleKey(message);
      counts[key] = (counts[key] || 0) + 1;
    }
  }
  return counts;
}

function countFor(source, key) {
  return source[key] || 0;
}

function categoryTotal(source, category) {
  return category.keys.reduce((sum, key) => sum + countFor(source, key), 0);
}

function printCategories(source) {
  console.log('Tracked debt categories (enforced by this ratchet):');
  for (const category of DEBT_CATEGORIES) {
    const parts = category.keys
      .map((key) => `${key.replace(`${RULE_RESTRICTED}:`, '')} ${countFor(source, key)}`)
      .join(', ');
    console.log(`  ${category.label.padEnd(42)} ${String(categoryTotal(source, category)).padStart(6)}   (${parts})`);
  }
  console.log('');
}

function printCounts(source) {
  console.log('Every rule the last ESLint run reported:');
  for (const [key, count] of Object.entries(source)) {
    console.log(`  ${String(count).padStart(6)}  ${key}`);
  }
}

function sortedByCount(source) {
  return Object.fromEntries(Object.entries(source).sort((a, b) => b[1] - a[1]));
}

const current = sortedByCount(countByRule(runEslint()));

if (update) {
  const previous = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : {};

  const rises = Object.keys(previous)
    .map((key) => ({ key, was: countFor(previous, key), now: countFor(current, key) }))
    .filter((entry) => entry.now > entry.was);

  if (rises.length > 0 && !allowRise) {
    console.error('Refusing to raise the baseline - these counts increased:');
    for (const rise of rises) {
      const tag = ENFORCED_KEYS.includes(rise.key) ? '  [enforced]' : '';
      console.error(`  ${rise.key}: ${rise.was} -> ${rise.now}${tag}`);
    }
    console.error('');
    console.error('Fix the new violations, or if the increase is deliberate and reviewed, run:');
    console.error('  node tools/lint-ratchet.cjs --update --allow-rise');
    process.exit(1);
  }

  // Record every enforced key even at zero, so its first real violation has a
  // baseline to be measured against instead of arriving as a brand-new rule.
  const next = { ...current };
  for (const key of ENFORCED_KEYS) {
    if (!(key in next)) next[key] = 0;
  }

  const ordered = sortedByCount(next);
  fs.writeFileSync(baselinePath, JSON.stringify(ordered, null, 2) + '\n');
  console.log(`Baseline written to ${path.relative(repoRoot, baselinePath)}`);
  if (allowRise && rises.length > 0) {
    console.log(`Accepted ${rises.length} deliberate rise(s).`);
  }
  console.log('');
  printCategories(ordered);
  printCounts(ordered);
  process.exit(0);
}

if (!fs.existsSync(baselinePath)) {
  console.error(`No baseline at ${path.relative(repoRoot, baselinePath)}.`);
  console.error('Create it with: node tools/lint-ratchet.cjs --update');
  process.exit(2);
}

const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
const regressions = [];
const improvements = [];

for (const key of [...new Set([...Object.keys(baseline), ...Object.keys(current)])].sort()) {
  const was = countFor(baseline, key);
  const now = countFor(current, key);
  if (now > was) regressions.push({ key, was, now, enforced: ENFORCED_KEYS.includes(key) });
  else if (now < was) improvements.push({ key, was, now });
}

if (improvements.length > 0) {
  console.log('Violations reduced (good - run --update to lower the baseline):');
  for (const item of improvements) {
    console.log(`  ${item.key}: ${item.was} -> ${item.now}`);
  }
  console.log('');
}

if (regressions.length > 0) {
  console.error('ESLint baseline regression - the debt count went UP:');
  for (const item of regressions) {
    const tag = item.enforced ? '  [enforced: this selector may only fall]' : '';
    console.error(`  ${item.key}: ${item.was} -> ${item.now}${tag}`);
  }
  console.error('');
  console.error('These are failures, not warnings. Fix them. If the increase is');
  console.error('deliberate and reviewed, and only then, run:');
  console.error('  node tools/lint-ratchet.cjs --update --allow-rise');
  process.exit(1);
}

console.log('ESLint baseline OK - no rule count increased.');
console.log('');
printCategories(current);
printCounts(current);

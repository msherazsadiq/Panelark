#!/usr/bin/env node
// Checks a project: a single JSON file with { app, screens }, or a folder with app.json and screens/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PROBLEMS, checkBundle } from './check.ts';
import type { Issue } from './check.ts';
import type { Bundle, Screen } from './types.ts';

export function load(path: string): Bundle {
  if (!statSync(path).isDirectory()) return JSON.parse(readFileSync(path, 'utf8'));
  const screens: Record<string, Screen> = {};
  for (const f of readdirSync(join(path, 'screens'))) if (f.endsWith('.json')) screens[f.slice(0, -5)] = JSON.parse(readFileSync(join(path, 'screens', f), 'utf8'));
  return { app: JSON.parse(readFileSync(join(path, 'app.json'), 'utf8')), screens };
}

export function checkPath(path: string): Issue[] {
  try { return checkBundle(load(path)); }
  catch (e) {
    if (!(e instanceof SyntaxError)) throw e;
    return [{ code: 'not-json', level: 'error', message: `The file is not valid JSON: ${e.message}`, fix: PROBLEMS['not-json'].fix }];
  }
}

if (import.meta.main ?? process.argv[1]?.endsWith('cli.ts')) {
  const path = process.argv[2];
  if (!path) { console.error('Usage: npm run check -w format -- <project folder or file>'); process.exit(2); }
  const issues = checkPath(path), errors = issues.filter((i) => i.level === 'error').length;
  for (const i of issues) console.log(`${i.level === 'error' ? 'Error  ' : 'Warning'} ${[i.screen, i.node].filter(Boolean).join(' / ') || 'project'}\n        ${i.message}\n        ${i.fix}  [${i.code}]\n`);
  console.log(errors ? `${errors} to fix before publishing.` : issues.length ? 'Ready to publish, with warnings.' : 'Ready to publish.');
  process.exit(errors ? 1 : 0);
}

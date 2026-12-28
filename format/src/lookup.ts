import type { Condition, Json } from './types.ts';

export type Scope = Record<string, unknown>;
const WHOLE = /^\{\{\s*([^{}]+?)\s*\}\}$/;
const ANY = /\{\{\s*([^{}]+?)\s*\}\}/g;

/** Follows a path such as `item.name`. Only looks values up and never calculates. */
export function readPath(path: string, scope: Scope): unknown {
  let value: unknown = scope;
  for (const part of path.trim().split('.')) {
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value, part)) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

export const asText = (v: unknown): string => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));

/** Fills `{{ }}` in a value. A string that is only one lookup keeps the type it finds. */
export function resolve(value: Json | undefined, scope: Scope): unknown {
  if (typeof value === 'string') {
    const whole = WHOLE.exec(value);
    if (whole) return readPath(whole[1], scope);
    return value.replace(ANY, (_, p: string) => asText(readPath(p, scope)));
  }
  if (Array.isArray(value)) return value.map((v) => resolve(v, scope));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, scope)]));
  return value;
}

export const isEmpty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

export function passes(c: Condition | undefined, scope: Scope): boolean {
  if (!c) return true;
  const v = readPath(c.value, scope);
  if ('equals' in c) return asText(v) === asText(resolve(c.equals, scope));
  if ('notEquals' in c) return asText(v) !== asText(resolve(c.notEquals, scope));
  if ('greater' in c) return Number(v) > Number(c.greater);
  if ('less' in c) return Number(v) < Number(c.less);
  if ('empty' in c) return isEmpty(v) === c.empty;
  return true;
}

export const lookupsIn = (text: string): string[] => [...text.matchAll(ANY)].map((m) => m[1].trim());

import type { IncomingMessage, ServerResponse } from 'node:http';

export class HttpError extends Error { status: number; code: string; extra?: object; constructor(status: number, code: string, message: string, extra?: object) { super(message); this.status = status; this.code = code; this.extra = extra; } }
export const fail = (status: number, code: string, message: string, extra?: object): never => { throw new HttpError(status, code, message, extra); };

export interface Ctx { req: IncomingMessage; res: ServerResponse; url: URL; params: Record<string, string>; ip: string; json(): Promise<any>; bytes(limit: number): Promise<Buffer> }
export type Handler = (c: Ctx) => Promise<unknown>;

export async function readBytes(req: IncomingMessage, limit: number): Promise<Buffer> {
  const parts: Buffer[] = []; let size = 0;
  for await (const p of req) { size += p.length; if (size > limit) fail(413, 'too-large', `That is larger than ${Math.round(limit / 1024 / 1024)} MB.`); parts.push(p); }
  return Buffer.concat(parts);
}

export class Router {
  private routes: { method: string; parts: string[]; run: Handler }[] = [];
  on(method: string, path: string, run: Handler) { this.routes.push({ method, parts: path.split('/'), run }); return this; }
  find(method: string, path: string): { run: Handler; params: Record<string, string> } | 'method' | undefined {
    const parts = path.split('/'); let seen = false;
    for (const r of this.routes) {
      if (r.parts.length !== parts.length) continue;
      const params: Record<string, string> = {};
      let ok = true;
      for (let i = 0; i < parts.length && ok; i++) {
        if (r.parts[i].startsWith(':')) { try { params[r.parts[i].slice(1)] = decodeURIComponent(parts[i]); } catch { ok = false; } }
        else ok = r.parts[i] === parts[i];
      }
      if (!ok) continue;
      seen = true;
      if (r.method === method) return { run: r.run, params };
    }
    return seen ? 'method' : undefined;
  }
}

/** A simple limit on how often one address may do something. */
export class Limiter {
  private hits = new Map<string, number[]>();
  private max: number; private windowMs: number;
  constructor(max: number, windowMs: number) { this.max = max; this.windowMs = windowMs; }
  allow(key: string): boolean {
    const now = Date.now(), list = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (this.hits.size > 10_000) this.hits.clear();
    if (list.length >= this.max) { this.hits.set(key, list); return false; }
    list.push(now); this.hits.set(key, list); return true;
  }
}

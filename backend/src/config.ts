import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Config { port: number; host: string; databaseUrl?: string; dataDir: string; publicUrl?: string; secret: Buffer; password?: string; trustProxy: boolean; staticDir: string }

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export function readConfig(env = process.env): Config {
  const dataDir = env.PANELARK_DATA_DIR ?? here('../data');
  let secret: Buffer;
  if (env.PANELARK_SECRET) {
    if (env.PANELARK_SECRET.length < 32) throw new Error('PANELARK_SECRET needs at least 32 characters. Make one with: openssl rand -hex 32');
    secret = Buffer.from(env.PANELARK_SECRET);
  } else {
    // On your own computer a secret is made once and kept beside the database.
    if (env.NODE_ENV === 'production') throw new Error('Set PANELARK_SECRET. Make one with: openssl rand -hex 32');
    mkdirSync(dataDir, { recursive: true });
    const file = join(dataDir, 'secret');
    if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o600 });
    secret = Buffer.from(readFileSync(file, 'utf8').trim());
  }
  // Without a password only this computer gets in. A server for other people always needs one.
  const password = env.PANELARK_PASSWORD || undefined, url = env.PANELARK_PUBLIC_URL;
  if (password && password.length < 10) throw new Error('PANELARK_PASSWORD needs at least 10 characters.');
  if (!password && (env.NODE_ENV === 'production' || url)) throw new Error('Set PANELARK_PASSWORD. It opens the editor on a server that other people can reach.');
  return {
    port: Number(env.PORT ?? 8080), host: env.HOST ?? '0.0.0.0', databaseUrl: env.DATABASE_URL || undefined, dataDir,
    publicUrl: env.PANELARK_PUBLIC_URL?.replace(/\/+$/, '') || undefined, secret, password, trustProxy: env.PANELARK_TRUST_PROXY === 'on',
    staticDir: env.PANELARK_STATIC_DIR ?? here('../../frontend/dist'),
  };
}

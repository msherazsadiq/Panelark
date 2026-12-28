import { createCipheriv, createDecipheriv, createHash, createPrivateKey, createPublicKey, generateKeyPairSync, hkdfSync, randomBytes, scrypt, sign, timingSafeEqual, verify } from 'node:crypto';
import type { Envelope, Release } from '@panelark/format';

export const sha256 = (v: string | Uint8Array) => createHash('sha256').update(v).digest('hex');
export const token = (bytes = 24) => randomBytes(bytes).toString('base64url');

/** Private keys are encrypted before they reach the database. */
const boxKey = (secret: Buffer) => Buffer.from(hkdfSync('sha256', secret, 'panelark', 'signing-keys', 32));
export function lock(text: string, secret: Buffer): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', boxKey(secret), iv), body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}
export function unlock(box: string, secret: Buffer): string {
  const b = Buffer.from(box, 'base64'), d = createDecipheriv('aes-256-gcm', boxKey(secret), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}

export function newKeys(secret: Buffer) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const pub = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  return { publicKey: pub, keyId: sha256(Buffer.from(pub, 'base64')).slice(0, 12), privateKey: lock(privateKey.export({ type: 'pkcs8', format: 'pem' }) as string, secret) };
}

/** Signs the exact bytes that are sent. The bytes are never written out again after this. */
export function seal(release: Release, keyId: string, lockedKey: string, secret: Buffer): Envelope {
  const bytes = Buffer.from(JSON.stringify(release), 'utf8');
  return { keyId, payload: bytes.toString('base64'), signature: sign('sha256', bytes, createPrivateKey(unlock(lockedKey, secret))).toString('base64') };
}
export const isGenuine = (e: Envelope, publicKey: string) =>
  verify('sha256', Buffer.from(e.payload, 'base64'), createPublicKey({ key: Buffer.from(publicKey, 'base64'), type: 'spki', format: 'der' }), Buffer.from(e.signature, 'base64'));

const stretch = (password: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(password.normalize('NFKC'), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(password: string) { const salt = randomBytes(16); return `${salt.toString('base64')}:${(await stretch(password, salt)).toString('base64')}`; }
export async function samePassword(password: string, stored: string) { const [salt, hash] = stored.split(':').map((s) => Buffer.from(s, 'base64')); return timingSafeEqual(await stretch(password, salt), hash); }

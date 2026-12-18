import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt) as (
  password: string, salt: Buffer, keylen: number, options: crypto.ScryptOptions,
) => Promise<Buffer>;

const PARAMS = { N: 2 ** 15, r: 8, p: 3 };
const KEY_LENGTH = 64;
const MAXMEM = 64 * 1024 * 1024;

export const MIN_LENGTH = 12;
const MAX_LENGTH = 128;

const COMMON = new Set([
  'password1234', 'password12345', 'password123456', 'passwordpassword', 'p@ssw0rd1234', 'p@ssword1234',
  '123456789012', '1234567890123', '12345678901234', '123123123123', '112233445566', '121212121212',
  'abcdefghijkl', 'abc123abc123', 'qwertyuiop12', 'qwertyuiop123', 'qwerty123456', 'qwertyqwerty',
  'asdfghjkl123', 'zxcvbnm12345', '1q2w3e4r5t6y', '1qaz2wsx3edc', 'iloveyou1234', 'administrator',
  'admin1234567', 'superadmin123', 'welcome12345', 'changeme1234', 'letmein12345', 'trustno11234',
  'indonesia123', 'indonesia1945', 'jakarta12345', 'surabaya1234', 'bismillah123', 'alhamdulillah',
  'rahasia12345', 'katasandi123', 'akucintakamu', 'sayangku1234', 'merdeka17845', 'garudaindonesia',
  'dianmegakurnia', 'ptdianmegakurnia', 'dmksystem123', 'dmk123456789', 'dmkcargo1234', 'cargo1234567',
  'warehouse123', 'accounting123', 'karyawan1234', 'juanda123456',
]);

function encode(salt: Buffer, hash: Buffer) {
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LENGTH, { ...PARAMS, maxmem: MAXMEM });
  return encode(salt, hash);
}

export async function verifyPassword(password: string, stored: string) {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length,
    { N: Number(N), r: Number(r), p: Number(p), maxmem: MAXMEM });
  return crypto.timingSafeEqual(actual, expected);
}

export function needsRehash(stored: string) {
  return !stored.startsWith(`scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$`);
}

let dummyHash: Promise<string> | undefined;

export async function burnVerifyTime(password: string) {
  dummyHash ??= hashPassword(crypto.randomBytes(16).toString('hex'));
  await verifyPassword(password, await dummyHash);
}

export function passwordProblem(password: unknown, username: string): string | null {
  if (typeof password !== 'string' || password.length < MIN_LENGTH) return `minimal ${MIN_LENGTH} karakter`;
  if (password.length > MAX_LENGTH) return `maksimal ${MAX_LENGTH} karakter`;
  const lower = password.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(password)) return 'terlalu umum, mudah ditebak';
  if (username.length >= 3 && lower.includes(username.toLowerCase())) return 'tidak boleh mengandung username';
  return null;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

export function generateTemporaryPassword(length = 16) {
  return Array.from({ length }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
}

import crypto from 'node:crypto';
import type { Response } from 'express';
import { SignJWT, jwtVerify } from 'jose';

const ISSUER = 'dmk-api';
export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_HOURS = 12;
export const IDLE_MINUTES = 60;
const REFRESH_COOKIE = 'dmk_refresh';
const REFRESH_COOKIE_PATH = '/api/v1/auth';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET wajib diisi di .env (minimal 32 karakter acak).');
}
const key = new TextEncoder().encode(secret);

export function signAccessToken(userId: number) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(key);
}

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'], issuer: ISSUER });
  return Number(payload.sub);
}

export function newRefreshToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function readRefreshCookie(header: string | undefined) {
  const m = /(?:^|;\s*)dmk_refresh=([0-9a-f]{64})(?:;|$)/.exec(header || '');
  return m ? m[1] : null;
}

const cookieOptions = { httpOnly: true, secure: true, sameSite: 'strict', path: REFRESH_COOKIE_PATH } as const;

export function setRefreshCookie(res: Response, token: string, expiresAtUtc: string) {
  const maxAge = Math.max(0, Date.parse(expiresAtUtc.replace(' ', 'T') + 'Z') - Date.now());
  res.cookie(REFRESH_COOKIE, token, { ...cookieOptions, maxAge });
}

export function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE, cookieOptions);
}

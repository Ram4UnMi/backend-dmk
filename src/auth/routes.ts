import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import type { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise';
import { pool, withTransaction } from '../config/db';
import { allowedOrigins } from '../config/origins';
import { authLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../routes/resources';
import { ApiError, ok } from '../utils/http';
import { ringkasanIzin } from './izin';
import { auditCtx, catatAudit } from './audit';
import { cakupanPort, portTambahan } from './port';
import { requireAuth } from './middleware';
import { burnVerifyTime, hashPassword, needsRehash, passwordProblem, verifyPassword } from './password';
import {
  ACCESS_TTL_SECONDS, IDLE_MINUTES, REFRESH_TTL_HOURS, clearRefreshCookie, hashToken, newRefreshToken,
  readRefreshCookie, setRefreshCookie, signAccessToken,
} from './token';

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export function fieldError(field: string, message: string) {
  return new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field, message }]);
}

function invalidCredentials() {
  return new ApiError(401, 'INVALID_CREDENTIALS', 'Username atau password salah.');
}

function sessionEnded() {
  return new ApiError(401, 'SESSION_EXPIRED', 'Sesi sudah berakhir. Silakan login kembali.');
}

function checkOrigin(req: Request) {
  const origin = req.get('Origin');
  if (!origin || !allowedOrigins.includes(origin)) {
    throw new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'Permintaan ditolak.');
  }
}

async function issueRefreshToken(
  conn: Pool | PoolConnection, req: Request, userId: number, familyId: string, expiresAt: string | null,
) {
  const token = newRefreshToken();
  const hash = hashToken(token);
  await conn.query(
    `INSERT INTO auth_refresh_token (user_id, family_id, token_hash, klien, ip, user_agent, expires_at)
     VALUES (?, ?, ?, 'WEB', ?, ?, ${expiresAt ? '?' : 'NOW() + INTERVAL ? HOUR'})`,
    [userId, familyId, hash, req.ip, (req.get('User-Agent') || '').slice(0, 255), expiresAt ?? REFRESH_TTL_HOURS]);
  const [rows] = await conn.query<RowDataPacket[]>(
    'SELECT expires_at FROM auth_refresh_token WHERE token_hash = ?', [hash]);
  return { token, expiresAt: rows[0].expires_at as string };
}

export async function revokeUserSessions(conn: Pool | PoolConnection, userId: number, exceptFamilyId?: string) {
  await conn.query(
    `UPDATE auth_refresh_token SET revoked_at = NOW()
      WHERE user_id = ? AND revoked_at IS NULL AND family_id <> ?`, [userId, exceptFamilyId ?? '']);
}

export async function loadMe(userId: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT u.id, u.username, e.nama, u.port_id, u.is_head_office, u.must_change_password,
            r.id AS role_id, r.kode AS role_kode, r.nama AS role_nama
       FROM app_user u
       LEFT JOIN employee e ON e.id = u.employee_id
       LEFT JOIN app_role r ON r.id = u.role_id
      WHERE u.id = ?`, [userId]);
  const u = rows[0];
  const [ports] = await pool.query<RowDataPacket[]>(
    'SELECT id, kode, inisial, nama, zona_waktu FROM port WHERE id IN (?) ORDER BY inisial',
    [await cakupanPort(u.port_id, u.is_head_office, await portTambahan(userId))]);
  return {
    id: u.id,
    username: u.username,
    nama: u.nama,
    port_id: u.port_id,
    is_head_office: Boolean(u.is_head_office),
    must_change_password: Boolean(u.must_change_password),
    role: u.role_id ? { id: u.role_id, kode: u.role_kode, nama: u.role_nama } : null,
    port_akses: ports,
    ...(await ringkasanIzin(u.role_id)),
  };
}

async function sessionPayload(userId: number) {
  return {
    access_token: await signAccessToken(userId),
    token_type: 'Bearer',
    expires_in: ACCESS_TTL_SECONDS,
    user: await loadMe(userId),
  };
}

export const authRouter = express.Router();

authRouter.post('/login', authLimiter, asyncHandler(async (req: Request, res: Response) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || !username) throw fieldError('username', 'wajib diisi');
  if (typeof password !== 'string' || !password) throw fieldError('password', 'wajib diisi');

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, port_id, password_hash, is_aktif, locked_until > NOW() AS terkunci
       FROM app_user WHERE username = ?`, [username]);
  const user = rows[0];
  const catat = (aksi: string) => catatAudit(pool, auditCtx(req), {
    kategori: 'AUTH', aksi, userId: user?.id ?? null, username: username.slice(0, 50), portId: user?.port_id,
  });
  if (!user || !user.is_aktif || user.terkunci) {
    await burnVerifyTime(password);
    await catat(!user ? 'LOGIN_GAGAL' : user.terkunci ? 'LOGIN_TERKUNCI' : 'LOGIN_NONAKTIF');
    throw invalidCredentials();
  }
  if (!(await verifyPassword(password, user.password_hash))) {
    await pool.query(
      `UPDATE app_user SET
         locked_until = IF(failed_login_count + 1 >= ?, NOW() + INTERVAL ? MINUTE, locked_until),
         failed_login_count = IF(failed_login_count + 1 >= ?, 0, failed_login_count + 1)
       WHERE id = ?`, [MAX_FAILED, LOCK_MINUTES, MAX_FAILED, user.id]);
    await catat('LOGIN_GAGAL');
    throw invalidCredentials();
  }

  const rehash = needsRehash(user.password_hash) ? await hashPassword(password) : null;
  await pool.query(
    `UPDATE app_user SET failed_login_count = 0, locked_until = NULL, last_login_at = NOW()
       ${rehash ? ', password_hash = ?' : ''} WHERE id = ?`, rehash ? [rehash, user.id] : [user.id]);
  await catat('LOGIN');
  const refresh = await issueRefreshToken(pool, req, user.id, crypto.randomUUID(), null);
  setRefreshCookie(res, refresh.token, refresh.expiresAt);
  ok(res, await sessionPayload(user.id));
}));

authRouter.post('/refresh', asyncHandler(async (req: Request, res: Response) => {
  checkOrigin(req);
  const token = readRefreshCookie(req.get('Cookie'));
  if (!token) throw sessionEnded();
  const rotated = await withTransaction(async (conn: PoolConnection) => {
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT rt.id, rt.user_id, rt.family_id, rt.expires_at, rt.used_at, rt.revoked_at, u.is_aktif, u.username, u.port_id,
              rt.created_at < NOW() - INTERVAL ? MINUTE AS menganggur,
              rt.expires_at <= NOW() AS kedaluwarsa
         FROM auth_refresh_token rt JOIN app_user u ON u.id = rt.user_id
        WHERE rt.token_hash = ? FOR UPDATE`, [IDLE_MINUTES, hashToken(token)]);
    const row = rows[0];
    if (!row || row.revoked_at) return null;
    if (row.used_at || row.menganggur || row.kedaluwarsa || !row.is_aktif) {
      if (row.used_at) {
        await catatAudit(conn, auditCtx(req), {
          kategori: 'AUTH', aksi: 'REFRESH_DIPAKAI_ULANG', userId: row.user_id, username: row.username, portId: row.port_id,
        });
      }
      await conn.query(
        'UPDATE auth_refresh_token SET revoked_at = NOW() WHERE family_id = ? AND revoked_at IS NULL', [row.family_id]);
      return null;
    }
    await conn.query('UPDATE auth_refresh_token SET used_at = NOW() WHERE id = ?', [row.id]);
    const next = await issueRefreshToken(conn, req, row.user_id, row.family_id, row.expires_at);
    return { userId: row.user_id as number, ...next };
  });
  if (!rotated) {
    clearRefreshCookie(res);
    throw sessionEnded();
  }
  setRefreshCookie(res, rotated.token, rotated.expiresAt);
  ok(res, await sessionPayload(rotated.userId));
}));

authRouter.post('/logout', asyncHandler(async (req: Request, res: Response) => {
  checkOrigin(req);
  const token = readRefreshCookie(req.get('Cookie'));
  if (token) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT rt.family_id, rt.user_id, u.username, u.port_id
         FROM auth_refresh_token rt JOIN app_user u ON u.id = rt.user_id WHERE rt.token_hash = ?`, [hashToken(token)]);
    if (rows.length) {
      await pool.query(
        'UPDATE auth_refresh_token SET revoked_at = NOW() WHERE family_id = ? AND revoked_at IS NULL',
        [rows[0].family_id]);
      await catatAudit(pool, auditCtx(req), {
        kategori: 'AUTH', aksi: 'LOGOUT', userId: rows[0].user_id, username: rows[0].username, portId: rows[0].port_id,
      });
    }
  }
  clearRefreshCookie(res);
  ok(res, { logout: true });
}));

authRouter.get('/me', requireAuth, asyncHandler(async (req: Request, res: Response) => {
  ok(res, await loadMe(req.user!.id));
}));

authRouter.post('/ganti-password', requireAuth, asyncHandler(async (req: Request, res: Response) => {
  const { password_lama: lama, password_baru: baru } = req.body || {};
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT username, password_hash FROM app_user WHERE id = ?', [req.user!.id]);
  const user = rows[0];
  if (typeof lama !== 'string' || !(await verifyPassword(lama, user.password_hash))) {
    throw fieldError('password_lama', 'password lama salah');
  }
  const problem = passwordProblem(baru, user.username) ?? (baru === lama ? 'tidak boleh sama dengan password lama' : null);
  if (problem) throw fieldError('password_baru', problem);

  const token = readRefreshCookie(req.get('Cookie'));
  const [current] = token
    ? await pool.query<RowDataPacket[]>('SELECT family_id FROM auth_refresh_token WHERE token_hash = ?', [hashToken(token)])
    : [[]];
  const hash = await hashPassword(baru);
  await withTransaction(async (conn: PoolConnection) => {
    await conn.query(
      `UPDATE app_user SET password_hash = ?, password_changed_at = NOW(), must_change_password = 0,
              updated_at = NOW() WHERE id = ?`, [hash, req.user!.id]);
    await revokeUserSessions(conn, req.user!.id, current[0]?.family_id);
    await catatAudit(conn, auditCtx(req), { kategori: 'AUTH', aksi: 'GANTI_PASSWORD', tabel: 'app_user', recordId: req.user!.id, portId: req.user!.port_id });
  });
  ok(res, { berhasil: true });
}));

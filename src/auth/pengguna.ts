import express from 'express';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, withTransaction } from '../config/db';
import resources from '../config/resources';
import { asyncHandler } from '../routes/resources';
import { izinkan } from './izin';
import { ApiError, ok } from '../utils/http';
import { pickFields } from '../utils/query';
import { generateTemporaryPassword, hashPassword } from './password';
import { type AuditCtx, auditCtx, catatAudit } from './audit';
import { cakupanPort, cekRujukan, diLuarCakupan, portAkses } from './port';
import { fieldError, revokeUserSessions } from './routes';

const appUser = resources.find((r) => r.table === 'app_user');
const USERNAME = /^[A-Za-z0-9._-]{3,50}$/;
const COLUMNS = `id, username, employee_id, role_id, port_id, is_head_office, is_aktif, must_change_password,
  failed_login_count, locked_until, last_login_at, password_changed_at, created_at, updated_at`;

function pick(body: unknown, keys: string[]) {
  const data = pickFields(appUser, body ?? {}, { partial: true }) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(data).filter(([k]) => keys.includes(k)));
}

async function fetchUser(conn: Pool | PoolConnection, id: number) {
  const [rows] = await conn.query<RowDataPacket[]>(`SELECT ${COLUMNS} FROM app_user WHERE id = ?`, [id]);
  if (!rows.length) throw new ApiError(404, 'NOT_FOUND', `Pengguna dengan id ${id} tidak ditemukan.`);
  const [akses] = await conn.query<RowDataPacket[]>(
    'SELECT port_id FROM user_port_access WHERE user_id = ? ORDER BY port_id', [id]);
  return { ...rows[0], port_akses: akses.map((r) => Number(r.port_id)) } as RowDataPacket;
}

function bacaTambahan(body: unknown): number[] | undefined {
  const nilai = (body as Record<string, unknown> | null)?.port_akses;
  if (nilai === undefined) return undefined;
  if (!Array.isArray(nilai) || !nilai.every((p) => Number.isInteger(p) && p > 0)) {
    throw fieldError('port_akses', 'harus berupa daftar id port');
  }
  return [...new Set(nilai as number[])];
}

async function cekTarget(akses: number[], portId: unknown, kepalaKantor: unknown, tambahan: number[]) {
  if (!akses.includes(Number(portId))) throw diLuarCakupan('port_id');
  if (tambahan.some((p) => !akses.includes(p))) throw diLuarCakupan('port_akses');
  const cakupan = await cakupanPort(portId, kepalaKantor, tambahan);
  if (cakupan.some((p) => !akses.includes(p))) throw diLuarCakupan('is_head_office');
}

async function cekBolehKelola(akses: number[] | null, user: RowDataPacket) {
  if (!akses) return;
  if (!akses.includes(Number(user.port_id))) {
    throw new ApiError(404, 'NOT_FOUND', `Pengguna dengan id ${user.id} tidak ditemukan.`);
  }
  const cakupan = await cakupanPort(user.port_id, user.is_head_office, user.port_akses);
  if (cakupan.some((p) => !akses.includes(p))) {
    throw new ApiError(403, 'FORBIDDEN', 'Cakupan port pengguna ini lebih luas dari cakupan Anda.');
  }
}

async function simpanTambahan(conn: PoolConnection, userId: number, tambahan: number[]) {
  await conn.query('DELETE FROM user_port_access WHERE user_id = ?', [userId]);
  if (tambahan.length) {
    await conn.query('INSERT INTO user_port_access (user_id, port_id) VALUES ?', [tambahan.map((p) => [userId, p])]);
  }
}

function parseId(raw: string) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new ApiError(404, 'NOT_FOUND', `Pengguna dengan id ${raw} tidak ditemukan.`);
  return id;
}

export async function createUser(body: unknown, akses: number[] | null, ctx: AuditCtx) {
  const data = pick(body, ['username', 'port_id', 'role_id', 'employee_id', 'is_head_office']);
  const tambahan = bacaTambahan(body) ?? [];
  if (typeof data.username !== 'string' || !USERNAME.test(data.username)) {
    throw fieldError('username', '3–50 karakter: huruf, angka, titik, minus, atau garis bawah');
  }
  if (data.port_id === undefined || data.port_id === null) throw fieldError('port_id', 'wajib diisi');
  if (akses) {
    await cekTarget(akses, data.port_id, data.is_head_office, tambahan);
    await cekRujukan('app_user', data, akses);
  }
  const password = generateTemporaryPassword();
  const hash = await hashPassword(password);
  const cols = Object.keys(data);
  const pengguna = await withTransaction(async (conn: PoolConnection) => {
    const [result] = await conn.query<ResultSetHeader>(
      `INSERT INTO app_user (${cols.map((c) => `\`${c}\``).join(', ')}, password_hash, must_change_password)
       VALUES (${cols.map(() => '?').join(', ')}, ?, 1)`,
      [...cols.map((c) => data[c]), hash]);
    await simpanTambahan(conn, result.insertId, tambahan);
    const u = await fetchUser(conn, result.insertId);
    await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'TAMBAH', tabel: 'app_user', recordId: u.id, portId: u.port_id, sesudah: u });
    return u;
  });
  return { pengguna, password_sementara: password };
}

export async function resetPassword(id: number, akses: number[] | null, ctx: AuditCtx) {
  const password = generateTemporaryPassword();
  const hash = await hashPassword(password);
  await withTransaction(async (conn: PoolConnection) => {
    const u = await fetchUser(conn, id);
    await cekBolehKelola(akses, u);
    await conn.query(
      `UPDATE app_user SET password_hash = ?, must_change_password = 1, failed_login_count = 0,
              locked_until = NULL, password_changed_at = NOW(), updated_at = NOW() WHERE id = ?`, [hash, id]);
    await revokeUserSessions(conn, id);
    await catatAudit(conn, ctx, { kategori: 'AUTH', aksi: 'RESET_PASSWORD', tabel: 'app_user', recordId: id, portId: u.port_id });
  });
  return { password_sementara: password };
}

export async function updateUser(id: number, body: unknown, actorId: number, akses: number[], ctx: AuditCtx) {
  const data = pick(body, ['port_id', 'role_id', 'employee_id', 'is_head_office', 'is_aktif']);
  const tambahan = bacaTambahan(body);
  if (id === actorId) {
    for (const field of ['role_id', 'is_aktif', 'port_id', 'is_head_office']) {
      if (field in data) throw fieldError(field, 'tidak bisa diubah untuk akun sendiri');
    }
    if (tambahan) throw fieldError('port_akses', 'tidak bisa diubah untuk akun sendiri');
  }
  const cols = Object.keys(data);
  if (!cols.length && !tambahan) throw new ApiError(422, 'VALIDATION_ERROR', 'Tidak ada field yang dikirim.');
  return withTransaction(async (conn: PoolConnection) => {
    const lama = await fetchUser(conn, id);
    await cekBolehKelola(akses, lama);
    await cekTarget(akses, data.port_id ?? lama.port_id,
      'is_head_office' in data ? data.is_head_office : lama.is_head_office, tambahan ?? lama.port_akses);
    await cekRujukan('app_user', data, akses);
    await conn.query(
      `UPDATE app_user SET ${[...cols.map((c) => `\`${c}\` = ?`), 'updated_at = NOW()'].join(', ')} WHERE id = ?`,
      [...cols.map((c) => data[c]), id]);
    if (tambahan) await simpanTambahan(conn, id, tambahan);
    if (data.is_aktif === 0) await revokeUserSessions(conn, id);
    const baru = await fetchUser(conn, id);
    await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'UBAH', tabel: 'app_user', recordId: id, portId: baru.port_id, sebelum: lama, sesudah: baru });
    return baru;
  });
}

export async function buatAdmin(username: string, portInisial: string) {
  const [ports] = await pool.query<RowDataPacket[]>('SELECT id FROM port WHERE inisial = ?', [portInisial]);
  if (!ports.length) throw new Error(`Port dengan inisial ${portInisial} tidak ditemukan.`);
  const [roles] = await pool.query<RowDataPacket[]>("SELECT id FROM app_role WHERE kode = 'ADMIN'");
  if (!roles.length) throw new Error('Role ADMIN tidak ada — impor data awal terlebih dahulu.');
  return createUser({ username, port_id: ports[0].id, role_id: roles[0].id, is_head_office: true }, null,
    { userId: null, username: 'buat-admin', ip: null, requestId: null });
}

export const penggunaRouter = express.Router();

penggunaRouter.post('/', izinkan('SYS.PENGGUNA', 'ADD'), asyncHandler(async (req: express.Request, res: express.Response) => {
  ok(res, await createUser(req.body, await portAkses(req), auditCtx(req)), 201);
}));

penggunaRouter.post('/:id/reset-password', izinkan('SYS.PENGGUNA', 'EDIT'), asyncHandler(async (req: express.Request, res: express.Response) => {
  ok(res, await resetPassword(parseId(req.params.id), await portAkses(req), auditCtx(req)));
}));

penggunaRouter.patch('/:id', izinkan('SYS.PENGGUNA', 'EDIT'), asyncHandler(async (req: express.Request, res: express.Response) => {
  ok(res, await updateUser(parseId(req.params.id), req.body, req.user!.id, await portAkses(req), auditCtx(req)));
}));

import express from 'express';
import type { Request, Response } from 'express';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { pool, withTransaction } from '../config/db';
import { asyncHandler } from '../routes/resources';
import { ApiError, ok } from '../utils/http';
import { izinkan } from './izin';
import { auditCtx, catatAudit } from './audit';
import { fieldError } from './routes';

async function ambilRole(raw: unknown) {
  const id = Number(raw);
  const [rows] = Number.isInteger(id) && id > 0
    ? await pool.query<RowDataPacket[]>('SELECT id, kode, nama, is_aktif FROM app_role WHERE id = ?', [id])
    : [[]];
  if (!rows.length) throw new ApiError(404, 'NOT_FOUND', `Role dengan id ${String(raw)} tidak ditemukan.`);
  return rows[0];
}

async function menuDenganAksi() {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT m.id, m.kode, ma.aksi_kode FROM menu m JOIN menu_aksi ma ON ma.menu_id = m.id`);
  const byKode = new Map<string, { id: number; aksi: Set<string> }>();
  for (const r of rows) {
    if (!byKode.has(r.kode)) byKode.set(r.kode, { id: r.id, aksi: new Set() });
    byKode.get(r.kode)!.aksi.add(r.aksi_kode);
  }
  return byKode;
}

export const hakAksesRouter = express.Router();

hakAksesRouter.get('/matriks', izinkan('SYS.ROLE', 'VIEW'), asyncHandler(async (req: Request, res: Response) => {
  const role = await ambilRole(req.query.role_id);
  const [menus] = await pool.query<RowDataPacket[]>(
    'SELECT id, kode, nama, parent_id, modul, urutan FROM menu ORDER BY urutan, id');
  const [aksi] = await pool.query<RowDataPacket[]>(
    `SELECT ma.menu_id, a.kode, a.nama, rp.role_id IS NOT NULL AS diizinkan
       FROM menu_aksi ma
       JOIN aksi a ON a.kode = ma.aksi_kode
       LEFT JOIN role_permission rp ON rp.role_id = ? AND rp.menu_id = ma.menu_id AND rp.aksi_kode = ma.aksi_kode
      ORDER BY a.urutan`, [role.id]);
  const kodeById = new Map(menus.map((m) => [m.id, m.kode]));
  ok(res, {
    role,
    menu: menus.map((m) => ({
      kode: m.kode,
      nama: m.nama,
      induk: kodeById.get(m.parent_id) ?? null,
      modul: m.modul,
      urutan: m.urutan,
      aksi: aksi.filter((a) => a.menu_id === m.id)
        .map((a) => ({ kode: a.kode, nama: a.nama, diizinkan: Boolean(a.diizinkan) })),
    })),
  });
}));

hakAksesRouter.put('/role/:id', izinkan('SYS.ROLE', 'EDIT'), asyncHandler(async (req: Request, res: Response) => {
  const role = await ambilRole(req.params.id);
  if (role.id === req.user!.role_id) throw fieldError('role_id', 'tidak bisa mengubah hak akses role sendiri');
  const izin = (req.body || {}).izin;
  if (!izin || typeof izin !== 'object' || Array.isArray(izin)) {
    throw fieldError('izin', 'wajib berupa objek { "<kode menu>": ["VIEW", ...] }');
  }
  const tersedia = await menuDenganAksi();
  const errors: { field: string; message: string }[] = [];
  const pasangan: [number, number, string][] = [];
  for (const [kode, daftar] of Object.entries(izin as Record<string, unknown>)) {
    const field = `izin.${kode}`;
    const menu = tersedia.get(kode);
    if (!menu) { errors.push({ field, message: 'menu tidak dikenal atau tidak punya aksi' }); continue; }
    if (!Array.isArray(daftar)) { errors.push({ field, message: 'harus berupa daftar aksi' }); continue; }
    const unik = [...new Set(daftar.map(String))];
    for (const aksi of unik) {
      if (!menu.aksi.has(aksi)) errors.push({ field, message: `aksi ${aksi} tidak tersedia untuk menu ini` });
    }
    if (unik.length && !unik.includes('VIEW')) errors.push({ field, message: 'harus menyertakan VIEW' });
    for (const aksi of unik) if (menu.aksi.has(aksi)) pasangan.push([role.id, menu.id, aksi]);
  }
  if (errors.length) throw new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', errors);

  const izinRole = async (conn: PoolConnection) => (await conn.query<RowDataPacket[]>(
    `SELECT m.kode, rp.aksi_kode FROM role_permission rp JOIN menu m ON m.id = rp.menu_id
      WHERE rp.role_id = ? ORDER BY m.kode, rp.aksi_kode`, [role.id]))[0].map((r) => `${r.kode}:${r.aksi_kode}`);
  await withTransaction(async (conn: PoolConnection) => {
    const sebelum = await izinRole(conn);
    await conn.query('DELETE FROM role_permission WHERE role_id = ?', [role.id]);
    if (pasangan.length) {
      await conn.query('INSERT INTO role_permission (role_id, menu_id, aksi_kode) VALUES ?', [pasangan]);
    }
    await catatAudit(conn, auditCtx(req), {
      kategori: 'DATA', aksi: 'UBAH', tabel: 'role_permission', recordId: role.id, sebelum, sesudah: await izinRole(conn),
    });
  });
  ok(res, { role, jumlah_izin: pasangan.length });
}));

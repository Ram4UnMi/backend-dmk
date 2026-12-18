import type { NextFunction, Request, Response } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { AKSES_RESOURCE } from '../config/akses';
import { pool } from '../config/db';
import { ApiError } from '../utils/http';
import { klausaPort, portAkses } from './port';

export type Izin = Map<string, Set<string>>;
export type Scope = { clause: string; params: unknown[]; kolom?: string; nilai?: string[]; akses: number[] };

const AKSI_METHOD: Record<string, string> = {
  GET: 'VIEW', HEAD: 'VIEW', POST: 'ADD', PUT: 'EDIT', PATCH: 'EDIT', DELETE: 'DELETE',
};

export function ditolak() {
  return new ApiError(403, 'FORBIDDEN', 'Anda tidak punya izin untuk aksi ini.');
}

export async function muatIzin(roleId: number | null): Promise<Izin> {
  const izin: Izin = new Map();
  if (!roleId) return izin;
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT m.kode, rp.aksi_kode FROM role_permission rp
       JOIN app_role r ON r.id = rp.role_id
       JOIN menu m ON m.id = rp.menu_id
       JOIN aksi a ON a.kode = rp.aksi_kode
      WHERE rp.role_id = ? AND r.is_aktif = 1 AND m.is_aktif = 1
      ORDER BY m.urutan, m.id, a.urutan`, [roleId]);
  for (const row of rows) {
    if (!izin.has(row.kode)) izin.set(row.kode, new Set());
    izin.get(row.kode)!.add(row.aksi_kode);
  }
  return izin;
}

async function izinUser(req: Request) {
  req.izin ??= await muatIzin(req.user!.role_id);
  return req.izin;
}

function punya(izin: Izin, menu: string | string[], aksi: string) {
  return ([] as string[]).concat(menu).some((m) => izin.get(m)?.has(aksi));
}

export function izinkan(menu: string, aksi: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    izinUser(req).then((izin) => next(punya(izin, menu, aksi) ? undefined : ditolak()), next);
  };
}

export function tolakSemua(req: Request, res: Response, next: NextFunction) {
  next(ditolak());
}

export async function scopeResource(req: Request, table: string, aksi = AKSI_METHOD[req.method] ?? 'VIEW'): Promise<Scope> {
  const peta = AKSES_RESOURCE[table];
  if (!peta) throw ditolak();
  const izin = await izinUser(req);
  const parts: string[] = [];
  const params: unknown[] = [];
  let pembeda = {};
  if ('kolom' in peta) {
    const nilai = Object.entries(peta.menu).filter(([, menu]) => punya(izin, menu, aksi)).map(([v]) => v);
    if (!nilai.length) throw ditolak();
    parts.push(`\`${peta.kolom}\` IN (?)`);
    params.push(nilai);
    pembeda = { kolom: peta.kolom, nilai };
  } else if (!punya(izin, peta.menu, aksi)) throw ditolak();
  const akses = await portAkses(req);
  const klausa = table === 'port' && aksi === 'VIEW' ? null : klausaPort(table);
  if (klausa) {
    parts.push(klausa);
    params.push(akses);
  }
  return { clause: parts.join(' AND ') || 'TRUE', params, ...pembeda, akses };
}

export async function ringkasanIzin(roleId: number | null) {
  const izin = await muatIzin(roleId);
  const [menus] = await pool.query<RowDataPacket[]>(
    'SELECT id, kode, nama, parent_id, modul, urutan FROM menu WHERE is_aktif = 1 ORDER BY urutan, id');
  const byId = new Map(menus.map((m) => [m.id, m]));
  const terlihat = new Set<number>();
  for (const m of menus) {
    if (!izin.get(m.kode)?.has('VIEW')) continue;
    for (let cur = m; cur && !terlihat.has(cur.id); cur = byId.get(cur.parent_id)!) terlihat.add(cur.id);
  }
  return {
    izin: Object.fromEntries([...izin].map(([menu, aksi]) => [menu, [...aksi]])),
    menu: menus.filter((m) => terlihat.has(m.id)).map((m) => ({
      kode: m.kode, nama: m.nama, induk: byId.get(m.parent_id)?.kode ?? null, modul: m.modul, urutan: m.urutan,
    })),
  };
}

import type { Request } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import resources from '../config/resources';
import { ApiError } from '../utils/http';

type Res = {
  table: string;
  pk: string | string[] | null;
  fields: { name: string; fk?: string }[];
  children?: { key: string; table: string; fk: string }[];
};

const byTable = new Map((resources as unknown as Res[]).map((r) => [r.table, r]));

const LEWAT_KARYAWAN = 'employee_id IN (SELECT id FROM employee WHERE port_id IN (?))';
const LEWAT: Record<string, string> = {
  shift_roster: LEWAT_KARYAWAN,
  approval_request: LEWAT_KARYAWAN,
};

const PORT_BAWAH = `WITH RECURSIVE bawah AS (
    SELECT id FROM port WHERE id = ?
    UNION SELECT p.id FROM port p JOIN bawah b ON p.head_office_id = b.id)`;

export function punyaPort(table: string) {
  return Boolean(byTable.get(table)?.fields.some((f) => f.name === 'port_id'));
}

export function klausaPort(table: string) {
  if (table === 'port') return '`id` IN (?)';
  if (punyaPort(table)) return '`port_id` IN (?)';
  return LEWAT[table] ?? null;
}

export async function cakupanPort(portId: unknown, kepalaKantor: unknown, tambahan: unknown[] = []) {
  let ids = [Number(portId)];
  if (Number(kepalaKantor)) {
    const [rows] = await pool.query<RowDataPacket[]>(`${PORT_BAWAH} SELECT id FROM bawah`, [portId]);
    ids = rows.map((r) => Number(r.id));
  }
  return [...new Set([...ids, ...tambahan.map(Number)])];
}

export async function portTambahan(userId: number) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT port_id FROM user_port_access WHERE user_id = ?', [userId]);
  return rows.map((r) => Number(r.port_id));
}

export async function portAkses(req: Request) {
  const u = req.user!;
  req.portAkses ??= await cakupanPort(u.port_id, u.is_head_office, await portTambahan(u.id));
  return req.portAkses;
}

export function diLuarCakupan(field: string, message = 'di luar cakupan port Anda') {
  return new ApiError(403, 'FORBIDDEN', 'Di luar cakupan port Anda.', [{ field, message }]);
}

export async function cekRujukan(table: string, body: unknown, akses: number[], path = '', fkInduk?: string) {
  const res = byTable.get(table);
  if (!res || !body || typeof body !== 'object') return;
  const row = body as Record<string, unknown>;
  for (const f of res.fields) {
    const nilai = row[f.name];
    if (!f.fk || f.name === fkInduk || nilai === undefined || nilai === null || nilai === '') continue;
    const klausa = klausaPort(f.fk);
    const pk = byTable.get(f.fk)?.pk;
    if (!klausa || typeof pk !== 'string') continue;
    const [ada] = await pool.query<RowDataPacket[]>(
      `SELECT 1 FROM \`${f.fk}\` WHERE \`${pk}\` = ? AND ${klausa}`, [nilai, akses]);
    if (ada.length) continue;
    if (f.fk === 'port') throw diLuarCakupan(path + f.name);
    throw new ApiError(422, 'FK_NOT_FOUND', 'Data yang dirujuk tidak ditemukan.',
      [{ field: path + f.name, message: 'data yang dirujuk tidak ditemukan' }]);
  }
  for (const c of res.children ?? []) {
    const items = row[c.key];
    if (!Array.isArray(items)) continue;
    for (const [i, item] of items.entries()) await cekRujukan(c.table, item, akses, `${path}${c.key}.${i}.`, c.fk);
  }
}

export async function cekPortInduk(id: string | null, body: unknown, akses: number[]) {
  const row = (body ?? {}) as Record<string, unknown>;
  const baru = row.head_office_id;
  if (id === null) {
    if (baru === undefined || baru === null) {
      throw diLuarCakupan('head_office_id', 'port baru wajib berada di bawah port dalam cakupan Anda');
    }
    return;
  }
  if (!akses.includes(Number(id))) throw new ApiError(404, 'NOT_FOUND', `Data port dengan id ${id} tidak ditemukan.`);
  if (!('head_office_id' in row)) return;
  if (baru === null) {
    const [lama] = await pool.query<RowDataPacket[]>('SELECT head_office_id FROM port WHERE id = ?', [id]);
    if (lama[0]?.head_office_id != null) {
      throw diLuarCakupan('head_office_id', 'port akar hanya bisa dibuat lewat data awal');
    }
    return;
  }
  const [lingkar] = await pool.query<RowDataPacket[]>(`${PORT_BAWAH} SELECT 1 FROM bawah WHERE id = ?`, [id, baru]);
  if (lingkar.length) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Hirarki port tidak valid.',
      [{ field: 'head_office_id', message: 'membentuk lingkaran hirarki port' }]);
  }
}

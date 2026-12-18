import express from 'express';
import type { Request, Response } from 'express';
import type { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { okList } from '../utils/http';
import { izinkan } from './izin';
import { portAkses } from './port';

export type AuditCtx = { userId: number | null; username: string | null; ip: string | null; requestId: string | null };

export type Kejadian = {
  kategori: 'DATA' | 'AUTH';
  aksi: string;
  tabel?: string;
  recordId?: unknown;
  portId?: unknown;
  sebelum?: unknown;
  sesudah?: unknown;
  userId?: number | null;
  username?: string | null;
};

export function auditCtx(req: Request): AuditCtx {
  return { userId: req.user?.id ?? null, username: req.user?.username ?? null, ip: req.ip ?? null, requestId: req.id ?? null };
}

const json = (v: unknown) => (v === undefined || v === null ? null : JSON.stringify(v));

export async function catatAudit(conn: Pool | PoolConnection, ctx: AuditCtx, k: Kejadian) {
  await conn.query(
    `INSERT INTO audit_log (kategori, aksi, user_id, username, port_id, tabel, record_id, sebelum, sesudah, request_id, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [k.kategori, k.aksi, k.userId !== undefined ? k.userId : ctx.userId,
      k.username !== undefined ? k.username : ctx.username, k.portId ?? null, k.tabel ?? null,
      k.recordId == null ? null : String(k.recordId), json(k.sebelum), json(k.sesudah), ctx.requestId, ctx.ip]);
}

const FILTER = ['kategori', 'aksi', 'tabel', 'record_id', 'user_id'];

export const auditRouter = express.Router();

auditRouter.get('/', izinkan('SYS.AUDIT_LOG', 'VIEW'), (req: Request, res: Response, next: express.NextFunction) => {
  bacaAudit(req, res).catch(next);
});

async function bacaAudit(req: Request, res: Response) {
  const where = ['(port_id IN (?) OR port_id IS NULL)'];
  const params: unknown[] = [await portAkses(req)];
  for (const f of FILTER) {
    if (typeof req.query[f] === 'string') {
      where.push(`\`${f}\` = ?`);
      params.push(req.query[f]);
    }
  }
  if (typeof req.query.dari === 'string') { where.push('waktu >= ?'); params.push(req.query.dari); }
  if (typeof req.query.sampai === 'string') { where.push('waktu < ?'); params.push(req.query.sampai); }
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const sql = ` FROM audit_log WHERE ${where.join(' AND ')}`;
  const [hitung] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total${sql}`, params);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT *${sql} ORDER BY waktu DESC, id DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
  const total = Number(hitung[0].total);
  okList(res, rows, { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

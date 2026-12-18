import type { NextFunction, Request, Response } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { ApiError } from '../utils/http';
import { verifyAccessToken } from './token';

export interface AuthUser {
  id: number;
  username: string;
  role_id: number | null;
  port_id: number;
  is_head_office: boolean;
  must_change_password: boolean;
}

const ALLOWED_BEFORE_PASSWORD_CHANGE = new Set(['/api/v1/auth/me', '/api/v1/auth/ganti-password']);

function sessionInvalid() {
  return new ApiError(401, 'UNAUTHENTICATED', 'Sesi tidak valid atau sudah berakhir. Silakan login.');
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const m = /^Bearer (\S+)$/.exec(req.get('Authorization') || '');
    if (!m) throw new ApiError(401, 'UNAUTHENTICATED', 'Silakan login terlebih dahulu.');
    let userId: number;
    try {
      userId = await verifyAccessToken(m[1]);
    } catch {
      throw sessionInvalid();
    }
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, username, role_id, port_id, is_head_office, is_aktif, must_change_password
         FROM app_user WHERE id = ?`, [userId]);
    const user = rows[0];
    if (!user || !user.is_aktif) throw sessionInvalid();
    req.user = {
      id: user.id,
      username: user.username,
      role_id: user.role_id,
      port_id: user.port_id,
      is_head_office: Boolean(user.is_head_office),
      must_change_password: Boolean(user.must_change_password),
    };
    if (req.user.must_change_password && !ALLOWED_BEFORE_PASSWORD_CHANGE.has(req.originalUrl.split('?')[0])) {
      throw new ApiError(403, 'PASSWORD_CHANGE_REQUIRED', 'Ganti password sementara terlebih dahulu.');
    }
    next();
  } catch (err) {
    next(err);
  }
}

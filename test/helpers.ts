import 'dotenv/config';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Express } from 'express';
import mysql from 'mysql2/promise';
import type { Pool, ResultSetHeader } from 'mysql2/promise';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'dmk_erp_test';
process.env.JWT_SECRET ||= 'rahasia-khusus-tes-'.padEnd(64, 'x');
const dbName = process.env.DB_NAME;
assert.match(dbName, /_test$/, 'Tes hanya boleh memakai database berakhiran _test');

export const ORIGIN = 'http://localhost:5173';
export const ADMIN = { username: 'admin.tes', password: 'Admin-Tes-Kuat-2026' };

async function resetDatabase() {
  const file = path.join(__dirname, '..', 'database', 'dmk_erp_mysql.sql');
  const schema = (await readFile(file, 'utf8')).replace(/^CREATE DATABASE[^;]*;\s*USE \w+;/m, '');
  assert.doesNotMatch(schema, /^\s*USE /m);
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });
  await conn.query(`DROP DATABASE IF EXISTS \`${dbName}\`; CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4; USE \`${dbName}\`;`);
  await conn.query(schema);
  await conn.end();
}

export function authed(app: Express, token: string) {
  const agent = request(app);
  const auth = { Authorization: `Bearer ${token}` };
  return {
    get: (url: string) => agent.get(url).set(auth),
    post: (url: string) => agent.post(url).set(auth),
    put: (url: string) => agent.put(url).set(auth),
    patch: (url: string) => agent.patch(url).set(auth),
    delete: (url: string) => agent.delete(url).set(auth),
  };
}

export type Api = ReturnType<typeof authed>;

export async function startApp() {
  await resetDatabase();
  const app: Express = (await import('../src/app.js')).default;
  const { pool }: { pool: Pool } = await import('../src/config/db.js');
  const { hashPassword } = await import('../src/auth/password.js');
  const [port] = await pool.query<ResultSetHeader>(
    "INSERT INTO port (kode, inisial, kategori, nama) VALUES ('PR-ADM', 'ADM01', 'CENTER', 'PORT ADMIN TES')");
  const [user] = await pool.query<ResultSetHeader>(
    `INSERT INTO app_user (username, password_hash, port_id, is_head_office, role_id)
     SELECT ?, ?, ?, 1, id FROM app_role WHERE kode = 'ADMIN'`,
    [ADMIN.username, await hashPassword(ADMIN.password), port.insertId]);
  const login = await request(app).post('/api/v1/auth/login').send(ADMIN);
  assert.equal(login.status, 200, JSON.stringify(login.body));
  return {
    app,
    pool,
    api: authed(app, login.body.data.access_token),
    adminId: user.insertId,
    adminPortId: port.insertId,
  };
}

export function isRecentUtc(value: string) {
  return Math.abs(Date.parse(value.replace(' ', 'T') + 'Z') - Date.now()) < 120_000;
}

export function refreshCookie(res: request.Response) {
  const raw = ([] as string[]).concat(res.headers['set-cookie'] ?? []).find((c) => c.startsWith('dmk_refresh='));
  return raw ? raw.split(';')[0] : undefined;
}

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
exports.fieldError = fieldError;
exports.revokeUserSessions = revokeUserSessions;
exports.loadMe = loadMe;
const node_crypto_1 = __importDefault(require("node:crypto"));
const express_1 = __importDefault(require("express"));
const db_1 = require("../config/db");
const origins_1 = require("../config/origins");
const rateLimit_1 = require("../middleware/rateLimit");
const resources_1 = require("../routes/resources");
const http_1 = require("../utils/http");
const izin_1 = require("./izin");
const audit_1 = require("./audit");
const port_1 = require("./port");
const middleware_1 = require("./middleware");
const password_1 = require("./password");
const token_1 = require("./token");
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
function fieldError(field, message) {
    return new http_1.ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field, message }]);
}
function invalidCredentials() {
    return new http_1.ApiError(401, 'INVALID_CREDENTIALS', 'Username atau password salah.');
}
function sessionEnded() {
    return new http_1.ApiError(401, 'SESSION_EXPIRED', 'Sesi sudah berakhir. Silakan login kembali.');
}
function checkOrigin(req) {
    const origin = req.get('Origin');
    if (!origin || !origins_1.allowedOrigins.includes(origin)) {
        throw new http_1.ApiError(403, 'ORIGIN_NOT_ALLOWED', 'Permintaan ditolak.');
    }
}
async function issueRefreshToken(conn, req, userId, familyId, expiresAt) {
    const token = (0, token_1.newRefreshToken)();
    const hash = (0, token_1.hashToken)(token);
    await conn.query(`INSERT INTO auth_refresh_token (user_id, family_id, token_hash, klien, ip, user_agent, expires_at)
     VALUES (?, ?, ?, 'WEB', ?, ?, ${expiresAt ? '?' : 'NOW() + INTERVAL ? HOUR'})`, [userId, familyId, hash, req.ip, (req.get('User-Agent') || '').slice(0, 255), expiresAt ?? token_1.REFRESH_TTL_HOURS]);
    const [rows] = await conn.query('SELECT expires_at FROM auth_refresh_token WHERE token_hash = ?', [hash]);
    return { token, expiresAt: rows[0].expires_at };
}
async function revokeUserSessions(conn, userId, exceptFamilyId) {
    await conn.query(`UPDATE auth_refresh_token SET revoked_at = NOW()
      WHERE user_id = ? AND revoked_at IS NULL AND family_id <> ?`, [userId, exceptFamilyId ?? '']);
}
async function loadMe(userId) {
    const [rows] = await db_1.pool.query(`SELECT u.id, u.username, e.nama, u.port_id, u.is_head_office, u.must_change_password,
            r.id AS role_id, r.kode AS role_kode, r.nama AS role_nama
       FROM app_user u
       LEFT JOIN employee e ON e.id = u.employee_id
       LEFT JOIN app_role r ON r.id = u.role_id
      WHERE u.id = ?`, [userId]);
    const u = rows[0];
    const [ports] = await db_1.pool.query('SELECT id, kode, inisial, nama, zona_waktu FROM port WHERE id IN (?) ORDER BY inisial', [await (0, port_1.cakupanPort)(u.port_id, u.is_head_office, await (0, port_1.portTambahan)(userId))]);
    return {
        id: u.id,
        username: u.username,
        nama: u.nama,
        port_id: u.port_id,
        is_head_office: Boolean(u.is_head_office),
        must_change_password: Boolean(u.must_change_password),
        role: u.role_id ? { id: u.role_id, kode: u.role_kode, nama: u.role_nama } : null,
        port_akses: ports,
        ...(await (0, izin_1.ringkasanIzin)(u.role_id)),
    };
}
async function sessionPayload(userId) {
    return {
        access_token: await (0, token_1.signAccessToken)(userId),
        token_type: 'Bearer',
        expires_in: token_1.ACCESS_TTL_SECONDS,
        user: await loadMe(userId),
    };
}
exports.authRouter = express_1.default.Router();
exports.authRouter.post('/login', rateLimit_1.authLimiter, (0, resources_1.asyncHandler)(async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || !username)
        throw fieldError('username', 'wajib diisi');
    if (typeof password !== 'string' || !password)
        throw fieldError('password', 'wajib diisi');
    const [rows] = await db_1.pool.query(`SELECT id, port_id, password_hash, is_aktif, locked_until > NOW() AS terkunci
       FROM app_user WHERE username = ?`, [username]);
    const user = rows[0];
    const catat = (aksi) => (0, audit_1.catatAudit)(db_1.pool, (0, audit_1.auditCtx)(req), {
        kategori: 'AUTH', aksi, userId: user?.id ?? null, username: username.slice(0, 50), portId: user?.port_id,
    });
    if (!user || !user.is_aktif || user.terkunci) {
        await (0, password_1.burnVerifyTime)(password);
        await catat(!user ? 'LOGIN_GAGAL' : user.terkunci ? 'LOGIN_TERKUNCI' : 'LOGIN_NONAKTIF');
        throw invalidCredentials();
    }
    if (!(await (0, password_1.verifyPassword)(password, user.password_hash))) {
        await db_1.pool.query(`UPDATE app_user SET
         locked_until = IF(failed_login_count + 1 >= ?, NOW() + INTERVAL ? MINUTE, locked_until),
         failed_login_count = IF(failed_login_count + 1 >= ?, 0, failed_login_count + 1)
       WHERE id = ?`, [MAX_FAILED, LOCK_MINUTES, MAX_FAILED, user.id]);
        await catat('LOGIN_GAGAL');
        throw invalidCredentials();
    }
    const rehash = (0, password_1.needsRehash)(user.password_hash) ? await (0, password_1.hashPassword)(password) : null;
    await db_1.pool.query(`UPDATE app_user SET failed_login_count = 0, locked_until = NULL, last_login_at = NOW()
       ${rehash ? ', password_hash = ?' : ''} WHERE id = ?`, rehash ? [rehash, user.id] : [user.id]);
    await catat('LOGIN');
    const refresh = await issueRefreshToken(db_1.pool, req, user.id, node_crypto_1.default.randomUUID(), null);
    (0, token_1.setRefreshCookie)(res, refresh.token, refresh.expiresAt);
    (0, http_1.ok)(res, await sessionPayload(user.id));
}));
exports.authRouter.post('/refresh', (0, resources_1.asyncHandler)(async (req, res) => {
    checkOrigin(req);
    const token = (0, token_1.readRefreshCookie)(req.get('Cookie'));
    if (!token)
        throw sessionEnded();
    const rotated = await (0, db_1.withTransaction)(async (conn) => {
        const [rows] = await conn.query(`SELECT rt.id, rt.user_id, rt.family_id, rt.expires_at, rt.used_at, rt.revoked_at, u.is_aktif, u.username, u.port_id,
              rt.created_at < NOW() - INTERVAL ? MINUTE AS menganggur,
              rt.expires_at <= NOW() AS kedaluwarsa
         FROM auth_refresh_token rt JOIN app_user u ON u.id = rt.user_id
        WHERE rt.token_hash = ? FOR UPDATE`, [token_1.IDLE_MINUTES, (0, token_1.hashToken)(token)]);
        const row = rows[0];
        if (!row || row.revoked_at)
            return null;
        if (row.used_at || row.menganggur || row.kedaluwarsa || !row.is_aktif) {
            if (row.used_at) {
                await (0, audit_1.catatAudit)(conn, (0, audit_1.auditCtx)(req), {
                    kategori: 'AUTH', aksi: 'REFRESH_DIPAKAI_ULANG', userId: row.user_id, username: row.username, portId: row.port_id,
                });
            }
            await conn.query('UPDATE auth_refresh_token SET revoked_at = NOW() WHERE family_id = ? AND revoked_at IS NULL', [row.family_id]);
            return null;
        }
        await conn.query('UPDATE auth_refresh_token SET used_at = NOW() WHERE id = ?', [row.id]);
        const next = await issueRefreshToken(conn, req, row.user_id, row.family_id, row.expires_at);
        return { userId: row.user_id, ...next };
    });
    if (!rotated) {
        (0, token_1.clearRefreshCookie)(res);
        throw sessionEnded();
    }
    (0, token_1.setRefreshCookie)(res, rotated.token, rotated.expiresAt);
    (0, http_1.ok)(res, await sessionPayload(rotated.userId));
}));
exports.authRouter.post('/logout', (0, resources_1.asyncHandler)(async (req, res) => {
    checkOrigin(req);
    const token = (0, token_1.readRefreshCookie)(req.get('Cookie'));
    if (token) {
        const [rows] = await db_1.pool.query(`SELECT rt.family_id, rt.user_id, u.username, u.port_id
         FROM auth_refresh_token rt JOIN app_user u ON u.id = rt.user_id WHERE rt.token_hash = ?`, [(0, token_1.hashToken)(token)]);
        if (rows.length) {
            await db_1.pool.query('UPDATE auth_refresh_token SET revoked_at = NOW() WHERE family_id = ? AND revoked_at IS NULL', [rows[0].family_id]);
            await (0, audit_1.catatAudit)(db_1.pool, (0, audit_1.auditCtx)(req), {
                kategori: 'AUTH', aksi: 'LOGOUT', userId: rows[0].user_id, username: rows[0].username, portId: rows[0].port_id,
            });
        }
    }
    (0, token_1.clearRefreshCookie)(res);
    (0, http_1.ok)(res, { logout: true });
}));
exports.authRouter.get('/me', middleware_1.requireAuth, (0, resources_1.asyncHandler)(async (req, res) => {
    (0, http_1.ok)(res, await loadMe(req.user.id));
}));
exports.authRouter.post('/ganti-password', middleware_1.requireAuth, (0, resources_1.asyncHandler)(async (req, res) => {
    const { password_lama: lama, password_baru: baru } = req.body || {};
    const [rows] = await db_1.pool.query('SELECT username, password_hash FROM app_user WHERE id = ?', [req.user.id]);
    const user = rows[0];
    if (typeof lama !== 'string' || !(await (0, password_1.verifyPassword)(lama, user.password_hash))) {
        throw fieldError('password_lama', 'password lama salah');
    }
    const problem = (0, password_1.passwordProblem)(baru, user.username) ?? (baru === lama ? 'tidak boleh sama dengan password lama' : null);
    if (problem)
        throw fieldError('password_baru', problem);
    const token = (0, token_1.readRefreshCookie)(req.get('Cookie'));
    const [current] = token
        ? await db_1.pool.query('SELECT family_id FROM auth_refresh_token WHERE token_hash = ?', [(0, token_1.hashToken)(token)])
        : [[]];
    const hash = await (0, password_1.hashPassword)(baru);
    await (0, db_1.withTransaction)(async (conn) => {
        await conn.query(`UPDATE app_user SET password_hash = ?, password_changed_at = NOW(), must_change_password = 0,
              updated_at = NOW() WHERE id = ?`, [hash, req.user.id]);
        await revokeUserSessions(conn, req.user.id, current[0]?.family_id);
        await (0, audit_1.catatAudit)(conn, (0, audit_1.auditCtx)(req), { kategori: 'AUTH', aksi: 'GANTI_PASSWORD', tabel: 'app_user', recordId: req.user.id, portId: req.user.port_id });
    });
    (0, http_1.ok)(res, { berhasil: true });
}));

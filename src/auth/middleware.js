"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
const db_1 = require("../config/db");
const http_1 = require("../utils/http");
const token_1 = require("./token");
const ALLOWED_BEFORE_PASSWORD_CHANGE = new Set(['/api/v1/auth/me', '/api/v1/auth/ganti-password']);
function sessionInvalid() {
    return new http_1.ApiError(401, 'UNAUTHENTICATED', 'Sesi tidak valid atau sudah berakhir. Silakan login.');
}
async function requireAuth(req, res, next) {
    try {
        const m = /^Bearer (\S+)$/.exec(req.get('Authorization') || '');
        if (!m)
            throw new http_1.ApiError(401, 'UNAUTHENTICATED', 'Silakan login terlebih dahulu.');
        let userId;
        try {
            userId = await (0, token_1.verifyAccessToken)(m[1]);
        }
        catch {
            throw sessionInvalid();
        }
        const [rows] = await db_1.pool.query(`SELECT id, username, role_id, port_id, is_head_office, is_aktif, must_change_password
         FROM app_user WHERE id = ?`, [userId]);
        const user = rows[0];
        if (!user || !user.is_aktif)
            throw sessionInvalid();
        req.user = {
            id: user.id,
            username: user.username,
            role_id: user.role_id,
            port_id: user.port_id,
            is_head_office: Boolean(user.is_head_office),
            must_change_password: Boolean(user.must_change_password),
        };
        if (req.user.must_change_password && !ALLOWED_BEFORE_PASSWORD_CHANGE.has(req.originalUrl.split('?')[0])) {
            throw new http_1.ApiError(403, 'PASSWORD_CHANGE_REQUIRED', 'Ganti password sementara terlebih dahulu.');
        }
        next();
    }
    catch (err) {
        next(err);
    }
}

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditRouter = void 0;
exports.auditCtx = auditCtx;
exports.catatAudit = catatAudit;
const express_1 = __importDefault(require("express"));
const db_1 = require("../config/db");
const http_1 = require("../utils/http");
const izin_1 = require("./izin");
const port_1 = require("./port");
function auditCtx(req) {
    return { userId: req.user?.id ?? null, username: req.user?.username ?? null, ip: req.ip ?? null, requestId: req.id ?? null };
}
const json = (v) => (v === undefined || v === null ? null : JSON.stringify(v));
async function catatAudit(conn, ctx, k) {
    await conn.query(`INSERT INTO audit_log (kategori, aksi, user_id, username, port_id, tabel, record_id, sebelum, sesudah, request_id, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [k.kategori, k.aksi, k.userId !== undefined ? k.userId : ctx.userId,
        k.username !== undefined ? k.username : ctx.username, k.portId ?? null, k.tabel ?? null,
        k.recordId == null ? null : String(k.recordId), json(k.sebelum), json(k.sesudah), ctx.requestId, ctx.ip]);
}
const FILTER = ['kategori', 'aksi', 'tabel', 'record_id', 'user_id'];
exports.auditRouter = express_1.default.Router();
exports.auditRouter.get('/', (0, izin_1.izinkan)('SYS.AUDIT_LOG', 'VIEW'), (req, res, next) => {
    bacaAudit(req, res).catch(next);
});
async function bacaAudit(req, res) {
    const where = ['(port_id IN (?) OR port_id IS NULL)'];
    const params = [await (0, port_1.portAkses)(req)];
    for (const f of FILTER) {
        if (typeof req.query[f] === 'string') {
            where.push(`\`${f}\` = ?`);
            params.push(req.query[f]);
        }
    }
    if (typeof req.query.dari === 'string') {
        where.push('waktu >= ?');
        params.push(req.query.dari);
    }
    if (typeof req.query.sampai === 'string') {
        where.push('waktu < ?');
        params.push(req.query.sampai);
    }
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const sql = ` FROM audit_log WHERE ${where.join(' AND ')}`;
    const [hitung] = await db_1.pool.query(`SELECT COUNT(*) AS total${sql}`, params);
    const [rows] = await db_1.pool.query(`SELECT *${sql} ORDER BY waktu DESC, id DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
    const total = Number(hitung[0].total);
    (0, http_1.okList)(res, rows, { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

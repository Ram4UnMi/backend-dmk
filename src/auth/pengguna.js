"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.penggunaRouter = void 0;
exports.createUser = createUser;
exports.resetPassword = resetPassword;
exports.updateUser = updateUser;
exports.buatAdmin = buatAdmin;
const express_1 = __importDefault(require("express"));
const db_1 = require("../config/db");
const resources_1 = __importDefault(require("../config/resources"));
const resources_2 = require("../routes/resources");
const izin_1 = require("./izin");
const http_1 = require("../utils/http");
const query_1 = require("../utils/query");
const password_1 = require("./password");
const audit_1 = require("./audit");
const port_1 = require("./port");
const routes_1 = require("./routes");
const appUser = resources_1.default.find((r) => r.table === 'app_user');
const USERNAME = /^[A-Za-z0-9._-]{3,50}$/;
const COLUMNS = `id, username, employee_id, role_id, port_id, is_head_office, is_aktif, must_change_password,
  failed_login_count, locked_until, last_login_at, password_changed_at, created_at, updated_at`;
function pick(body, keys) {
    const data = (0, query_1.pickFields)(appUser, body ?? {}, { partial: true });
    return Object.fromEntries(Object.entries(data).filter(([k]) => keys.includes(k)));
}
async function fetchUser(conn, id) {
    const [rows] = await conn.query(`SELECT ${COLUMNS} FROM app_user WHERE id = ?`, [id]);
    if (!rows.length)
        throw new http_1.ApiError(404, 'NOT_FOUND', `Pengguna dengan id ${id} tidak ditemukan.`);
    const [akses] = await conn.query('SELECT port_id FROM user_port_access WHERE user_id = ? ORDER BY port_id', [id]);
    return { ...rows[0], port_akses: akses.map((r) => Number(r.port_id)) };
}
function bacaTambahan(body) {
    const nilai = body?.port_akses;
    if (nilai === undefined)
        return undefined;
    if (!Array.isArray(nilai) || !nilai.every((p) => Number.isInteger(p) && p > 0)) {
        throw (0, routes_1.fieldError)('port_akses', 'harus berupa daftar id port');
    }
    return [...new Set(nilai)];
}
async function cekTarget(akses, portId, kepalaKantor, tambahan) {
    if (!akses.includes(Number(portId)))
        throw (0, port_1.diLuarCakupan)('port_id');
    if (tambahan.some((p) => !akses.includes(p)))
        throw (0, port_1.diLuarCakupan)('port_akses');
    const cakupan = await (0, port_1.cakupanPort)(portId, kepalaKantor, tambahan);
    if (cakupan.some((p) => !akses.includes(p)))
        throw (0, port_1.diLuarCakupan)('is_head_office');
}
async function cekBolehKelola(akses, user) {
    if (!akses)
        return;
    if (!akses.includes(Number(user.port_id))) {
        throw new http_1.ApiError(404, 'NOT_FOUND', `Pengguna dengan id ${user.id} tidak ditemukan.`);
    }
    const cakupan = await (0, port_1.cakupanPort)(user.port_id, user.is_head_office, user.port_akses);
    if (cakupan.some((p) => !akses.includes(p))) {
        throw new http_1.ApiError(403, 'FORBIDDEN', 'Cakupan port pengguna ini lebih luas dari cakupan Anda.');
    }
}
async function simpanTambahan(conn, userId, tambahan) {
    await conn.query('DELETE FROM user_port_access WHERE user_id = ?', [userId]);
    if (tambahan.length) {
        await conn.query('INSERT INTO user_port_access (user_id, port_id) VALUES ?', [tambahan.map((p) => [userId, p])]);
    }
}
function parseId(raw) {
    const id = Number(raw);
    if (!Number.isInteger(id) || id < 1)
        throw new http_1.ApiError(404, 'NOT_FOUND', `Pengguna dengan id ${raw} tidak ditemukan.`);
    return id;
}
async function createUser(body, akses, ctx) {
    const data = pick(body, ['username', 'port_id', 'role_id', 'employee_id', 'is_head_office']);
    const tambahan = bacaTambahan(body) ?? [];
    if (typeof data.username !== 'string' || !USERNAME.test(data.username)) {
        throw (0, routes_1.fieldError)('username', '3–50 karakter: huruf, angka, titik, minus, atau garis bawah');
    }
    if (data.port_id === undefined || data.port_id === null)
        throw (0, routes_1.fieldError)('port_id', 'wajib diisi');
    if (akses) {
        await cekTarget(akses, data.port_id, data.is_head_office, tambahan);
        await (0, port_1.cekRujukan)('app_user', data, akses);
    }
    const password = (0, password_1.generateTemporaryPassword)();
    const hash = await (0, password_1.hashPassword)(password);
    const cols = Object.keys(data);
    const pengguna = await (0, db_1.withTransaction)(async (conn) => {
        const [result] = await conn.query(`INSERT INTO app_user (${cols.map((c) => `\`${c}\``).join(', ')}, password_hash, must_change_password)
       VALUES (${cols.map(() => '?').join(', ')}, ?, 1)`, [...cols.map((c) => data[c]), hash]);
        await simpanTambahan(conn, result.insertId, tambahan);
        const u = await fetchUser(conn, result.insertId);
        await (0, audit_1.catatAudit)(conn, ctx, { kategori: 'DATA', aksi: 'TAMBAH', tabel: 'app_user', recordId: u.id, portId: u.port_id, sesudah: u });
        return u;
    });
    return { pengguna, password_sementara: password };
}
async function resetPassword(id, akses, ctx) {
    const password = (0, password_1.generateTemporaryPassword)();
    const hash = await (0, password_1.hashPassword)(password);
    await (0, db_1.withTransaction)(async (conn) => {
        const u = await fetchUser(conn, id);
        await cekBolehKelola(akses, u);
        await conn.query(`UPDATE app_user SET password_hash = ?, must_change_password = 1, failed_login_count = 0,
              locked_until = NULL, password_changed_at = NOW(), updated_at = NOW() WHERE id = ?`, [hash, id]);
        await (0, routes_1.revokeUserSessions)(conn, id);
        await (0, audit_1.catatAudit)(conn, ctx, { kategori: 'AUTH', aksi: 'RESET_PASSWORD', tabel: 'app_user', recordId: id, portId: u.port_id });
    });
    return { password_sementara: password };
}
async function updateUser(id, body, actorId, akses, ctx) {
    const data = pick(body, ['port_id', 'role_id', 'employee_id', 'is_head_office', 'is_aktif']);
    const tambahan = bacaTambahan(body);
    if (id === actorId) {
        for (const field of ['role_id', 'is_aktif', 'port_id', 'is_head_office']) {
            if (field in data)
                throw (0, routes_1.fieldError)(field, 'tidak bisa diubah untuk akun sendiri');
        }
        if (tambahan)
            throw (0, routes_1.fieldError)('port_akses', 'tidak bisa diubah untuk akun sendiri');
    }
    const cols = Object.keys(data);
    if (!cols.length && !tambahan)
        throw new http_1.ApiError(422, 'VALIDATION_ERROR', 'Tidak ada field yang dikirim.');
    return (0, db_1.withTransaction)(async (conn) => {
        const lama = await fetchUser(conn, id);
        await cekBolehKelola(akses, lama);
        await cekTarget(akses, data.port_id ?? lama.port_id, 'is_head_office' in data ? data.is_head_office : lama.is_head_office, tambahan ?? lama.port_akses);
        await (0, port_1.cekRujukan)('app_user', data, akses);
        await conn.query(`UPDATE app_user SET ${[...cols.map((c) => `\`${c}\` = ?`), 'updated_at = NOW()'].join(', ')} WHERE id = ?`, [...cols.map((c) => data[c]), id]);
        if (tambahan)
            await simpanTambahan(conn, id, tambahan);
        if (data.is_aktif === 0)
            await (0, routes_1.revokeUserSessions)(conn, id);
        const baru = await fetchUser(conn, id);
        await (0, audit_1.catatAudit)(conn, ctx, { kategori: 'DATA', aksi: 'UBAH', tabel: 'app_user', recordId: id, portId: baru.port_id, sebelum: lama, sesudah: baru });
        return baru;
    });
}
async function buatAdmin(username, portInisial) {
    const [ports] = await db_1.pool.query('SELECT id FROM port WHERE inisial = ?', [portInisial]);
    if (!ports.length)
        throw new Error(`Port dengan inisial ${portInisial} tidak ditemukan.`);
    const [roles] = await db_1.pool.query("SELECT id FROM app_role WHERE kode = 'ADMIN'");
    if (!roles.length)
        throw new Error('Role ADMIN tidak ada — impor data awal terlebih dahulu.');
    return createUser({ username, port_id: ports[0].id, role_id: roles[0].id, is_head_office: true }, null, { userId: null, username: 'buat-admin', ip: null, requestId: null });
}
exports.penggunaRouter = express_1.default.Router();
exports.penggunaRouter.post('/', (0, izin_1.izinkan)('SYS.PENGGUNA', 'ADD'), (0, resources_2.asyncHandler)(async (req, res) => {
    (0, http_1.ok)(res, await createUser(req.body, await (0, port_1.portAkses)(req), (0, audit_1.auditCtx)(req)), 201);
}));
exports.penggunaRouter.post('/:id/reset-password', (0, izin_1.izinkan)('SYS.PENGGUNA', 'EDIT'), (0, resources_2.asyncHandler)(async (req, res) => {
    (0, http_1.ok)(res, await resetPassword(parseId(req.params.id), await (0, port_1.portAkses)(req), (0, audit_1.auditCtx)(req)));
}));
exports.penggunaRouter.patch('/:id', (0, izin_1.izinkan)('SYS.PENGGUNA', 'EDIT'), (0, resources_2.asyncHandler)(async (req, res) => {
    (0, http_1.ok)(res, await updateUser(parseId(req.params.id), req.body, req.user.id, await (0, port_1.portAkses)(req), (0, audit_1.auditCtx)(req)));
}));

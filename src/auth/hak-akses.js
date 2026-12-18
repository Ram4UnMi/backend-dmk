"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hakAksesRouter = void 0;
const express_1 = __importDefault(require("express"));
const db_1 = require("../config/db");
const resources_1 = require("../routes/resources");
const http_1 = require("../utils/http");
const izin_1 = require("./izin");
const audit_1 = require("./audit");
const routes_1 = require("./routes");
async function ambilRole(raw) {
    const id = Number(raw);
    const [rows] = Number.isInteger(id) && id > 0
        ? await db_1.pool.query('SELECT id, kode, nama, is_aktif FROM app_role WHERE id = ?', [id])
        : [[]];
    if (!rows.length)
        throw new http_1.ApiError(404, 'NOT_FOUND', `Role dengan id ${String(raw)} tidak ditemukan.`);
    return rows[0];
}
async function menuDenganAksi() {
    const [rows] = await db_1.pool.query(`SELECT m.id, m.kode, ma.aksi_kode FROM menu m JOIN menu_aksi ma ON ma.menu_id = m.id`);
    const byKode = new Map();
    for (const r of rows) {
        if (!byKode.has(r.kode))
            byKode.set(r.kode, { id: r.id, aksi: new Set() });
        byKode.get(r.kode).aksi.add(r.aksi_kode);
    }
    return byKode;
}
exports.hakAksesRouter = express_1.default.Router();
exports.hakAksesRouter.get('/matriks', (0, izin_1.izinkan)('SYS.ROLE', 'VIEW'), (0, resources_1.asyncHandler)(async (req, res) => {
    const role = await ambilRole(req.query.role_id);
    const [menus] = await db_1.pool.query('SELECT id, kode, nama, parent_id, modul, urutan FROM menu ORDER BY urutan, id');
    const [aksi] = await db_1.pool.query(`SELECT ma.menu_id, a.kode, a.nama, rp.role_id IS NOT NULL AS diizinkan
       FROM menu_aksi ma
       JOIN aksi a ON a.kode = ma.aksi_kode
       LEFT JOIN role_permission rp ON rp.role_id = ? AND rp.menu_id = ma.menu_id AND rp.aksi_kode = ma.aksi_kode
      ORDER BY a.urutan`, [role.id]);
    const kodeById = new Map(menus.map((m) => [m.id, m.kode]));
    (0, http_1.ok)(res, {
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
exports.hakAksesRouter.put('/role/:id', (0, izin_1.izinkan)('SYS.ROLE', 'EDIT'), (0, resources_1.asyncHandler)(async (req, res) => {
    const role = await ambilRole(req.params.id);
    if (role.id === req.user.role_id)
        throw (0, routes_1.fieldError)('role_id', 'tidak bisa mengubah hak akses role sendiri');
    const izin = (req.body || {}).izin;
    if (!izin || typeof izin !== 'object' || Array.isArray(izin)) {
        throw (0, routes_1.fieldError)('izin', 'wajib berupa objek { "<kode menu>": ["VIEW", ...] }');
    }
    const tersedia = await menuDenganAksi();
    const errors = [];
    const pasangan = [];
    for (const [kode, daftar] of Object.entries(izin)) {
        const field = `izin.${kode}`;
        const menu = tersedia.get(kode);
        if (!menu) {
            errors.push({ field, message: 'menu tidak dikenal atau tidak punya aksi' });
            continue;
        }
        if (!Array.isArray(daftar)) {
            errors.push({ field, message: 'harus berupa daftar aksi' });
            continue;
        }
        const unik = [...new Set(daftar.map(String))];
        for (const aksi of unik) {
            if (!menu.aksi.has(aksi))
                errors.push({ field, message: `aksi ${aksi} tidak tersedia untuk menu ini` });
        }
        if (unik.length && !unik.includes('VIEW'))
            errors.push({ field, message: 'harus menyertakan VIEW' });
        for (const aksi of unik)
            if (menu.aksi.has(aksi))
                pasangan.push([role.id, menu.id, aksi]);
    }
    if (errors.length)
        throw new http_1.ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', errors);
    const izinRole = async (conn) => (await conn.query(`SELECT m.kode, rp.aksi_kode FROM role_permission rp JOIN menu m ON m.id = rp.menu_id
      WHERE rp.role_id = ? ORDER BY m.kode, rp.aksi_kode`, [role.id]))[0].map((r) => `${r.kode}:${r.aksi_kode}`);
    await (0, db_1.withTransaction)(async (conn) => {
        const sebelum = await izinRole(conn);
        await conn.query('DELETE FROM role_permission WHERE role_id = ?', [role.id]);
        if (pasangan.length) {
            await conn.query('INSERT INTO role_permission (role_id, menu_id, aksi_kode) VALUES ?', [pasangan]);
        }
        await (0, audit_1.catatAudit)(conn, (0, audit_1.auditCtx)(req), {
            kategori: 'DATA', aksi: 'UBAH', tabel: 'role_permission', recordId: role.id, sebelum, sesudah: await izinRole(conn),
        });
    });
    (0, http_1.ok)(res, { role, jumlah_izin: pasangan.length });
}));

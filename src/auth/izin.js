"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ditolak = ditolak;
exports.muatIzin = muatIzin;
exports.izinkan = izinkan;
exports.tolakSemua = tolakSemua;
exports.scopeResource = scopeResource;
exports.ringkasanIzin = ringkasanIzin;
const akses_1 = require("../config/akses");
const db_1 = require("../config/db");
const http_1 = require("../utils/http");
const port_1 = require("./port");
const AKSI_METHOD = {
    GET: 'VIEW', HEAD: 'VIEW', POST: 'ADD', PUT: 'EDIT', PATCH: 'EDIT', DELETE: 'DELETE',
};
function ditolak() {
    return new http_1.ApiError(403, 'FORBIDDEN', 'Anda tidak punya izin untuk aksi ini.');
}
async function muatIzin(roleId) {
    const izin = new Map();
    if (!roleId)
        return izin;
    const [rows] = await db_1.pool.query(`SELECT m.kode, rp.aksi_kode FROM role_permission rp
       JOIN app_role r ON r.id = rp.role_id
       JOIN menu m ON m.id = rp.menu_id
       JOIN aksi a ON a.kode = rp.aksi_kode
      WHERE rp.role_id = ? AND r.is_aktif = 1 AND m.is_aktif = 1
      ORDER BY m.urutan, m.id, a.urutan`, [roleId]);
    for (const row of rows) {
        if (!izin.has(row.kode))
            izin.set(row.kode, new Set());
        izin.get(row.kode).add(row.aksi_kode);
    }
    return izin;
}
async function izinUser(req) {
    req.izin ??= await muatIzin(req.user.role_id);
    return req.izin;
}
function punya(izin, menu, aksi) {
    return [].concat(menu).some((m) => izin.get(m)?.has(aksi));
}
function izinkan(menu, aksi) {
    return (req, res, next) => {
        izinUser(req).then((izin) => next(punya(izin, menu, aksi) ? undefined : ditolak()), next);
    };
}
function tolakSemua(req, res, next) {
    next(ditolak());
}
async function scopeResource(req, table, aksi = AKSI_METHOD[req.method] ?? 'VIEW') {
    const peta = akses_1.AKSES_RESOURCE[table];
    if (!peta)
        throw ditolak();
    const izin = await izinUser(req);
    const parts = [];
    const params = [];
    let pembeda = {};
    if ('kolom' in peta) {
        const nilai = Object.entries(peta.menu).filter(([, menu]) => punya(izin, menu, aksi)).map(([v]) => v);
        if (!nilai.length)
            throw ditolak();
        parts.push(`\`${peta.kolom}\` IN (?)`);
        params.push(nilai);
        pembeda = { kolom: peta.kolom, nilai };
    }
    else if (!punya(izin, peta.menu, aksi))
        throw ditolak();
    const akses = await (0, port_1.portAkses)(req);
    const klausa = table === 'port' && aksi === 'VIEW' ? null : (0, port_1.klausaPort)(table);
    if (klausa) {
        parts.push(klausa);
        params.push(akses);
    }
    return { clause: parts.join(' AND ') || 'TRUE', params, ...pembeda, akses };
}
async function ringkasanIzin(roleId) {
    const izin = await muatIzin(roleId);
    const [menus] = await db_1.pool.query('SELECT id, kode, nama, parent_id, modul, urutan FROM menu WHERE is_aktif = 1 ORDER BY urutan, id');
    const byId = new Map(menus.map((m) => [m.id, m]));
    const terlihat = new Set();
    for (const m of menus) {
        if (!izin.get(m.kode)?.has('VIEW'))
            continue;
        for (let cur = m; cur && !terlihat.has(cur.id); cur = byId.get(cur.parent_id))
            terlihat.add(cur.id);
    }
    return {
        izin: Object.fromEntries([...izin].map(([menu, aksi]) => [menu, [...aksi]])),
        menu: menus.filter((m) => terlihat.has(m.id)).map((m) => ({
            kode: m.kode, nama: m.nama, induk: byId.get(m.parent_id)?.kode ?? null, modul: m.modul, urutan: m.urutan,
        })),
    };
}

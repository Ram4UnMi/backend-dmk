"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.punyaPort = punyaPort;
exports.klausaPort = klausaPort;
exports.cakupanPort = cakupanPort;
exports.portTambahan = portTambahan;
exports.portAkses = portAkses;
exports.diLuarCakupan = diLuarCakupan;
exports.cekRujukan = cekRujukan;
exports.cekPortInduk = cekPortInduk;
const db_1 = require("../config/db");
const resources_1 = __importDefault(require("../config/resources"));
const http_1 = require("../utils/http");
const byTable = new Map(resources_1.default.map((r) => [r.table, r]));
const LEWAT_KARYAWAN = 'employee_id IN (SELECT id FROM employee WHERE port_id IN (?))';
const LEWAT = {
    shift_roster: LEWAT_KARYAWAN,
    approval_request: LEWAT_KARYAWAN,
};
const PORT_BAWAH = `WITH RECURSIVE bawah AS (
    SELECT id FROM port WHERE id = ?
    UNION SELECT p.id FROM port p JOIN bawah b ON p.head_office_id = b.id)`;
function punyaPort(table) {
    return Boolean(byTable.get(table)?.fields.some((f) => f.name === 'port_id'));
}
function klausaPort(table) {
    if (table === 'port')
        return '`id` IN (?)';
    if (punyaPort(table))
        return '`port_id` IN (?)';
    return LEWAT[table] ?? null;
}
async function cakupanPort(portId, kepalaKantor, tambahan = []) {
    let ids = [Number(portId)];
    if (Number(kepalaKantor)) {
        const [rows] = await db_1.pool.query(`${PORT_BAWAH} SELECT id FROM bawah`, [portId]);
        ids = rows.map((r) => Number(r.id));
    }
    return [...new Set([...ids, ...tambahan.map(Number)])];
}
async function portTambahan(userId) {
    const [rows] = await db_1.pool.query('SELECT port_id FROM user_port_access WHERE user_id = ?', [userId]);
    return rows.map((r) => Number(r.port_id));
}
async function portAkses(req) {
    const u = req.user;
    req.portAkses ??= await cakupanPort(u.port_id, u.is_head_office, await portTambahan(u.id));
    return req.portAkses;
}
function diLuarCakupan(field, message = 'di luar cakupan port Anda') {
    return new http_1.ApiError(403, 'FORBIDDEN', 'Di luar cakupan port Anda.', [{ field, message }]);
}
async function cekRujukan(table, body, akses, path = '', fkInduk) {
    const res = byTable.get(table);
    if (!res || !body || typeof body !== 'object')
        return;
    const row = body;
    for (const f of res.fields) {
        const nilai = row[f.name];
        if (!f.fk || f.name === fkInduk || nilai === undefined || nilai === null || nilai === '')
            continue;
        const klausa = klausaPort(f.fk);
        const pk = byTable.get(f.fk)?.pk;
        if (!klausa || typeof pk !== 'string')
            continue;
        const [ada] = await db_1.pool.query(`SELECT 1 FROM \`${f.fk}\` WHERE \`${pk}\` = ? AND ${klausa}`, [nilai, akses]);
        if (ada.length)
            continue;
        if (f.fk === 'port')
            throw diLuarCakupan(path + f.name);
        throw new http_1.ApiError(422, 'FK_NOT_FOUND', 'Data yang dirujuk tidak ditemukan.', [{ field: path + f.name, message: 'data yang dirujuk tidak ditemukan' }]);
    }
    for (const c of res.children ?? []) {
        const items = row[c.key];
        if (!Array.isArray(items))
            continue;
        for (const [i, item] of items.entries())
            await cekRujukan(c.table, item, akses, `${path}${c.key}.${i}.`, c.fk);
    }
}
async function cekPortInduk(id, body, akses) {
    const row = (body ?? {});
    const baru = row.head_office_id;
    if (id === null) {
        if (baru === undefined || baru === null) {
            throw diLuarCakupan('head_office_id', 'port baru wajib berada di bawah port dalam cakupan Anda');
        }
        return;
    }
    if (!akses.includes(Number(id)))
        throw new http_1.ApiError(404, 'NOT_FOUND', `Data port dengan id ${id} tidak ditemukan.`);
    if (!('head_office_id' in row))
        return;
    if (baru === null) {
        const [lama] = await db_1.pool.query('SELECT head_office_id FROM port WHERE id = ?', [id]);
        if (lama[0]?.head_office_id != null) {
            throw diLuarCakupan('head_office_id', 'port akar hanya bisa dibuat lewat data awal');
        }
        return;
    }
    const [lingkar] = await db_1.pool.query(`${PORT_BAWAH} SELECT 1 FROM bawah WHERE id = ?`, [id, baru]);
    if (lingkar.length) {
        throw new http_1.ApiError(422, 'VALIDATION_ERROR', 'Hirarki port tidak valid.', [{ field: 'head_office_id', message: 'membentuk lingkaran hirarki port' }]);
    }
}

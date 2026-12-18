"use strict";
const { pool, withTransaction } = require('../config/db');
const { catatAudit } = require('../auth/audit');
const { ApiError } = require('../utils/http');
const { pickFields, parsePagination, buildWhere, buildOrder, coerce } = require('../utils/query');
const resources = require('../config/resources');
const aturan = require('./aturanMaster');
const aturanRates = require('./aturanRates');
const aturanFinance = require('./aturanFinance');
const aturanAccounting = require('./aturanAccounting');
const byTable = new Map(resources.map((r) => [r.table, r]));
function pkCols(resource) {
    if (!resource.pk)
        return [];
    return Array.isArray(resource.pk) ? resource.pk : [resource.pk];
}
/** Ubah parameter :id menjadi pasangan kolom PK. PK komposit: nilai digabung koma
 *  sesuai urutan kolom PK, contoh role-permission/1,2,VIEW. */
function parseId(resource, raw) {
    const cols = pkCols(resource);
    const parts = String(raw).split(',');
    if (parts.length !== cols.length) {
        throw new ApiError(422, 'VALIDATION_ERROR', `Resource ini punya primary key ${cols.length} kolom (${cols.join(', ')}); kirim id sebagai nilai yang digabung koma.`);
    }
    const fieldMap = new Map(resource.fields.map((f) => [f.name, f]));
    return cols.map((col, i) => ({ col, value: coerce(fieldMap.get(col), parts[i]) }));
}
function pkWhere(resource, raw) {
    const pairs = parseId(resource, raw);
    return {
        clause: pairs.map((p) => `\`${p.col}\` = ?`).join(' AND '),
        params: pairs.map((p) => p.value),
        pairs,
    };
}
function scoped(base, scope) {
    if (!scope)
        return base;
    return { clause: `${base.clause} AND ${scope.clause}`, params: [...base.params, ...scope.params] };
}
function stripSensitive(resource, row) {
    if (!row || !resource.sensitive)
        return row;
    const copy = { ...row };
    for (const f of resource.sensitive)
        delete copy[f];
    return copy;
}
async function list(resource, query, scope) {
    const { page, limit, offset } = parsePagination(query);
    const base = buildWhere(resource, query);
    const where = !scope ? base.where : base.where ? `${base.where} AND ${scope.clause}` : ` WHERE ${scope.clause}`;
    const params = scope ? [...base.params, ...scope.params] : base.params;
    const order = buildOrder(resource, query);
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM \`${resource.table}\`${where}`, params);
    const [rows] = await pool.query(`SELECT * FROM \`${resource.table}\`${where}${order} LIMIT ? OFFSET ?`, [...params, limit, offset]);
    const total = Number(countRow.total);
    return {
        rows: rows.map((r) => stripSensitive(resource, r)),
        meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
}
function hasField(resource, name) {
    return resource.fields.some((f) => f.name === name);
}
function hasPort(resource) {
    return hasField(resource, 'port_id');
}
async function childRows(conn, resource, child, parentPkValue, akses) {
    const saring = akses && !hasPort(resource) && hasPort(byTable.get(child.table));
    const [rows] = await conn.query(`SELECT * FROM \`${child.table}\` WHERE \`${child.fk}\` = ?${saring ? ' AND `port_id` IN (?)' : ''}`, saring ? [parentPkValue, akses] : [parentPkValue]);
    return rows;
}
async function getChildren(conn, resource, parentPkValue, akses) {
    const out = {};
    for (const child of resource.children || []) {
        const rows = await childRows(conn, resource, child, parentPkValue, akses);
        const childResource = byTable.get(child.table);
        const nested = pkCols(childResource).length === 1 && (childResource.children || []).length;
        out[child.key] = [];
        for (const r of rows) {
            const row = stripSensitive(childResource, r);
            if (nested)
                Object.assign(row, await getChildren(conn, childResource, r[childResource.pk], akses));
            out[child.key].push(row);
        }
    }
    return out;
}
async function getById(resource, id, include, scope) {
    const { clause, params } = scoped(pkWhere(resource, id), scope);
    const [rows] = await pool.query(`SELECT * FROM \`${resource.table}\` WHERE ${clause}`, params);
    if (!rows.length)
        throw new ApiError(404, 'NOT_FOUND', `Data ${resource.slug} dengan id ${id} tidak ditemukan.`);
    const row = stripSensitive(resource, rows[0]);
    if (include === 'children' && (resource.children || []).length && pkCols(resource).length === 1) {
        Object.assign(row, await getChildren(pool, resource, rows[0][resource.pk], scope && scope.akses));
    }
    return row;
}
async function withPath(prefix, fn) {
    try {
        return await fn();
    }
    catch (err) {
        if (err instanceof ApiError && Array.isArray(err.details)) {
            err.details = err.details.map((d) => ({ ...d, field: `${prefix}.${d.field}` }));
        }
        throw err;
    }
}
async function insertChild(conn, child, parentPkValue, item) {
    const childResource = byTable.get(child.table);
    // FK anak diisi dari parent — ikutkan sejak validasi agar tidak dianggap kurang.
    const data = pickFields(childResource, { ...item, [child.fk]: parentPkValue });
    data[child.fk] = parentPkValue;
    const cols = Object.keys(data);
    if (!cols.length)
        return;
    const [result] = await conn.query(`INSERT INTO \`${child.table}\` (${cols.map((c) => `\`${c}\``).join(',')}) VALUES (${cols.map(() => '?').join(',')})`, cols.map((c) => data[c]));
    // Cucu (detail dari detail, mis. penagihan_detail_biaya) ikut disimpan rekursif.
    const childPkCols = pkCols(childResource);
    if (childPkCols.length === 1 && (childResource.children || []).length) {
        const childPkValue = data[childPkCols[0]] !== undefined ? data[childPkCols[0]] : result.insertId;
        await insertChildren(conn, childResource, childPkValue, item);
    }
}
async function insertChildren(conn, resource, parentPkValue, body) {
    for (const child of resource.children || []) {
        const items = body[child.key];
        if (!Array.isArray(items))
            continue;
        for (const [i, item] of items.entries()) {
            await withPath(`${child.key}.${i}`, () => insertChild(conn, child, parentPkValue, item));
        }
    }
}
function hasUpdatedAt(resource) {
    return resource.fields.some((f) => f.name === 'updated_at');
}
async function updateChild(conn, childResource, keys, existing, row) {
    const data = pickFields(childResource, row, { partial: true });
    const setCols = Object.keys(data).filter((c) => !keys.includes(c));
    const sets = setCols.map((c) => `\`${c}\` = ?`);
    if (hasUpdatedAt(childResource))
        sets.push('`updated_at` = NOW()');
    if (!sets.length)
        return;
    await conn.query(`UPDATE \`${childResource.table}\` SET ${sets.join(',')} WHERE ${keys.map((k) => `\`${k}\` = ?`).join(' AND ')}`, [...setCols.map((c) => data[c]), ...keys.map((k) => existing[k])]);
}
async function syncChildren(conn, resource, parentPkValue, body, akses) {
    for (const child of resource.children || []) {
        const items = body[child.key];
        if (!Array.isArray(items))
            continue;
        const childResource = byTable.get(child.table);
        const keys = pkCols(childResource);
        const generatedKey = keys.length === 1 && childResource.fields.some((f) => f.name === keys[0] && f.auto);
        const keyOf = (row) => keys.map((k) => String(row[k])).join(',');
        const rows = await childRows(conn, resource, child, parentPkValue, akses);
        const existing = new Map(rows.map((row) => [keyOf(row), row]));
        const kept = new Set();
        for (const [i, item] of items.entries()) {
            await withPath(`${child.key}.${i}`, async () => {
                const row = { ...item, [child.fk]: parentPkValue };
                const complete = keys.every((k) => row[k] !== undefined && row[k] !== null);
                const key = complete ? keyOf(row) : null;
                if (key === null || (!generatedKey && !existing.has(key))) {
                    await insertChild(conn, child, parentPkValue, item);
                    return;
                }
                if (!existing.has(key)) {
                    throw new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field: keys[0], message: `baris ${key} bukan milik data ini` }]);
                }
                kept.add(key);
                await updateChild(conn, childResource, keys, existing.get(key), row);
                if (generatedKey && (childResource.children || []).length) {
                    await syncChildren(conn, childResource, existing.get(key)[keys[0]], item);
                }
            });
        }
        for (const [key, old] of existing) {
            if (kept.has(key))
                continue;
            await conn.query(`DELETE FROM \`${child.table}\` WHERE ${keys.map((k) => `\`${k}\` = ?`).join(' AND ')}`, keys.map((k) => old[k]));
        }
    }
}
async function fetchRow(conn, resource, pkValueOrRaw) {
    if (pkCols(resource).length === 1) {
        const [rows] = await conn.query(`SELECT * FROM \`${resource.table}\` WHERE \`${resource.pk}\` = ?`, [pkValueOrRaw]);
        return rows[0];
    }
    const { clause, params } = pkWhere(resource, pkValueOrRaw);
    const [rows] = await conn.query(`SELECT * FROM \`${resource.table}\` WHERE ${clause}`, params);
    return rows[0];
}
const KODE_BENTROK = /for key '(?:[^'.]+\.)?kode'/;
async function ulangBilaKodeBentrok(resource, fn) {
    for (let percobaan = 1;; percobaan++) {
        try {
            return await fn();
        }
        catch (err) {
            const bentrok = err.code === 'ER_DUP_ENTRY' && KODE_BENTROK.test(err.sqlMessage || '');
            if (!bentrok || !aturan.kodeOtomatis(resource.table) || percobaan === 10)
                throw err;
        }
    }
}
async function create(resource, body, scope, ctx) {
    const data = pickFields(resource, body || {});
    if (hasField(resource, 'created_by'))
        data.created_by = ctx.userId;
    return ulangBilaKodeBentrok(resource, () => withTransaction(async (conn) => {
        const isi = { ...data, ...(await aturan.sebelumTambah(conn, resource.table, data)) };
        const cols = Object.keys(isi);
        if (!cols.length && !(resource.children || []).length)
            throw new ApiError(422, 'VALIDATION_ERROR', 'Tidak ada field yang dikirim.');
        let pkRaw = null;
        if (cols.length) {
            const [result] = await conn.query(`INSERT INTO \`${resource.table}\` (${cols.map((c) => `\`${c}\``).join(',')}) VALUES (${cols.map(() => '?').join(',')})`, cols.map((c) => isi[c]));
            if (pkCols(resource).length === 1) {
                pkRaw = isi[resource.pk] !== undefined ? isi[resource.pk] : result.insertId;
            }
            else {
                pkRaw = pkCols(resource).map((c) => isi[c]).join(',');
            }
        }
        if (pkCols(resource).length === 1)
            await insertChildren(conn, resource, pkRaw, body || {});
        await aturan.periksa(conn, resource.table, pkRaw);
        await aturanRates.periksa(conn, resource.table, pkRaw);
        await aturanFinance.periksa(conn, resource.table, pkRaw);
        await aturanAccounting.periksa(conn, resource.table, pkRaw);
        const row = stripSensitive(resource, await fetchRow(conn, resource, pkRaw));
        if (row && (resource.children || []).length && pkCols(resource).length === 1)
            Object.assign(row, await getChildren(conn, resource, pkRaw, scope && scope.akses));
        await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'TAMBAH', tabel: resource.table, recordId: pkRaw, portId: row && row.port_id, sesudah: row });
        return row;
    }));
}
const versi = (v) => (v == null ? null : String(v).replace('T', ' ').replace(/Z$/, '').slice(0, 19));
function cekVersi(resource, body, row) {
    if (!hasUpdatedAt(resource) || !Object.prototype.hasOwnProperty.call(body || {}, 'updated_at'))
        return;
    if (versi(body.updated_at) !== versi(row.updated_at)) {
        throw new ApiError(409, 'UPDATE_CONFLICT', 'Data sudah diubah pengguna lain sejak Anda membukanya. Muat ulang, lalu ulangi perubahan.', [{ field: 'updated_at', message: 'tidak sama dengan data terbaru' }]);
    }
}
async function update(resource, id, body, { partial = false } = {}, scope, ctx) {
    const data = pickFields(resource, body || {}, { partial, ubah: true });
    if (hasField(resource, 'updated_by'))
        data.updated_by = ctx.userId;
    return withTransaction(async (conn) => {
        const { clause, params } = pkWhere(resource, id);
        const found = scoped({ clause, params }, scope);
        const [existing] = await conn.query(`SELECT * FROM \`${resource.table}\` WHERE ${found.clause} FOR UPDATE`, found.params);
        if (!existing.length)
            throw new ApiError(404, 'NOT_FOUND', `Data ${resource.slug} dengan id ${id} tidak ditemukan.`);
        cekVersi(resource, body, existing[0]);
        const sebelum = await snapshot(conn, resource, existing[0], scope);
        const pkSet = new Set(pkCols(resource));
        const setCols = Object.keys(data).filter((c) => !pkSet.has(c));
        const childArraySent = (resource.children || []).some((c) => Array.isArray((body || {})[c.key]));
        const sets = setCols.map((c) => `\`${c}\` = ?`);
        if (hasUpdatedAt(resource) && (setCols.length || childArraySent))
            sets.push('`updated_at` = NOW()');
        if (sets.length) {
            await conn.query(`UPDATE \`${resource.table}\` SET ${sets.join(',')} WHERE ${clause}`, [...setCols.map((c) => data[c]), ...params]);
        }
        if (pkCols(resource).length === 1) {
            await syncChildren(conn, resource, existing[0][resource.pk], body || {}, scope && scope.akses);
            await aturan.periksa(conn, resource.table, existing[0][resource.pk]);
            await aturanRates.periksa(conn, resource.table, existing[0][resource.pk]);
            await aturanFinance.periksa(conn, resource.table, existing[0][resource.pk]);
            await aturanAccounting.periksa(conn, resource.table, existing[0][resource.pk]);
        }
        const row = stripSensitive(resource, await fetchRow(conn, resource, id));
        if (row && (resource.children || []).length && pkCols(resource).length === 1)
            Object.assign(row, await getChildren(conn, resource, existing[0][resource.pk], scope && scope.akses));
        await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'UBAH', tabel: resource.table, recordId: id, portId: existing[0].port_id, sebelum, sesudah: row });
        return row;
    });
}
async function snapshot(conn, resource, row, scope) {
    const out = stripSensitive(resource, row);
    if ((resource.children || []).length && pkCols(resource).length === 1)
        Object.assign(out, await getChildren(conn, resource, row[resource.pk], scope && scope.akses));
    return out;
}
async function remove(resource, id, scope, ctx) {
    const { clause, params } = scoped(pkWhere(resource, id), scope);
    return withTransaction(async (conn) => {
        const [rows] = await conn.query(`SELECT * FROM \`${resource.table}\` WHERE ${clause} FOR UPDATE`, params);
        if (!rows.length)
            throw new ApiError(404, 'NOT_FOUND', `Data ${resource.slug} dengan id ${id} tidak ditemukan.`);
        const sebelum = await snapshot(conn, resource, rows[0], scope);
        await conn.query(`DELETE FROM \`${resource.table}\` WHERE ${clause}`, params);
        await aturan.setelahHapus(conn, resource.table, rows[0]);
        await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'HAPUS', tabel: resource.table, recordId: id, portId: rows[0].port_id, sebelum });
        return { deleted: true, id };
    });
}
module.exports = { list, getById, create, update, remove };

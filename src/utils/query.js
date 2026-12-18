"use strict";
const { ApiError } = require('./http');
const RESERVED = new Set(['page', 'limit', 'sort', 'order', 'q', 'include']);
const OPS = { gte: '>=', lte: '<=', gt: '>', lt: '<', ne: '<>', like: 'LIKE' };
const DECIMAL = /^-?\d+(\.\d+)?$/;
function invalid(field, message) {
    return new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field: field.name, message }]);
}
function coerce(field, value) {
    if (value === null || value === undefined || value === '')
        return value;
    switch (field.type) {
        case 'integer': {
            const n = Number(value);
            if (!Number.isInteger(n))
                throw invalid(field, 'harus bilangan bulat');
            return n;
        }
        case 'decimal': {
            const s = String(value);
            if (!DECIMAL.test(s))
                throw invalid(field, 'harus angka desimal, contoh "1500000.50"');
            return s;
        }
        case 'boolean': {
            if (value === true || value === 1 || value === '1' || value === 'true')
                return 1;
            if (value === false || value === 0 || value === '0' || value === 'false')
                return 0;
            throw invalid(field, 'harus boolean (true/false)');
        }
        default:
            return value;
    }
}
/** Ambil hanya field yang dikenal dari body, coerce tipenya, cek required. */
function pickFields(resource, body, { partial = false, ubah = false } = {}) {
    const out = {};
    const errors = [];
    for (const field of resource.fields) {
        if (field.auto || field.server || (ubah && field.immutable))
            continue;
        const has = Object.prototype.hasOwnProperty.call(body, field.name);
        if (!has) {
            if (!partial && field.required)
                errors.push({ field: field.name, message: 'wajib diisi' });
            continue;
        }
        const v = body[field.name];
        if (v === null) {
            if (field.required && !partial) {
                errors.push({ field: field.name, message: 'tidak boleh kosong' });
                continue;
            }
            out[field.name] = null;
            continue;
        }
        if (field.enum && !field.enum.includes(String(v))) {
            errors.push({ field: field.name, message: `harus salah satu dari: ${field.enum.join(', ')}` });
            continue;
        }
        try {
            out[field.name] = coerce(field, v);
        }
        catch (e) {
            errors.push(...e.details);
            continue;
        }
        if (field.name.endsWith('_persen') && !(Number(out[field.name]) >= 0 && Number(out[field.name]) <= 100)) {
            errors.push({ field: field.name, message: 'harus 0 sampai 100' });
        }
        if (resource.module === 'rates' && field.type === 'decimal' && Number(out[field.name]) < 0) {
            errors.push({ field: field.name, message: 'tidak boleh negatif' });
        }
    }
    if (errors.length)
        throw new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', errors);
    return out;
}
function parsePagination(query) {
    const max = Number(process.env.MAX_PAGE_SIZE || 100);
    const def = Number(process.env.DEFAULT_PAGE_SIZE || 20);
    let page = parseInt(query.page, 10);
    let limit = parseInt(query.limit, 10);
    if (!Number.isInteger(page) || page < 1)
        page = 1;
    if (!Number.isInteger(limit) || limit < 1)
        limit = def;
    if (limit > max)
        limit = max;
    return { page, limit, offset: (page - 1) * limit };
}
/** Bangun klausa WHERE dari query string: filter exact, operator __gte/__lte/__gt/__lt/__ne/__like, dan pencarian q. */
const kolomTerbuka = (resource) => resource.fields.filter((f) => !(resource.sensitive || []).includes(f.name));
function buildWhere(resource, query) {
    const clauses = [];
    const params = [];
    const fieldMap = new Map(kolomTerbuka(resource).map((f) => [f.name, f]));
    for (const [key, raw] of Object.entries(query)) {
        if (RESERVED.has(key))
            continue;
        let fieldName = key;
        let op = '=';
        const m = key.match(/^(.+)__(gte|lte|gt|lt|ne|like)$/);
        if (m && fieldMap.has(m[1])) {
            fieldName = m[1];
            op = OPS[m[2]];
        }
        const field = fieldMap.get(fieldName);
        if (!field)
            continue; // parameter tak dikenal diabaikan
        const value = op === 'LIKE' ? `%${raw}%` : coerce(field, raw);
        clauses.push(`\`${fieldName}\` ${op} ?`);
        params.push(value);
    }
    const cari = resource.searchable.filter((c) => fieldMap.has(c));
    if (query.q && cari.length) {
        const like = `%${query.q}%`;
        clauses.push('(' + cari.map((c) => `\`${c}\` LIKE ?`).join(' OR ') + ')');
        for (let i = 0; i < cari.length; i++)
            params.push(like);
    }
    return { where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', params };
}
function buildOrder(resource, query) {
    const names = new Set(kolomTerbuka(resource).map((f) => f.name));
    const pkCols = !resource.pk ? [] : (Array.isArray(resource.pk) ? resource.pk : [resource.pk]);
    const sort = names.has(query.sort) ? query.sort : pkCols[0];
    const dir = String(query.order || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    if (!sort)
        return '';
    // tiebreaker seluruh PK agar urutan stabil untuk data besar
    const tie = pkCols.filter((c) => c !== sort).map((c) => `, \`${c}\` ASC`).join('');
    return ` ORDER BY \`${sort}\` ${dir}${tie}`;
}
module.exports = { pickFields, parsePagination, buildWhere, buildOrder, coerce };

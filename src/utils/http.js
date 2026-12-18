"use strict";
class ApiError extends Error {
    constructor(status, code, message, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}
function ok(res, data, status = 200) {
    return res.status(status).json({ success: true, data, requestId: res.req.id });
}
function okList(res, rows, meta) {
    return res.json({ success: true, data: rows, meta, requestId: res.req.id });
}
function fieldDetail(err, pattern, message) {
    const m = (err.sqlMessage || '').match(pattern);
    return m ? [{ field: m[1], message }] : undefined;
}
function duplicateDetail(err) {
    const m = (err.sqlMessage || '').match(/for key '(?:[^'.]+\.)?([^']+)'/);
    if (!m || m[1] === 'PRIMARY' || m[1].startsWith('uq_'))
        return undefined;
    return [{ field: m[1], message: 'sudah dipakai' }];
}
/** Ubah error MySQL umum menjadi ApiError yang enak dibaca frontend. */
function mapDbError(err) {
    if (err instanceof ApiError)
        return err;
    switch (err.code) {
        case 'ER_DUP_ENTRY':
            return new ApiError(409, 'DUPLICATE_ENTRY', 'Data dengan kode/nomor yang sama sudah ada.', duplicateDetail(err));
        case 'ER_NO_REFERENCED_ROW_2':
            return new ApiError(422, 'FK_NOT_FOUND', 'Data induk yang dirujuk (foreign key) tidak ditemukan.', fieldDetail(err, /FOREIGN KEY \(`([^`]+)`\)/, 'data yang dirujuk tidak ditemukan'));
        case 'ER_ROW_IS_REFERENCED_2':
            return new ApiError(409, 'STILL_REFERENCED', 'Data masih dipakai oleh data lain, tidak bisa dihapus.');
        case 'ER_BAD_FIELD_ERROR':
            return new ApiError(400, 'BAD_FIELD', 'Kolom tidak dikenal.');
        case 'ER_DATA_TOO_LONG':
            return new ApiError(422, 'DATA_TOO_LONG', 'Isi field melebihi panjang maksimum.', fieldDetail(err, /column '([^']+)'/, 'melebihi panjang maksimum'));
        case 'ER_WARN_DATA_OUT_OF_RANGE':
            return new ApiError(422, 'OUT_OF_RANGE', 'Nilai di luar rentang yang diizinkan.', fieldDetail(err, /column '([^']+)'/, 'di luar rentang yang diizinkan'));
        case 'ER_TRUNCATED_WRONG_VALUE':
        case 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD':
            return new ApiError(422, 'INVALID_VALUE', 'Format nilai tidak valid.', fieldDetail(err, /column '([^']+)'/, 'format tidak valid'));
        case 'ER_CHECK_CONSTRAINT_VIOLATED':
        case 'ER_CONSTRAINT_FAILED':
            return new ApiError(422, 'CHECK_VIOLATED', 'Nilai field tidak sesuai ketentuan (CHECK constraint).');
        case 'ECONNREFUSED':
        case 'ER_ACCESS_DENIED_ERROR':
        case 'ER_BAD_DB_ERROR':
            return new ApiError(503, 'DB_UNAVAILABLE', 'Database tidak terjangkau. Pastikan MySQL Laragon menyala dan database dmk_erp sudah diimpor.');
        default:
            return new ApiError(500, 'INTERNAL_ERROR', 'Terjadi kesalahan di server.', undefined);
    }
}
module.exports = { ApiError, ok, okList, mapDbError };

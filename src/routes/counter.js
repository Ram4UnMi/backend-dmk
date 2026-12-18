"use strict";
const express = require('express');
const { withTransaction } = require('../config/db');
const { ok, ApiError } = require('../utils/http');
const { asyncHandler } = require('./resources');
/**
 * Generator nomor dokumen dari tabel document_counter (sesuai desain skema).
 * POST /api/v1/document-counter/next
 * Body: { "port_id": 1, "doc_type": "PNG", "periode_key": "2026-11" }
 * Mengembalikan nomor urut berikutnya secara atomik (aman dari balapan
 * antar request): { ..., "nomor": 7 }
 */
const router = express.Router();
router.post('/next', asyncHandler(async (req, res) => {
    const { port_id, doc_type, periode_key } = req.body || {};
    if (!port_id || !doc_type || !periode_key) {
        throw new ApiError(422, 'VALIDATION_ERROR', 'port_id, doc_type, dan periode_key wajib diisi.');
    }
    const nomor = await withTransaction(async (conn) => {
        await conn.query(`INSERT INTO document_counter (port_id, doc_type, periode_key, last_number)
       VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE last_number = last_number + 1`, [port_id, doc_type, periode_key]);
        const [[row]] = await conn.query('SELECT last_number FROM document_counter WHERE port_id = ? AND doc_type = ? AND periode_key = ?', [port_id, doc_type, periode_key]);
        return Number(row.last_number);
    });
    ok(res, { port_id, doc_type, periode_key, nomor }, 201);
}));
module.exports = router;

"use strict";
const express = require('express');
const { pool } = require('../config/db');
const { ok } = require('../utils/http');
const { asyncHandler } = require('./resources');
const { scopeResource, ditolak } = require('../auth/izin');
/**
 * Ringkasan saldo dari tabel ledger `deposit` (satu tabel untuk semua jenis):
 *   sisa = total DEPOSIT - total PEMAKAIAN (INCOMING+OUTGOING) + total KOREKSI
 * Filter opsional: jenis (KONSUMEN/MASKAPAI/WAREHOUSE/RA), port_id,
 * konsumen_id, maskapai_id, vendor_ra_id.
 * Baris pemakaian yang masih is_pending=1 ditampilkan terpisah (total_pending).
 */
const FILTERS = ['jenis', 'port_id', 'konsumen_id', 'maskapai_id', 'vendor_ra_id'];
const router = express.Router();
router.get('/deposit', asyncHandler(async (req, res) => {
    const scope = await scopeResource(req, 'deposit', 'VIEW');
    if (req.query.jenis !== undefined && !scope.nilai.includes(String(req.query.jenis)))
        throw ditolak();
    if (req.query.port_id !== undefined && !scope.akses.includes(Number(req.query.port_id)))
        throw ditolak();
    const clauses = [scope.clause];
    const params = [...scope.params];
    const applied = {};
    for (const f of FILTERS) {
        if (req.query[f] !== undefined) {
            clauses.push(`\`${f}\` = ?`);
            params.push(req.query[f]);
            applied[f] = req.query[f];
        }
    }
    const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : '';
    const [[row]] = await pool.query(`SELECT
       COALESCE(SUM(CASE WHEN tipe = 'DEPOSIT' THEN jumlah ELSE 0 END), 0) AS total_deposit,
       COALESCE(SUM(CASE WHEN tipe IN ('PEMAKAIAN_INCOMING','PEMAKAIAN_OUTGOING') THEN jumlah ELSE 0 END), 0) AS total_pemakaian,
       COALESCE(SUM(CASE WHEN tipe = 'KOREKSI' THEN jumlah ELSE 0 END), 0) AS total_koreksi,
       COALESCE(SUM(CASE WHEN tipe IN ('PEMAKAIAN_INCOMING','PEMAKAIAN_OUTGOING') AND is_pending = 1 THEN jumlah ELSE 0 END), 0) AS total_pending,
       COALESCE(SUM(CASE WHEN tipe IN ('PEMAKAIAN_INCOMING','PEMAKAIAN_OUTGOING') THEN -jumlah
                         WHEN tipe IN ('DEPOSIT','KOREKSI') THEN jumlah ELSE 0 END), 0) AS sisa_deposit,
       COUNT(*) AS jumlah_mutasi
     FROM \`deposit\`${where}`, params);
    ok(res, {
        filter: applied,
        total_deposit: row.total_deposit,
        total_pemakaian: row.total_pemakaian,
        total_koreksi: row.total_koreksi,
        total_pending: row.total_pending,
        sisa_deposit: row.sisa_deposit,
        jumlah_mutasi: Number(row.jumlah_mutasi),
    });
}));
module.exports = router;

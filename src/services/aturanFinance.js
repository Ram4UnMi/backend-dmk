"use strict";
// DRAF — aturan bisnis Finance, mengikuti pola aturanRates supervisor:
// periksa(conn, table, id) dipanggil crudService di dalam transaksi setelah
// header+detail tersimpan; pelanggaran melempar tolak() (422 per field) dan
// seluruh transaksi batal.
//
// Versi JavaScript untuk sandbox lokal (src hasil salinan dist supervisor).
// Versi TypeScript untuk source supervisor ada di draf terpisah.
//
// Aturan bertanda [KONFIRMASI] adalah usulan dari struktur tabel yang belum
// tentu sesuai keputusan supervisor — tanyakan dulu sebelum dianggap final.
Object.defineProperty(exports, "__esModule", { value: true });
exports.periksa = periksa;
const aturanMaster_1 = require("./aturanMaster");

async function ada(conn, sql, id) {
    const [rows] = await conn.query(`${sql} LIMIT 1`, [id]);
    return rows.length > 0;
}

const PORT_LAIN = 'harus dari port yang sama';

// Pihak yang wajib terisi untuk tiap jenis penagihan.
const PIHAK_PENAGIHAN = {
    PIUTANG_OUTGOING: 'konsumen_id',
    PIUTANG_SMU: 'konsumen_id',
    PIUTANG_WH_INCOMING: 'konsumen_id',
    PIUTANG_WH_OUTGOING: 'konsumen_id',
    HUTANG_MASKAPAI: 'maskapai_id',
    HUTANG_VENDOR: 'vendor_id',
    HUTANG_LOADING: 'vendor_ra_id', // [KONFIRMASI] loading ditagih vendor RA?
};

const TABEL_PIHAK = {
    konsumen_id: 'konsumen',
    maskapai_id: 'maskapai',
    vendor_id: 'vendor',
    vendor_ra_id: 'vendor_ra',
};

async function cekPihakSatuPort(conn, tabel, id, kolom) {
    const pihak = TABEL_PIHAK[kolom];
    if (await ada(conn, `SELECT 1 FROM ${tabel} t JOIN ${pihak} p ON p.id = t.${kolom}
       WHERE t.id = ? AND p.port_id <> t.port_id`, id))
        throw (0, aturanMaster_1.tolak)(kolom, `${pihak.replace('_', ' ')} ${PORT_LAIN}`);
}

const PERIKSA = {
    async penagihan(conn, id) {
        const [[p]] = await conn.query('SELECT jenis, konsumen_id, maskapai_id, vendor_id, vendor_ra_id, periode_dari, periode_sampai FROM penagihan WHERE id = ?', [id]);
        const wajib = PIHAK_PENAGIHAN[p.jenis];
        if (wajib && p[wajib] == null)
            throw (0, aturanMaster_1.tolak)(wajib, `wajib diisi untuk penagihan ${p.jenis}`);
        for (const kolom of Object.keys(TABEL_PIHAK))
            if (p[kolom] != null)
                await cekPihakSatuPort(conn, 'penagihan', id, kolom);
        if (p.periode_dari && p.periode_sampai && p.periode_dari > p.periode_sampai)
            throw (0, aturanMaster_1.tolak)('periode_sampai', 'tidak boleh sebelum periode_dari');
        // Detail TT harus dari port yang sama dengan penagihan.
        if (await ada(conn, `SELECT 1 FROM penagihan_detail d
         JOIN penagihan p ON p.id = d.penagihan_id
         LEFT JOIN tt_outgoing o ON o.id = d.tt_outgoing_id
         LEFT JOIN tt_incoming i ON i.id = d.tt_incoming_id
         WHERE d.penagihan_id = ?
           AND (COALESCE(o.port_id, i.port_id) <> p.port_id)`, id))
            throw (0, aturanMaster_1.tolak)('detail', `TT pada detail ${PORT_LAIN} dengan penagihan`);
    },

    async penagihan_koreksi(conn, id) {
        // Koreksi harus satu port dengan penagihan asalnya, dan selisih adalah
        // identitas aritmetika nilai_koreksi - nilai_semula.
        if (await ada(conn, `SELECT 1 FROM penagihan_koreksi k JOIN penagihan p ON p.id = k.penagihan_id
         WHERE k.id = ? AND k.port_id <> p.port_id`, id))
            throw (0, aturanMaster_1.tolak)('penagihan_id', `penagihan ${PORT_LAIN} dengan koreksi`);
        if (await ada(conn, `SELECT 1 FROM penagihan_koreksi
         WHERE id = ? AND ABS(selisih - (nilai_koreksi - nilai_semula)) > 0.0001`, id))
            throw (0, aturanMaster_1.tolak)('selisih', 'harus sama dengan nilai_koreksi dikurangi nilai_semula');
        if (await ada(conn, `SELECT 1 FROM penagihan_koreksi_detail d
         JOIN penagihan_koreksi k ON k.id = d.koreksi_id
         JOIN penagihan_detail pd ON pd.id = d.penagihan_detail_id
         WHERE d.koreksi_id = ? AND pd.penagihan_id <> k.penagihan_id`, id))
            throw (0, aturanMaster_1.tolak)('detail', 'detail koreksi harus milik penagihan yang dikoreksi');
    },

    async pembayaran(conn, id) {
        const [[p]] = await conn.query('SELECT jenis, konsumen_id, maskapai_id, vendor_id, vendor_ra_id FROM pembayaran WHERE id = ?', [id]);
        if (p.jenis === 'PIUTANG' && p.konsumen_id == null)
            throw (0, aturanMaster_1.tolak)('konsumen_id', 'wajib diisi untuk pembayaran piutang');
        if (p.jenis === 'HUTANG' && p.maskapai_id == null && p.vendor_id == null && p.vendor_ra_id == null)
            throw (0, aturanMaster_1.tolak)('maskapai_id', 'pembayaran hutang wajib menyebut maskapai, vendor, atau vendor RA');
        for (const kolom of Object.keys(TABEL_PIHAK))
            if (p[kolom] != null)
                await cekPihakSatuPort(conn, 'pembayaran', id, kolom);
        // Detail hanya boleh melunasi penagihan satu port, pihak yang sama,
        // dan penagihannya tidak void.
        if (await ada(conn, `SELECT 1 FROM pembayaran_detail d
         JOIN pembayaran b ON b.id = d.pembayaran_id
         JOIN penagihan t ON t.id = d.penagihan_id
         WHERE d.pembayaran_id = ?
           AND (t.port_id <> b.port_id OR t.is_void = 1
             OR (b.konsumen_id IS NOT NULL AND t.konsumen_id <> b.konsumen_id)
             OR (b.maskapai_id IS NOT NULL AND t.maskapai_id <> b.maskapai_id)
             OR (b.vendor_id IS NOT NULL AND t.vendor_id <> b.vendor_id)
             OR (b.vendor_ra_id IS NOT NULL AND t.vendor_ra_id <> b.vendor_ra_id))`, id))
            throw (0, aturanMaster_1.tolak)('detail', 'penagihan pada detail harus satu port, pihak yang sama, dan tidak void');
        // [KONFIRMASI] Kumulatif pembayaran (non-void) tidak melebihi total
        // penagihan. Matikan bila kelebihan bayar memang diizinkan bisnis.
        if (await ada(conn, `SELECT 1 FROM pembayaran_detail d
         JOIN penagihan t ON t.id = d.penagihan_id
         WHERE d.pembayaran_id = ?
         GROUP BY d.penagihan_id, t.total
         HAVING (SELECT COALESCE(SUM(x.nilai_pembayaran + x.penyesuaian), 0)
                 FROM pembayaran_detail x
                 JOIN pembayaran y ON y.id = x.pembayaran_id
                 WHERE x.penagihan_id = d.penagihan_id AND y.is_void = 0) > t.total + 0.0001`, id))
            throw (0, aturanMaster_1.tolak)('detail', 'total pembayaran melebihi total penagihan');
    },

    async pembayaran_tunai(conn, id) {
        const [[p]] = await conn.query('SELECT konsumen_id, akun_id FROM pembayaran_tunai WHERE id = ?', [id]);
        if (p.konsumen_id != null)
            await cekPihakSatuPort(conn, 'pembayaran_tunai', id, 'konsumen_id');
        if (p.akun_id != null && (await ada(conn, `SELECT 1 FROM pembayaran_tunai t JOIN akun a ON a.id = t.akun_id
         WHERE t.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id)))
            throw (0, aturanMaster_1.tolak)('akun_id', 'akun harus postable dan aktif');
        if (await ada(conn, `SELECT 1 FROM pembayaran_tunai_detail d
         JOIN pembayaran_tunai t ON t.id = d.pembayaran_tunai_id
         LEFT JOIN tt_outgoing o ON o.id = d.tt_outgoing_id
         LEFT JOIN tt_incoming i ON i.id = d.tt_incoming_id
         WHERE d.pembayaran_tunai_id = ?
           AND (COALESCE(o.port_id, i.port_id) <> t.port_id)`, id))
            throw (0, aturanMaster_1.tolak)('detail', `TT pada detail ${PORT_LAIN} dengan nota`);
    },

    async deposit(conn, id) {
        const [[d]] = await conn.query('SELECT jenis, tipe, jumlah, konsumen_id, maskapai_id, vendor_ra_id, is_pending FROM deposit WHERE id = ?', [id]);
        const wajib = {
            KONSUMEN: 'konsumen_id',
            MASKAPAI: 'maskapai_id',
            RA: 'vendor_ra_id',
            // WAREHOUSE: [KONFIRMASI] pihak apa yang wajib? Tidak ada kolom vendor.
        };
        if (wajib[d.jenis] && d[wajib[d.jenis]] == null)
            throw (0, aturanMaster_1.tolak)(wajib[d.jenis], `wajib diisi untuk deposit ${d.jenis}`);
        for (const kolom of ['konsumen_id', 'maskapai_id', 'vendor_ra_id'])
            if (d[kolom] != null)
                await cekPihakSatuPort(conn, 'deposit', id, kolom);
        // [KONFIRMASI] jumlah selalu positif; arah ditentukan tipe. Bila KOREKSI
        // boleh bertanda negatif, longgarkan khusus tipe itu.
        if (!(Number(d.jumlah) > 0))
            throw (0, aturanMaster_1.tolak)('jumlah', 'harus lebih dari 0');
        // Pemakaian non-pending tidak boleh membuat saldo pihak ini negatif.
        // Rumus sama dengan routes/saldo: DEPOSIT - PEMAKAIAN + KOREKSI,
        // pending tidak mengurangi sisa.
        if (d.tipe.startsWith('PEMAKAIAN') && !d.is_pending) {
            const [[s]] = await conn.query(`SELECT COALESCE(SUM(CASE
           WHEN tipe = 'DEPOSIT' THEN jumlah
           WHEN tipe = 'KOREKSI' THEN jumlah
           WHEN is_pending = 0 THEN -jumlah ELSE 0 END), 0) AS sisa
         FROM deposit
         WHERE port_id = (SELECT port_id FROM deposit WHERE id = ?)
           AND jenis = ?
           AND konsumen_id <=> ? AND maskapai_id <=> ? AND vendor_ra_id <=> ?`, [id, d.jenis, d.konsumen_id, d.maskapai_id, d.vendor_ra_id]);
            if (Number(s.sisa) < -0.0001)
                throw (0, aturanMaster_1.tolak)('jumlah', 'pemakaian melebihi saldo deposit pihak ini');
        }
    },

    async checklist_maskapai(conn, id) {
        await cekPihakSatuPort(conn, 'checklist_maskapai', id, 'maskapai_id');
        const [[c]] = await conn.query('SELECT konsumen_id FROM checklist_maskapai WHERE id = ?', [id]);
        if (c.konsumen_id != null)
            await cekPihakSatuPort(conn, 'checklist_maskapai', id, 'konsumen_id');
    },

    async checklist_do(conn, id) {
        const [[c]] = await conn.query('SELECT maskapai_id, konsumen_id, vendor_ra_id FROM checklist_do WHERE id = ?', [id]);
        for (const kolom of ['maskapai_id', 'konsumen_id', 'vendor_ra_id'])
            if (c[kolom] != null)
                await cekPihakSatuPort(conn, 'checklist_do', id, kolom);
    },
};

async function periksa(conn, table, id) {
    await PERIKSA[table]?.(conn, id);
}

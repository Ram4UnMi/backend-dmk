"use strict";
// DRAF — aturan bisnis Accounting, mengikuti pola aturanRates supervisor:
// periksa(conn, table, id) dipanggil crudService di dalam transaksi setelah
// header+detail tersimpan; pelanggaran melempar tolak() (422 per field) dan
// seluruh transaksi batal.
//
// Versi JavaScript untuk sandbox lokal (src hasil salinan dist supervisor).
// Catatan skema: tabel akun TIDAK punya is_kas/is_bank lagi; klasifikasi
// kas/bank ada di default_akun_kas_bank (port_id, jenis KAS/BANK, akun_id).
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

// Akun terdaftar sebagai kas/bank jenis tertentu di port ini?
// [KONFIRMASI] Asumsi: akun kas/bank yang sah adalah yang didaftarkan di
// default_akun_kas_bank. Bila supervisor memakai penanda lain, sesuaikan.
async function terdaftarKasBank(conn, portId, jenis, akunId) {
    const [rows] = await conn.query('SELECT 1 FROM default_akun_kas_bank WHERE port_id = ? AND jenis = ? AND akun_id = ? LIMIT 1', [portId, jenis, akunId]);
    return rows.length > 0;
}

const PERIKSA = {
    async jurnal(conn, id) {
        const [[j]] = await conn.query('SELECT port_id, tipe, tgl_transaksi, akun_kas_bank_id, is_void FROM jurnal WHERE id = ?', [id]);
        // Jurnal void tidak divalidasi isinya. [KONFIRMASI] apakah void memang
        // boleh menyimpan jurnal tidak seimbang sebagai arsip?
        if (j.is_void)
            return;

        const [[ringkas]] = await conn.query(`SELECT COUNT(*) AS baris,
              COALESCE(SUM(debit), 0) AS debit,
              COALESCE(SUM(kredit), 0) AS kredit
       FROM jurnal_detail WHERE jurnal_id = ?`, [id]);
        if (Number(ringkas.baris) < 2)
            throw (0, aturanMaster_1.tolak)('detail', 'jurnal wajib punya minimal dua baris');
        if (Math.abs(Number(ringkas.debit) - Number(ringkas.kredit)) > 0.0001)
            throw (0, aturanMaster_1.tolak)('detail', 'total debit harus sama dengan total kredit');
        if (!(Number(ringkas.debit) > 0))
            throw (0, aturanMaster_1.tolak)('detail', 'total jurnal harus lebih dari 0');

        // Setiap baris: akun postable + aktif, satu port dan satu tanggal
        // dengan header-nya.
        if (await ada(conn, `SELECT 1 FROM jurnal_detail d
         JOIN jurnal j ON j.id = d.jurnal_id
         JOIN akun a ON a.id = d.akun_id
         WHERE d.jurnal_id = ?
           AND (a.is_postable = 0 OR a.is_aktif = 0
             OR d.port_id <> j.port_id
             OR d.tgl_transaksi <> j.tgl_transaksi)`, id))
            throw (0, aturanMaster_1.tolak)('detail', 'akun harus postable dan aktif, port dan tanggal sama dengan header');

        // Periode akuntansi yang sudah ditutup tidak boleh menerima jurnal.
        // [KONFIRMASI] Bila baris periode belum dibuat, dianggap terbuka.
        const [periode] = await conn.query(`SELECT 1 FROM periode_akuntansi
       WHERE port_id = ? AND tahun = YEAR(?) AND bulan = MONTH(?)
         AND status = 'CLOSED' LIMIT 1`, [j.port_id, j.tgl_transaksi, j.tgl_transaksi]);
        if (periode.length)
            throw (0, aturanMaster_1.tolak)('tgl_transaksi', 'periode akuntansi bulan ini sudah ditutup');

        // Jurnal KAS/BANK wajib menunjuk akun kas/bank yang terdaftar.
        if (j.tipe === 'KAS' || j.tipe === 'BANK') {
            if (j.akun_kas_bank_id == null)
                throw (0, aturanMaster_1.tolak)('akun_kas_bank_id', `wajib diisi untuk jurnal ${j.tipe}`);
            if (await ada(conn, `SELECT 1 FROM jurnal j JOIN akun a ON a.id = j.akun_kas_bank_id
           WHERE j.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id))
                throw (0, aturanMaster_1.tolak)('akun_kas_bank_id', `harus akun ${j.tipe.toLowerCase()} yang postable dan aktif`);
            if (!(await terdaftarKasBank(conn, j.port_id, j.tipe, j.akun_kas_bank_id)))
                throw (0, aturanMaster_1.tolak)('akun_kas_bank_id', `akun belum terdaftar sebagai ${j.tipe} di port ini (default_akun_kas_bank)`);
        }
    },

    async rekonsiliasi_bank(conn, id) {
        const [[r]] = await conn.query('SELECT port_id, akun_bank_id, saldo_awal, total_debit, total_kredit, saldo_akhir FROM rekonsiliasi_bank WHERE id = ?', [id]);
        if (await ada(conn, `SELECT 1 FROM rekonsiliasi_bank r JOIN akun a ON a.id = r.akun_bank_id
         WHERE r.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id))
            throw (0, aturanMaster_1.tolak)('akun_bank_id', 'harus akun bank yang postable dan aktif');
        if (!(await terdaftarKasBank(conn, r.port_id, 'BANK', r.akun_bank_id)))
            throw (0, aturanMaster_1.tolak)('akun_bank_id', 'akun belum terdaftar sebagai BANK di port ini (default_akun_kas_bank)');
        // [KONFIRMASI] Arah tanda: saldo_akhir = saldo_awal + debit - kredit
        // mengikuti sudut pandang buku perusahaan. Bila mengikuti rekening
        // koran bank, tandanya terbalik.
        const hitung = Number(r.saldo_awal) + Number(r.total_debit) - Number(r.total_kredit);
        if (Math.abs(Number(r.saldo_akhir) - hitung) > 0.0001)
            throw (0, aturanMaster_1.tolak)('saldo_akhir', 'harus sama dengan saldo_awal + total_debit - total_kredit');
        // Baris yang direkonsiliasi harus milik akun bank dan port yang sama.
        if (await ada(conn, `SELECT 1 FROM rekonsiliasi_bank_detail d
         JOIN rekonsiliasi_bank r ON r.id = d.rekonsiliasi_id
         JOIN jurnal_detail jd ON jd.id = d.jurnal_detail_id
         WHERE d.rekonsiliasi_id = ?
           AND (jd.akun_id <> r.akun_bank_id OR jd.port_id <> r.port_id)`, id))
            throw (0, aturanMaster_1.tolak)('detail', 'baris jurnal harus milik akun bank dan port yang sama');
    },

    async akun_saldo_awal(conn, id) {
        if (await ada(conn, `SELECT 1 FROM akun_saldo_awal s JOIN akun a ON a.id = s.akun_id
         WHERE s.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id))
            throw (0, aturanMaster_1.tolak)('akun_id', 'akun harus postable dan aktif');
        if (await ada(conn, `SELECT 1 FROM akun_saldo_awal
         WHERE id = ? AND debit > 0 AND kredit > 0`, id))
            throw (0, aturanMaster_1.tolak)('kredit', 'saldo awal hanya boleh di sisi debit atau kredit, tidak keduanya');
    },

    async default_akun(conn, id) {
        // PK komposit (port_id, kode_setting): id yang diterima periksa()
        // berbentuk "port_id,kode_setting" sesuai pola crudService.
        const [portId, kode] = String(id).split(',');
        const [rows] = await conn.query(`SELECT 1 FROM default_akun d JOIN akun a ON a.id = d.akun_id
       WHERE d.port_id = ? AND d.kode_setting = ?
         AND (a.is_postable = 0 OR a.is_aktif = 0) LIMIT 1`, [portId, kode]);
        if (rows.length)
            throw (0, aturanMaster_1.tolak)('akun_id', 'akun harus postable dan aktif');
    },

    async default_akun_kas_bank(conn, id) {
        // PK komposit (port_id, jenis, akun_id).
        const [portId, jenis, akunId] = String(id).split(',');
        const [rows] = await conn.query(`SELECT 1 FROM default_akun_kas_bank d JOIN akun a ON a.id = d.akun_id
       WHERE d.port_id = ? AND d.jenis = ? AND d.akun_id = ?
         AND (a.is_postable = 0 OR a.is_aktif = 0) LIMIT 1`, [portId, jenis, akunId]);
        if (rows.length)
            throw (0, aturanMaster_1.tolak)('akun_id', `harus akun ${String(jenis).toLowerCase()} yang postable dan aktif`);
    },
};

async function periksa(conn, table, id) {
    await PERIKSA[table]?.(conn, id);
}

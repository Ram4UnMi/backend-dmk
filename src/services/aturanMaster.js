"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.tolak = void 0;
exports.kodeOtomatis = kodeOtomatis;
exports.sebelumTambah = sebelumTambah;
exports.setelahHapus = setelahHapus;
exports.cekRentang = cekRentang;
exports.periksa = periksa;
const resources_1 = __importDefault(require("../config/resources"));
const http_1 = require("../utils/http");
const tolak = (field, message) => new http_1.ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field, message }]);
exports.tolak = tolak;
function hurufPertama(nama) {
    const m = String(nama ?? '').toUpperCase().match(/[A-Z0-9]/);
    if (!m)
        throw (0, exports.tolak)('nama', 'harus mengandung huruf atau angka');
    return m[0];
}
const KODE = {
    konsumen: { awalan: (d) => 'KS-' + hurufPertama(d.nama), digit: 3 },
    vendor: { awalan: (d) => 'VD-' + hurufPertama(d.nama), digit: 3 },
    vendor_ra: { awalan: (d) => 'VR-' + hurufPertama(d.nama), digit: 3 },
    port: { awalan: () => 'PR', digit: 5 },
    group_maskapai: { awalan: () => 'MG', digit: 5 },
    maskapai: { awalan: () => 'MP-', digit: 3 },
    jenis_specific_cargo: { awalan: () => 'SC-', digit: 3 },
};
const fields = new Map(resources_1.default
    .map((r) => [r.table, r.fields]));
for (const table of Object.keys(KODE)) {
    if (!fields.get(table)?.find((f) => f.name === 'kode')?.server) {
        throw new Error(`kode ${table} harus ditandai server di tools/generate.py`);
    }
}
function kodeOtomatis(table) {
    return table in KODE;
}
async function kodeBaru(conn, table, data) {
    const { awalan, digit } = KODE[table];
    const a = awalan(data);
    const [rows] = await conn.query(`SELECT MAX(CAST(SUBSTRING(kode, ?) AS UNSIGNED)) AS n FROM \`${table}\`
      WHERE kode LIKE ? AND SUBSTRING(kode, ?) REGEXP '^[0-9]+$'`, [a.length + 1, `${a}%`, a.length + 1]);
    return a + String(Number(rows[0].n ?? 0) + 1).padStart(digit, '0');
}
const SIFAT_TIPE = {
    1: { normal_balance: 'D', statement: 'B' },
    2: { normal_balance: 'K', statement: 'B' },
    3: { normal_balance: 'K', statement: 'B' },
    4: { normal_balance: 'K', statement: 'I' },
    5: { normal_balance: 'D', statement: 'I' },
};
async function hitungAkun(conn, data) {
    const noAkun = String(data.no_akun);
    if (data.parent_id == null) {
        const tipe = Number(data.tipe_akun);
        if (!SIFAT_TIPE[tipe])
            throw (0, exports.tolak)('tipe_akun', 'harus 1 sampai 5');
        if (!new RegExp(`^${tipe}\\.\\d+$`).test(noAkun))
            throw (0, exports.tolak)('no_akun', `harus berbentuk ${tipe}.<angka>`);
        return { ...SIFAT_TIPE[tipe], level: 1, is_postable: 1 };
    }
    const [rows] = await conn.query('SELECT * FROM akun WHERE id = ? FOR UPDATE', [data.parent_id]);
    const induk = rows[0];
    if (!induk) {
        throw new http_1.ApiError(422, 'FK_NOT_FOUND', 'Data yang dirujuk tidak ditemukan.', [{ field: 'parent_id', message: 'data yang dirujuk tidak ditemukan' }]);
    }
    if (!noAkun.startsWith(`${induk.no_akun}.`) || !/^\d+$/.test(noAkun.slice(induk.no_akun.length + 1))) {
        throw (0, exports.tolak)('no_akun', `harus diawali ${induk.no_akun}. lalu angka`);
    }
    const [[pakai]] = await conn.query(`SELECT EXISTS (SELECT 1 FROM jurnal_detail WHERE akun_id = ?)
         OR EXISTS (SELECT 1 FROM akun_saldo_awal WHERE akun_id = ?) AS terpakai`, [induk.id, induk.id]);
    if (pakai.terpakai)
        throw (0, exports.tolak)('parent_id', 'akun induk sudah dipakai jurnal atau punya saldo awal');
    await conn.query('UPDATE akun SET is_postable = 0 WHERE id = ?', [induk.id]);
    return {
        tipe_akun: induk.tipe_akun, normal_balance: induk.normal_balance, statement: induk.statement,
        level: induk.level + 1, is_postable: 1,
    };
}
async function sebelumTambah(conn, table, data) {
    const tambahan = {};
    if (kodeOtomatis(table))
        tambahan.kode = await kodeBaru(conn, table, data);
    if (table === 'akun')
        Object.assign(tambahan, await hitungAkun(conn, data));
    if (table === 'maskapai' && !data.format_smu && data.group_maskapai_id != null) {
        const [g] = await conn.query('SELECT format_smu FROM group_maskapai WHERE id = ?', [data.group_maskapai_id]);
        if (g[0]?.format_smu)
            tambahan.format_smu = g[0].format_smu;
    }
    return tambahan;
}
async function setelahHapus(conn, table, row) {
    if (table !== 'akun' || row.parent_id == null)
        return;
    const [sisa] = await conn.query('SELECT 1 FROM akun WHERE parent_id = ? LIMIT 1', [row.parent_id]);
    if (!sisa.length)
        await conn.query('UPDATE akun SET is_postable = 1 WHERE id = ?', [row.parent_id]);
}
function cekRentang(field, rows) {
    rows.forEach((r, i) => {
        if (!(Number(r.min) < Number(r.max)))
            throw (0, exports.tolak)(field, `rentang ${r.min}–${r.max}: awal harus lebih kecil dari akhir`);
        const prev = rows[i - 1];
        if (prev && Number(r.min) < Number(prev.max)) {
            throw (0, exports.tolak)(field, `rentang ${prev.min}–${prev.max} dan ${r.min}–${r.max} tumpang tindih`);
        }
    });
}
const PERIKSA = {
    async maskapai(conn, id) {
        const [[m]] = await conn.query('SELECT tipe_hitung_smu_per_kg FROM maskapai WHERE id = ?', [id]);
        const [ketentuan] = await conn.query('SELECT 1 FROM maskapai_ketentuan WHERE maskapai_id = ?', [id]);
        if (ketentuan.length !== 2)
            throw (0, exports.tolak)('ketentuan', 'ketentuan Direct dan Transit wajib diisi keduanya');
        const [rangeKg] = await conn.query('SELECT range_awal_kg AS min, range_akhir_kg AS max FROM maskapai_range_kg WHERE maskapai_id = ? ORDER BY range_awal_kg', [id]);
        if (rangeKg.length && m.tipe_hitung_smu_per_kg !== 2)
            throw (0, exports.tolak)('range_kg', 'range kg hanya untuk penghitungan Tipe 2');
        cekRentang('range_kg', rangeKg);
        const [heavy] = await conn.query('SELECT berat_min_kg AS min, berat_max_kg AS max FROM maskapai_surcharge_heavy WHERE maskapai_id = ? ORDER BY berat_min_kg', [id]);
        cekRentang('surcharge_heavy', heavy);
    },
    async konsumen(conn, id) {
        const [beda] = await conn.query(`SELECT 1 FROM konsumen_maskapai_diskon d
         JOIN konsumen k ON k.id = d.konsumen_id JOIN maskapai m ON m.id = d.maskapai_id
        WHERE d.konsumen_id = ? AND m.port_id <> k.port_id LIMIT 1`, [id]);
        if (beda.length)
            throw (0, exports.tolak)('maskapai_diskon', 'maskapai harus dari port yang sama dengan konsumen');
    },
    async group_maskapai(conn, id) {
        const [[g]] = await conn.query('SELECT divisor_berat_volume FROM group_maskapai WHERE id = ?', [id]);
        if (!(g.divisor_berat_volume > 0))
            throw (0, exports.tolak)('divisor_berat_volume', 'harus lebih dari 0');
    },
    async port(conn, id) {
        const [[p]] = await conn.query('SELECT p.kategori, h.kategori AS kategori_induk FROM port p LEFT JOIN port h ON h.id = p.head_office_id WHERE p.id = ?', [id]);
        if (p.kategori !== 'AGENT')
            return;
        if (p.kategori_induk !== 'CENTER')
            throw (0, exports.tolak)('head_office_id', 'Port Agent wajib berada di bawah Port Center');
        const [bawahan] = await conn.query('SELECT 1 FROM port WHERE head_office_id = ? LIMIT 1', [id]);
        if (bawahan.length)
            throw (0, exports.tolak)('kategori', 'port ini masih menjadi head office port lain');
    },
};
async function periksa(conn, table, id) {
    await PERIKSA[table]?.(conn, id);
}

import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { tolak } from './aturanMaster';

type Conn = PoolConnection;

// Aturan bisnis Accounting, mengikuti pola aturanRates: periksa(conn,
// table, id) dipanggil crudService di dalam transaksi setelah
// header+detail tersimpan; pelanggaran melempar tolak() (422 per field) dan
// seluruh transaksi batal.
//
// Catatan penyesuaian dengan layanan supervisor yang sudah ada:
// - jurnal.ts (postingJurnal/balikJurnal) sudah memvalidasi jurnal yang
//   dibuat lewat layanan (seimbang, debit XOR kredit tidak negatif,
//   periode tertutup, akun postable+aktif). Tetapi resource CRUD `jurnal`
//   tetap terbuka untuk jurnal manual Kas/Bank/Umum (menu AC.*), dan jalur
//   CRUD itu tidak melewati jurnal.ts — jadi pemeriksaan jurnal di sini
//   menjaga jalur CRUD dengan aturan yang sama, bukan duplikasi jalur
//   layanan.
// - default_akun dan default_akun_kas_bank TIDAK diperiksa di sini:
//   aturanMaster sudah memvalidasinya (kode_setting dikenal dari
//   DEFAULT_AKUN jurnal.ts, akun postable+aktif).
// - Tabel akun tidak punya is_kas/is_bank; klasifikasi kas/bank ada di
//   default_akun_kas_bank (port_id, jenis KAS/BANK, akun_id) — sesuai
//   screenshot "8. Preferences/1. Default Akun/1.png" aplikasi lama,
//   yang menunjukkan daftar KAS dan BANK terpisah.
// Aturan di bawah yang semula bertanda [KONFIRMASI] sudah diputuskan
// berdasarkan screenshot DMK v2.2.22.0, kode supervisor, dan nalar
// akuntansi umum; dasar bukti tiap aturan disebut di komentarnya
// (lihat juga CATATAN-PERUBAHAN-FINANCE-ACCOUNTING.md).

async function ada(conn: Conn, sql: string, id: unknown) {
  const [rows] = await conn.query<RowDataPacket[]>(`${sql} LIMIT 1`, [id]);
  return rows.length > 0;
}

// Akun terdaftar sebagai kas/bank jenis tertentu di port ini?
// Akun kas/bank yang sah adalah yang didaftarkan di
// default_akun_kas_bank (screenshot "8. Preferences/1. Default Akun/
// 1.png": daftar KAS dan BANK terpisah).
async function terdaftarKasBank(conn: Conn, portId: unknown, jenis: string, akunId: unknown) {
  const [rows] = await conn.query<RowDataPacket[]>(
    'SELECT 1 FROM default_akun_kas_bank WHERE port_id = ? AND jenis = ? AND akun_id = ? LIMIT 1',
    [portId, jenis, akunId]);
  return rows.length > 0;
}

const PERIKSA: Record<string, (conn: Conn, id: unknown) => Promise<void>> = {
  async jurnal(conn, id) {
    const [[j]] = await conn.query<RowDataPacket[]>(
      'SELECT port_id, tipe, tgl_transaksi, akun_kas_bank_id FROM jurnal WHERE id = ?',
      [id]);
    // Jurnal void tetap divalidasi penuh, termasuk keseimbangan: tidak
    // ada bukti screenshot tombol void jurnal (form Jurnal Umum hanya
    // Save/Cancel dengan Total Debit/Kredit), dan secara akuntansi void
    // adalah pembatalan, bukan arsip bebas, jadi jurnal void tetap
    // harus seimbang. Penolakan periode CLOSED di bawah juga berlaku
    // untuk void — membatalkan jurnal periode tertutup sebaiknya lewat
    // jurnal reversal di periode berjalan.

    const [[ringkas]] = await conn.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS baris,
              COALESCE(SUM(debit), 0) AS debit,
              COALESCE(SUM(kredit), 0) AS kredit
       FROM jurnal_detail WHERE jurnal_id = ?`, [id]);
    if (Number(ringkas.baris) < 2) throw tolak('detail', 'jurnal wajib punya minimal dua baris');
    if (Math.abs(Number(ringkas.debit) - Number(ringkas.kredit)) > 0.0001) {
      throw tolak('detail', 'total debit harus sama dengan total kredit');
    }
    if (!(Number(ringkas.debit) > 0)) throw tolak('detail', 'total jurnal harus lebih dari 0');

    // Setiap baris: akun postable + aktif, satu port dan satu tanggal
    // dengan header-nya, dan tepat satu sisi terisi (debit XOR kredit,
    // tidak negatif) — sama dengan aturan baris di jurnal.ts. Tanpa ini
    // jurnal bisa "seimbang" lewat baris debit negatif atau baris yang
    // mengisi kedua sisi sekaligus.
    if (await ada(conn, `SELECT 1 FROM jurnal_detail d
        JOIN jurnal j ON j.id = d.jurnal_id
        JOIN akun a ON a.id = d.akun_id
        WHERE d.jurnal_id = ?
          AND (a.is_postable = 0 OR a.is_aktif = 0
            OR d.port_id <> j.port_id
            OR d.tgl_transaksi <> j.tgl_transaksi
            OR d.debit < 0 OR d.kredit < 0
            OR (d.debit > 0 AND d.kredit > 0)
            OR (d.debit = 0 AND d.kredit = 0))`, id)) {
      throw tolak('detail', 'akun harus postable dan aktif, port dan tanggal sama dengan header, tiap baris tepat satu sisi (debit atau kredit) dan tidak negatif');
    }

    // Periode akuntansi yang sudah ditutup tidak boleh menerima jurnal,
    // sama dengan cekPeriode di jurnal.ts. Bila baris periode belum
    // dibuat, dianggap terbuka — terverifikasi kode supervisor
    // jurnal.ts (cekPeriode hanya menolak bila status CLOSED).
    const [periode] = await conn.query<RowDataPacket[]>(
      `SELECT 1 FROM periode_akuntansi
       WHERE port_id = ? AND tahun = YEAR(?) AND bulan = MONTH(?)
         AND status = 'CLOSED' LIMIT 1`,
      [j.port_id, j.tgl_transaksi, j.tgl_transaksi]);
    if (periode.length) throw tolak('tgl_transaksi', 'periode akuntansi bulan ini sudah ditutup');

    // Jurnal KAS/BANK wajib menunjuk akun kas/bank yang terdaftar.
    if (j.tipe === 'KAS' || j.tipe === 'BANK') {
      if (j.akun_kas_bank_id == null) {
        throw tolak('akun_kas_bank_id', `wajib diisi untuk jurnal ${j.tipe}`);
      }
      if (await ada(conn, `SELECT 1 FROM jurnal j JOIN akun a ON a.id = j.akun_kas_bank_id
          WHERE j.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id)) {
        throw tolak('akun_kas_bank_id', `harus akun ${String(j.tipe).toLowerCase()} yang postable dan aktif`);
      }
      if (!(await terdaftarKasBank(conn, j.port_id, j.tipe, j.akun_kas_bank_id))) {
        throw tolak('akun_kas_bank_id', `akun belum terdaftar sebagai ${j.tipe} di port ini (default_akun_kas_bank)`);
      }
    }
  },

  async rekonsiliasi_bank(conn, id) {
    const [[r]] = await conn.query<RowDataPacket[]>(
      'SELECT port_id, akun_bank_id, saldo_awal, total_debit, total_kredit, saldo_akhir FROM rekonsiliasi_bank WHERE id = ?',
      [id]);
    if (await ada(conn, `SELECT 1 FROM rekonsiliasi_bank r JOIN akun a ON a.id = r.akun_bank_id
        WHERE r.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id)) {
      throw tolak('akun_bank_id', 'harus akun bank yang postable dan aktif');
    }
    if (!(await terdaftarKasBank(conn, r.port_id, 'BANK', r.akun_bank_id))) {
      throw tolak('akun_bank_id', 'akun belum terdaftar sebagai BANK di port ini (default_akun_kas_bank)');
    }
    // Arah tanda: saldo_akhir = saldo_awal + debit - kredit mengikuti
    // sudut pandang buku perusahaan. Screenshot Rekonsiliasi Bank hanya
    // menunjukkan daftar transaksi Debit/Kredit tanpa saldo awal/akhir,
    // jadi arah ini dari nalar buku perusahaan (bukan rekening koran
    // bank, yang tandanya terbalik).
    const hitung = Number(r.saldo_awal) + Number(r.total_debit) - Number(r.total_kredit);
    if (Math.abs(Number(r.saldo_akhir) - hitung) > 0.0001) {
      throw tolak('saldo_akhir', 'harus sama dengan saldo_awal + total_debit - total_kredit');
    }
    // Baris yang direkonsiliasi harus milik akun bank dan port yang sama.
    if (await ada(conn, `SELECT 1 FROM rekonsiliasi_bank_detail d
        JOIN rekonsiliasi_bank r ON r.id = d.rekonsiliasi_id
        JOIN jurnal_detail jd ON jd.id = d.jurnal_detail_id
        WHERE d.rekonsiliasi_id = ?
          AND (jd.akun_id <> r.akun_bank_id OR jd.port_id <> r.port_id)`, id)) {
      throw tolak('detail', 'baris jurnal harus milik akun bank dan port yang sama');
    }
  },

  async akun_saldo_awal(conn, id) {
    if (await ada(conn, `SELECT 1 FROM akun_saldo_awal s JOIN akun a ON a.id = s.akun_id
        WHERE s.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id)) {
      throw tolak('akun_id', 'akun harus postable dan aktif');
    }
    if (await ada(conn, `SELECT 1 FROM akun_saldo_awal
        WHERE id = ? AND debit > 0 AND kredit > 0`, id)) {
      throw tolak('kredit', 'saldo awal hanya boleh di sisi debit atau kredit, tidak keduanya');
    }
  },
};

export async function periksa(conn: Conn, table: string, id: unknown) {
  await PERIKSA[table]?.(conn, id);
}

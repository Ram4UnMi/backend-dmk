import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { tolak } from './aturanMaster';

type Conn = PoolConnection;

// Aturan bisnis Finance, mengikuti pola aturanRates: periksa(conn, table, id)
// dipanggil crudService di dalam transaksi setelah header+detail tersimpan;
// pelanggaran melempar tolak() (422 per field) dan seluruh transaksi batal.
//
// Catatan penyesuaian dengan layanan supervisor yang sudah ada:
// - checklist.ts adalah checklist cargo (tt_outgoing_checklist), bukan
//   checklist_maskapai/checklist_do Finance, jadi aturan checklist di sini
//   tetap diperlukan.
// - nomorDokumen.ts baru melayani TT_OUTGOING/TT_INCOMING; nomor dokumen
//   Finance (no_penagihan, no_pembayaran, no_nota, no_bukti) belum dibuat
//   otomatis. Screenshot aplikasi lama menunjukkan nomor-nomor itu
//   "AUTO NUMBER", tetapi formatnya berbeda per dokumen (mis.
//   SUB/14/LDG/00044, SUB01/26.11/DMP/00082), jadi formatnya keputusan
//   supervisor. [KONFIRMASI] tersisa: format nomor dokumen Finance
//   otomatis dan hitung total di server — belum diimplementasikan.
// Aturan di bawah yang semula bertanda [KONFIRMASI] sudah diputuskan
// berdasarkan screenshot DMK v2.2.22.0 dan kode supervisor; dasar bukti
// tiap aturan disebut di komentarnya (lihat juga
// CATATAN-PERUBAHAN-FINANCE-ACCOUNTING.md).

async function ada(conn: Conn, sql: string, id: unknown) {
  const [rows] = await conn.query<RowDataPacket[]>(`${sql} LIMIT 1`, [id]);
  return rows.length > 0;
}

const PORT_LAIN = 'harus dari port yang sama';

// Pihak yang wajib terisi untuk tiap jenis penagihan.
const PIHAK_PENAGIHAN: Record<string, string> = {
  PIUTANG_OUTGOING: 'konsumen_id',
  PIUTANG_SMU: 'konsumen_id',
  PIUTANG_WH_INCOMING: 'konsumen_id',
  PIUTANG_WH_OUTGOING: 'konsumen_id',
  HUTANG_MASKAPAI: 'maskapai_id',
  HUTANG_VENDOR: 'vendor_id',
  // HUTANG_LOADING pihaknya MASKAPAI, bukan vendor RA: screenshot
  // "4. Finance/3. Penagihan Hutang/3. Penagihan Loading/1.png" (kolom +
  // filter Maskapai) dan "2.png" (dropdown Maskapai pada form).
  HUTANG_LOADING: 'maskapai_id',
};

const TABEL_PIHAK: Record<string, string> = {
  konsumen_id: 'konsumen',
  maskapai_id: 'maskapai',
  vendor_id: 'vendor',
  vendor_ra_id: 'vendor_ra',
};

async function cekPihakSatuPort(conn: Conn, tabel: string, id: unknown, kolom: string) {
  const pihak = TABEL_PIHAK[kolom];
  if (await ada(conn, `SELECT 1 FROM ${tabel} t JOIN ${pihak} p ON p.id = t.${kolom}
        WHERE t.id = ? AND p.port_id <> t.port_id`, id)) {
    throw tolak(kolom, `${pihak.replace('_', ' ')} ${PORT_LAIN}`);
  }
}

const PERIKSA: Record<string, (conn: Conn, id: unknown) => Promise<void>> = {
  async penagihan(conn, id) {
    const [[p]] = await conn.query<RowDataPacket[]>(
      'SELECT jenis, konsumen_id, maskapai_id, vendor_id, vendor_ra_id, periode_dari, periode_sampai FROM penagihan WHERE id = ?',
      [id]);
    const wajib = PIHAK_PENAGIHAN[p.jenis];
    if (wajib && p[wajib] == null) throw tolak(wajib, `wajib diisi untuk penagihan ${p.jenis}`);
    for (const kolom of Object.keys(TABEL_PIHAK)) {
      if (p[kolom] != null) await cekPihakSatuPort(conn, 'penagihan', id, kolom);
    }
    if (p.periode_dari && p.periode_sampai && p.periode_dari > p.periode_sampai) {
      throw tolak('periode_sampai', 'tidak boleh sebelum periode_dari');
    }
    // Detail TT harus dari port yang sama dengan penagihan.
    if (await ada(conn, `SELECT 1 FROM penagihan_detail d
        JOIN penagihan p ON p.id = d.penagihan_id
        LEFT JOIN tt_outgoing o ON o.id = d.tt_outgoing_id
        LEFT JOIN tt_incoming i ON i.id = d.tt_incoming_id
        WHERE d.penagihan_id = ?
          AND (COALESCE(o.port_id, i.port_id) <> p.port_id)`, id)) {
      throw tolak('detail', `TT pada detail ${PORT_LAIN} dengan penagihan`);
    }
  },

  async penagihan_koreksi(conn, id) {
    // Koreksi harus satu port dengan penagihan asalnya, dan selisih adalah
    // identitas aritmetika nilai_koreksi - nilai_semula.
    if (await ada(conn, `SELECT 1 FROM penagihan_koreksi k JOIN penagihan p ON p.id = k.penagihan_id
        WHERE k.id = ? AND k.port_id <> p.port_id`, id)) {
      throw tolak('penagihan_id', `penagihan ${PORT_LAIN} dengan koreksi`);
    }
    if (await ada(conn, `SELECT 1 FROM penagihan_koreksi
        WHERE id = ? AND ABS(selisih - (nilai_koreksi - nilai_semula)) > 0.0001`, id)) {
      throw tolak('selisih', 'harus sama dengan nilai_koreksi dikurangi nilai_semula');
    }
    if (await ada(conn, `SELECT 1 FROM penagihan_koreksi_detail d
        JOIN penagihan_koreksi k ON k.id = d.koreksi_id
        JOIN penagihan_detail pd ON pd.id = d.penagihan_detail_id
        WHERE d.koreksi_id = ? AND pd.penagihan_id <> k.penagihan_id`, id)) {
      throw tolak('detail', 'detail koreksi harus milik penagihan yang dikoreksi');
    }
  },

  async pembayaran(conn, id) {
    const [[p]] = await conn.query<RowDataPacket[]>(
      'SELECT jenis, konsumen_id, maskapai_id, vendor_id, vendor_ra_id FROM pembayaran WHERE id = ?',
      [id]);
    if (p.jenis === 'PIUTANG' && p.konsumen_id == null) {
      throw tolak('konsumen_id', 'wajib diisi untuk pembayaran piutang');
    }
    // Pembayaran hutang loading pihaknya maskapai (screenshot
    // "5. Pembayaran Hutang/3. Pembayaran Loading/2.png": dropdown
    // Maskapai); jalur ini tidak memaksa vendor_ra_id — maskapai_id
    // yang terisi dicocokkan ke penagihan pada pemeriksaan detail.
    if (p.jenis === 'HUTANG' && p.maskapai_id == null && p.vendor_id == null && p.vendor_ra_id == null) {
      throw tolak('maskapai_id', 'pembayaran hutang wajib menyebut maskapai, vendor, atau vendor RA');
    }
    for (const kolom of Object.keys(TABEL_PIHAK)) {
      if (p[kolom] != null) await cekPihakSatuPort(conn, 'pembayaran', id, kolom);
    }
    // Detail hanya boleh melunasi penagihan satu port, pihak yang sama,
    // jenis yang sekeluarga (PIUTANG<->PIUTANG_*, HUTANG<->HUTANG_*),
    // dan penagihannya tidak void. Perbandingan pihak memakai <=>
    // (null-safe): <> biasa menghasilkan NULL bila pihak penagihan
    // kosong, sehingga ketidakcocokan lolos tanpa terdeteksi.
    if (await ada(conn, `SELECT 1 FROM pembayaran_detail d
        JOIN pembayaran b ON b.id = d.pembayaran_id
        JOIN penagihan t ON t.id = d.penagihan_id
        WHERE d.pembayaran_id = ?
          AND (t.port_id <> b.port_id OR t.is_void = 1
            OR (b.jenis = 'PIUTANG' AND t.jenis NOT LIKE 'PIUTANG%')
            OR (b.jenis = 'HUTANG' AND t.jenis NOT LIKE 'HUTANG%')
            OR (b.konsumen_id IS NOT NULL AND NOT (t.konsumen_id <=> b.konsumen_id))
            OR (b.maskapai_id IS NOT NULL AND NOT (t.maskapai_id <=> b.maskapai_id))
            OR (b.vendor_id IS NOT NULL AND NOT (t.vendor_id <=> b.vendor_id))
            OR (b.vendor_ra_id IS NOT NULL AND NOT (t.vendor_ra_id <=> b.vendor_ra_id)))`, id)) {
      throw tolak('detail', 'penagihan pada detail harus satu port, pihak dan jenis yang sama, dan tidak void');
    }
    // Kumulatif pembayaran (non-void) tidak melebihi total penagihan:
    // form Pembayaran Piutang (screenshot "4. Pembayaran Piutang/
    // 1. Konsumen/2.png") hanya punya Sisa Piutang/Penyesuaian/Diskon/
    // Grand Total, tidak ada kolom lebih bayar, jadi cap tetap.
    if (await ada(conn, `SELECT 1 FROM pembayaran_detail d
        JOIN penagihan t ON t.id = d.penagihan_id
        WHERE d.pembayaran_id = ?
        GROUP BY d.penagihan_id, t.total
        HAVING (SELECT COALESCE(SUM(x.nilai_pembayaran + x.penyesuaian), 0)
                FROM pembayaran_detail x
                JOIN pembayaran y ON y.id = x.pembayaran_id
                WHERE x.penagihan_id = d.penagihan_id AND y.is_void = 0) > t.total + 0.0001`, id)) {
      throw tolak('detail', 'total pembayaran melebihi total penagihan');
    }
  },

  async pembayaran_tunai(conn, id) {
    const [[p]] = await conn.query<RowDataPacket[]>(
      'SELECT konsumen_id, akun_id FROM pembayaran_tunai WHERE id = ?', [id]);
    if (p.konsumen_id != null) await cekPihakSatuPort(conn, 'pembayaran_tunai', id, 'konsumen_id');
    if (p.akun_id != null && await ada(conn, `SELECT 1 FROM pembayaran_tunai t JOIN akun a ON a.id = t.akun_id
        WHERE t.id = ? AND (a.is_postable = 0 OR a.is_aktif = 0)`, id)) {
      throw tolak('akun_id', 'akun harus postable dan aktif');
    }
    if (await ada(conn, `SELECT 1 FROM pembayaran_tunai_detail d
        JOIN pembayaran_tunai t ON t.id = d.pembayaran_tunai_id
        LEFT JOIN tt_outgoing o ON o.id = d.tt_outgoing_id
        LEFT JOIN tt_incoming i ON i.id = d.tt_incoming_id
        WHERE d.pembayaran_tunai_id = ?
          AND (COALESCE(o.port_id, i.port_id) <> t.port_id)`, id)) {
      throw tolak('detail', `TT pada detail ${PORT_LAIN} dengan nota`);
    }
  },

  async deposit(conn, id) {
    const [[d]] = await conn.query<RowDataPacket[]>(
      'SELECT jenis, tipe, jumlah, konsumen_id, maskapai_id, vendor_ra_id, is_pending FROM deposit WHERE id = ?',
      [id]);
    const wajib: Record<string, string> = {
      KONSUMEN: 'konsumen_id',
      MASKAPAI: 'maskapai_id',
      RA: 'vendor_ra_id',
    };
    if (wajib[d.jenis] && d[wajib[d.jenis]] == null) {
      throw tolak(wajib[d.jenis], `wajib diisi untuk deposit ${d.jenis}`);
    }
    // Deposit WAREHOUSE tanpa pihak: screenshot "6. Deposit/
    // 3. Deposit Warehouse/1.png" dan "2.png" hanya menunjukkan Port
    // Center, tanpa kolom pihak, jadi pihak yang terisi ditolak.
    if (d.jenis === 'WAREHOUSE') {
      for (const kolom of ['konsumen_id', 'maskapai_id', 'vendor_ra_id']) {
        if (d[kolom] != null) {
          throw tolak(kolom, 'deposit WAREHOUSE tidak memakai pihak');
        }
      }
    }
    for (const kolom of ['konsumen_id', 'maskapai_id', 'vendor_ra_id']) {
      if (d[kolom] != null) await cekPihakSatuPort(conn, 'deposit', id, kolom);
    }
    // Jumlah tipe lain selalu positif (arah ditentukan tipe). KOREKSI
    // adalah tipe baru skema supervisor (dropdown tipe pada screenshot
    // warehouse hanya Deposit/Pemakaian Incoming/Pemakaian Outgoing);
    // koreksi harus bisa mengurangi saldo, jadi jumlahnya boleh
    // negatif, tetapi tidak boleh nol.
    if (d.tipe === 'KOREKSI') {
      if (Number(d.jumlah) === 0) throw tolak('jumlah', 'koreksi tidak boleh 0');
    } else if (!(Number(d.jumlah) > 0)) {
      throw tolak('jumlah', 'harus lebih dari 0');
    }
    // Sisa saldo pihak ini (termasuk baris yang sedang diperiksa),
    // semantik screenshot ringkasan warehouse: "Sisa Deposit" TIDAK
    // dikurangi pemakaian pending; pending hanya mengurangi
    // "Est. Sisa Deposit" (terverifikasi: 2.923.916.015 - 13.379.385 -
    // 88.347.546 = 2.822.189.084). Ini BERBEDA dari routes/saldo.js
    // supervisor, yang sisa_deposit-nya mengurangi semua pemakaian
    // termasuk pending (total_pending dilaporkan terpisah) — file
    // supervisor itu tidak diubah di sini, penyelarasananya dicatat di
    // CATATAN-PERUBAHAN-FINANCE-ACCOUNTING.md.
    const sisaSaldo = async () => {
      const [[s]] = await conn.query<RowDataPacket[]>(
        `SELECT COALESCE(SUM(CASE
           WHEN tipe IN ('DEPOSIT', 'KOREKSI') THEN jumlah
           WHEN tipe IN ('PEMAKAIAN_INCOMING', 'PEMAKAIAN_OUTGOING')
             AND is_pending = 0 THEN -jumlah
           ELSE 0 END), 0) AS sisa
         FROM deposit
         WHERE port_id = (SELECT port_id FROM deposit WHERE id = ?)
           AND jenis = ?
           AND konsumen_id <=> ? AND maskapai_id <=> ? AND vendor_ra_id <=> ?`,
        [id, d.jenis, d.konsumen_id, d.maskapai_id, d.vendor_ra_id]);
      return Number(s.sisa);
    };
    // Pemakaian pending sendiri tidak diblokir dan tidak mengurangi
    // sisa di atas, jadi tidak memblokir pemakaian sah berikutnya;
    // pemakaian non-pending tidak boleh membuat sisa negatif.
    if (String(d.tipe).startsWith('PEMAKAIAN') && !d.is_pending) {
      if (await sisaSaldo() < -0.0001) {
        throw tolak('jumlah', 'pemakaian melebihi saldo deposit pihak ini');
      }
    }
    // Koreksi (termasuk yang negatif) tidak boleh membuat sisa saldo
    // pihak ini negatif.
    if (d.tipe === 'KOREKSI' && await sisaSaldo() < -0.0001) {
      throw tolak('jumlah', 'koreksi membuat saldo deposit pihak ini negatif');
    }
  },

  async checklist_maskapai(conn, id) {
    await cekPihakSatuPort(conn, 'checklist_maskapai', id, 'maskapai_id');
    const [[c]] = await conn.query<RowDataPacket[]>(
      'SELECT konsumen_id FROM checklist_maskapai WHERE id = ?', [id]);
    if (c.konsumen_id != null) await cekPihakSatuPort(conn, 'checklist_maskapai', id, 'konsumen_id');
  },

  async checklist_do(conn, id) {
    const [[c]] = await conn.query<RowDataPacket[]>(
      'SELECT maskapai_id, konsumen_id, vendor_ra_id FROM checklist_do WHERE id = ?', [id]);
    for (const kolom of ['maskapai_id', 'konsumen_id', 'vendor_ra_id']) {
      if (c[kolom] != null) await cekPihakSatuPort(conn, 'checklist_do', id, kolom);
    }
  },
};

export async function periksa(conn: Conn, table: string, id: unknown) {
  await PERIKSA[table]?.(conn, id);
}

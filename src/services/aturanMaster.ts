import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import resources from '../config/resources';
import { ApiError } from '../utils/http';
import { DEFAULT_AKUN } from './jurnal';

type Data = Record<string, unknown>;
type Conn = PoolConnection;

export const tolak = (field: string, message: string) =>
  new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field, message }]);

function hurufPertama(nama: unknown) {
  const m = String(nama ?? '').toUpperCase().match(/[A-Z0-9]/);
  if (!m) throw tolak('nama', 'harus mengandung huruf atau angka');
  return m[0];
}

const KODE: Record<string, { awalan: (d: Data) => string; digit: number }> = {
  konsumen: { awalan: (d) => 'KS-' + hurufPertama(d.nama), digit: 3 },
  vendor: { awalan: (d) => 'VD-' + hurufPertama(d.nama), digit: 3 },
  vendor_ra: { awalan: (d) => 'VR-' + hurufPertama(d.nama), digit: 3 },
  port: { awalan: () => 'PR', digit: 5 },
  group_maskapai: { awalan: () => 'MG', digit: 5 },
  maskapai: { awalan: () => 'MP-', digit: 3 },
  jenis_specific_cargo: { awalan: () => 'SC-', digit: 3 },
};

const fields = new Map((resources as unknown as { table: string; fields: { name: string; server?: boolean }[] }[])
  .map((r) => [r.table, r.fields]));
for (const table of Object.keys(KODE)) {
  if (!fields.get(table)?.find((f) => f.name === 'kode')?.server) {
    throw new Error(`kode ${table} harus ditandai server di tools/generate.py`);
  }
}

export function kodeOtomatis(table: string) {
  return table in KODE;
}

async function kodeBaru(conn: Conn, table: string, data: Data) {
  const { awalan, digit } = KODE[table];
  const a = awalan(data);
  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT MAX(CAST(SUBSTRING(kode, ?) AS UNSIGNED)) AS n FROM \`${table}\`
      WHERE kode LIKE ? AND SUBSTRING(kode, ?) REGEXP '^[0-9]+$'`,
    [a.length + 1, `${a}%`, a.length + 1]);
  return a + String(Number(rows[0].n ?? 0) + 1).padStart(digit, '0');
}

const SIFAT_TIPE: Record<number, { normal_balance: string; statement: string }> = {
  1: { normal_balance: 'D', statement: 'B' },
  2: { normal_balance: 'K', statement: 'B' },
  3: { normal_balance: 'K', statement: 'B' },
  4: { normal_balance: 'K', statement: 'I' },
  5: { normal_balance: 'D', statement: 'I' },
};

async function hitungAkun(conn: Conn, data: Data) {
  const noAkun = String(data.no_akun);
  if (data.parent_id == null) {
    const tipe = Number(data.tipe_akun);
    if (!SIFAT_TIPE[tipe]) throw tolak('tipe_akun', 'harus 1 sampai 5');
    if (!new RegExp(`^${tipe}\\.\\d+$`).test(noAkun)) throw tolak('no_akun', `harus berbentuk ${tipe}.<angka>`);
    return { ...SIFAT_TIPE[tipe], level: 1, is_postable: 1 };
  }
  const [rows] = await conn.query<RowDataPacket[]>('SELECT * FROM akun WHERE id = ? FOR UPDATE', [data.parent_id]);
  const induk = rows[0];
  if (!induk) {
    throw new ApiError(422, 'FK_NOT_FOUND', 'Data yang dirujuk tidak ditemukan.',
      [{ field: 'parent_id', message: 'data yang dirujuk tidak ditemukan' }]);
  }
  if (!noAkun.startsWith(`${induk.no_akun}.`) || !/^\d+$/.test(noAkun.slice(induk.no_akun.length + 1))) {
    throw tolak('no_akun', `harus diawali ${induk.no_akun}. lalu angka`);
  }
  const [[pakai]] = await conn.query<RowDataPacket[]>(
    `SELECT EXISTS (SELECT 1 FROM jurnal_detail WHERE akun_id = ?)
         OR EXISTS (SELECT 1 FROM akun_saldo_awal WHERE akun_id = ?) AS terpakai`, [induk.id, induk.id]);
  if (pakai.terpakai) throw tolak('parent_id', 'akun induk sudah dipakai jurnal atau punya saldo awal');
  await conn.query('UPDATE akun SET is_postable = 0 WHERE id = ?', [induk.id]);
  return {
    tipe_akun: induk.tipe_akun, normal_balance: induk.normal_balance, statement: induk.statement,
    level: induk.level + 1, is_postable: 1,
  };
}

export async function sebelumTambah(conn: Conn, table: string, data: Data): Promise<Data> {
  const tambahan: Data = {};
  if (kodeOtomatis(table)) tambahan.kode = await kodeBaru(conn, table, data);
  if (table === 'akun') Object.assign(tambahan, await hitungAkun(conn, data));
  if (table === 'maskapai' && !data.format_smu && data.group_maskapai_id != null) {
    const [g] = await conn.query<RowDataPacket[]>('SELECT format_smu FROM group_maskapai WHERE id = ?', [data.group_maskapai_id]);
    if (g[0]?.format_smu) tambahan.format_smu = g[0].format_smu;
  }
  return tambahan;
}

export async function setelahHapus(conn: Conn, table: string, row: Data) {
  if (table === 'checklist_incoming' && row.tt_incoming_id != null) throw sudahBerTt();
  if (table !== 'akun' || row.parent_id == null) return;
  const [sisa] = await conn.query<RowDataPacket[]>('SELECT 1 FROM akun WHERE parent_id = ? LIMIT 1', [row.parent_id]);
  if (!sisa.length) await conn.query('UPDATE akun SET is_postable = 1 WHERE id = ?', [row.parent_id]);
}

export function cekRentang(field: string, rows: RowDataPacket[]) {
  rows.forEach((r, i) => {
    if (!(Number(r.min) < Number(r.max))) throw tolak(field, `rentang ${r.min}–${r.max}: awal harus lebih kecil dari akhir`);
    const prev = rows[i - 1];
    if (prev && Number(r.min) < Number(prev.max)) {
      throw tolak(field, `rentang ${prev.min}–${prev.max} dan ${r.min}–${r.max} tumpang tindih`);
    }
  });
}

// Tautan Google Maps hasil fitur Bagikan; dibatasi domain Google agar tidak jadi iframe sembarangan.
export function mapsUrlValid(nilai: unknown): boolean {
  if (nilai == null || String(nilai).trim() === '') return true;
  let u: URL;
  try {
    u = new URL(String(nilai).trim());
  } catch {
    return false;
  }
  if (u.protocol !== 'https:') return false;
  const host = u.hostname.toLowerCase();
  if (host === 'maps.app.goo.gl') return true;
  if (host === 'goo.gl') return u.pathname.startsWith('/maps');
  if (host === 'maps.google.com' || host.startsWith('maps.google.')) return true;
  if (host === 'www.google.com' || host === 'google.com' || host.startsWith('www.google.') || host.startsWith('google.')) {
    return u.pathname.startsWith('/maps');
  }
  return false;
}

const sudahBerTt = () => new ApiError(409, 'SUDAH_BER_TT', 'Checklist sudah dibuatkan TT Incoming; void TT dulu.');

const PERIKSA: Record<string, (conn: Conn, id: unknown) => Promise<void>> = {
  async checklist_incoming(conn, id) {
    const [[c]] = await conn.query<RowDataPacket[]>(
      `SELECT c.tt_incoming_id, c.jenis_cargo, c.jenis_specific_cargo_id, c.port_id, m.port_id AS port_maskapai, k.port_id AS port_konsumen
         FROM checklist_incoming c JOIN maskapai m ON m.id = c.maskapai_id LEFT JOIN konsumen k ON k.id = c.konsumen_id
        WHERE c.id = ?`, [id]);
    if (c.tt_incoming_id != null) throw sudahBerTt();
    if (c.port_maskapai !== c.port_id) throw tolak('maskapai_id', 'harus maskapai port yang sama');
    if (c.port_konsumen != null && c.port_konsumen !== c.port_id) throw tolak('konsumen_id', 'harus konsumen port yang sama');
    if ((c.jenis_cargo === 'SPECIFIC') !== (c.jenis_specific_cargo_id != null)) {
      throw tolak('jenis_specific_cargo_id', 'wajib diisi untuk cargo specific dan kosong untuk general');
    }
  },
  async maskapai(conn, id) {
    const [[m]] = await conn.query<RowDataPacket[]>('SELECT tipe_hitung_smu_per_kg FROM maskapai WHERE id = ?', [id]);
    const [ketentuan] = await conn.query<RowDataPacket[]>('SELECT 1 FROM maskapai_ketentuan WHERE maskapai_id = ?', [id]);
    if (ketentuan.length !== 2) throw tolak('ketentuan', 'ketentuan Direct dan Transit wajib diisi keduanya');
    const [rangeKg] = await conn.query<RowDataPacket[]>(
      'SELECT range_awal_kg AS min, range_akhir_kg AS max FROM maskapai_range_kg WHERE maskapai_id = ? ORDER BY range_awal_kg', [id]);
    if (rangeKg.length && m.tipe_hitung_smu_per_kg !== 2) throw tolak('range_kg', 'range kg hanya untuk penghitungan Tipe 2');
    cekRentang('range_kg', rangeKg);
    const [heavy] = await conn.query<RowDataPacket[]>(
      'SELECT berat_min_kg AS min, berat_max_kg AS max FROM maskapai_surcharge_heavy WHERE maskapai_id = ? ORDER BY berat_min_kg', [id]);
    cekRentang('surcharge_heavy', heavy);
  },
  async konsumen(conn, id) {
    const [beda] = await conn.query<RowDataPacket[]>(
      `SELECT 1 FROM konsumen_maskapai_diskon d
         JOIN konsumen k ON k.id = d.konsumen_id JOIN maskapai m ON m.id = d.maskapai_id
        WHERE d.konsumen_id = ? AND m.port_id <> k.port_id LIMIT 1`, [id]);
    if (beda.length) throw tolak('maskapai_diskon', 'maskapai harus dari port yang sama dengan konsumen');
    // Satu baris per periode diskon (MOU bisa dijadwalkan); periode sesama maskapai tidak boleh tumpang tindih.
    // Tanggal kosong = tak terbatas (data lama berlaku selalu).
    const [diskon] = await conn.query<RowDataPacket[]>(
      `SELECT maskapai_id, diskon_persen, berlaku_dari, berlaku_sampai FROM konsumen_maskapai_diskon
        WHERE konsumen_id = ? ORDER BY maskapai_id, berlaku_dari`, [id]);
    for (const d of diskon) {
      if (!(Number(d.diskon_persen) >= 0 && Number(d.diskon_persen) <= 100)) {
        throw tolak('maskapai_diskon', 'diskon_persen harus 0 sampai 100');
      }
      if (d.berlaku_dari && d.berlaku_sampai && String(d.berlaku_dari) > String(d.berlaku_sampai)) {
        throw tolak('maskapai_diskon', 'berlaku_dari tidak boleh sesudah berlaku_sampai');
      }
    }
    for (let i = 0; i < diskon.length; i++) {
      for (let j = i + 1; j < diskon.length; j++) {
        const a = diskon[i];
        const b = diskon[j];
        if (a.maskapai_id !== b.maskapai_id) continue;
        const aDari = a.berlaku_dari ? String(a.berlaku_dari) : '0000-01-01';
        const aSampai = a.berlaku_sampai ? String(a.berlaku_sampai) : '9999-12-31';
        const bDari = b.berlaku_dari ? String(b.berlaku_dari) : '0000-01-01';
        const bSampai = b.berlaku_sampai ? String(b.berlaku_sampai) : '9999-12-31';
        if (aDari <= bSampai && bDari <= aSampai) {
          throw tolak('maskapai_diskon', 'periode diskon untuk maskapai yang sama tumpang tindih');
        }
      }
    }
  },
  async group_maskapai(conn, id) {
    const [[g]] = await conn.query<RowDataPacket[]>('SELECT divisor_berat_volume FROM group_maskapai WHERE id = ?', [id]);
    if (!(g.divisor_berat_volume > 0)) throw tolak('divisor_berat_volume', 'harus lebih dari 0');
  },
  async port(conn, id) {
    const [[p]] = await conn.query<RowDataPacket[]>(
      `SELECT p.kategori, p.lat, p.lng, p.radius_m, p.maps_url, h.kategori AS kategori_induk
         FROM port p LEFT JOIN port h ON h.id = p.head_office_id WHERE p.id = ?`, [id]);
    if (p.lat != null && !(Number(p.lat) >= -90 && Number(p.lat) <= 90)) throw tolak('lat', 'harus -90 sampai 90');
    if (p.lng != null && !(Number(p.lng) >= -180 && Number(p.lng) <= 180)) throw tolak('lng', 'harus -180 sampai 180');
    if (p.radius_m != null && !(Number(p.radius_m) >= 0)) throw tolak('radius_m', 'tidak boleh negatif');
    if (!mapsUrlValid(p.maps_url)) throw tolak('maps_url', 'harus tautan Google Maps (https) hasil fitur Bagikan');
    if (p.kategori !== 'AGENT') return;
    if (p.kategori_induk !== 'CENTER') throw tolak('head_office_id', 'Port Agent wajib berada di bawah Port Center');
    const [bawahan] = await conn.query<RowDataPacket[]>('SELECT 1 FROM port WHERE head_office_id = ? LIMIT 1', [id]);
    if (bawahan.length) throw tolak('kategori', 'port ini masih menjadi head office port lain');
  },
  async default_akun(conn, id) {
    const [portId, kode] = String(id).split(',');
    if (!(kode in DEFAULT_AKUN)) throw tolak('kode_setting', 'bukan kunci Default Akun yang dikenal');
    await cekAkunPosting(conn,
      'SELECT a.is_postable, a.is_aktif FROM default_akun d JOIN akun a ON a.id = d.akun_id WHERE d.port_id = ? AND d.kode_setting = ?',
      [portId, kode]);
  },
  async default_akun_kas_bank(conn, id) {
    await cekAkunPosting(conn, 'SELECT is_postable, is_aktif FROM akun WHERE id = ?', [String(id).split(',')[2]]);
  },
};

async function cekAkunPosting(conn: Conn, sql: string, params: unknown[]) {
  const [[a]] = await conn.query<RowDataPacket[]>(sql, params);
  if (!a?.is_postable) throw tolak('akun_id', 'akun induk tidak bisa dipakai — pilih akun yang bisa diposting');
  if (!a.is_aktif) throw tolak('akun_id', 'akun nonaktif tidak bisa dipakai');
}

export async function periksa(conn: Conn, table: string, id: unknown) {
  await PERIKSA[table]?.(conn, id);
}

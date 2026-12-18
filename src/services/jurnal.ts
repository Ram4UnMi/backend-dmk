import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { desimal, jumlah, teks } from './uang';

type Conn = PoolConnection;

export const DEFAULT_AKUN = {
  PIUTANG_UMUM: 'Piutang Umum',
  PIUTANG_TITIPAN_SMU: 'Piutang Titipan SMU',
  PIUTANG_WH_OUTGOING: 'Piutang WH Outgoing',
  PIUTANG_WH_INCOMING: 'Piutang WH Incoming',
  UM_WAREHOUSE: 'Uang Muka Warehouse',
  UM_WH_INCOMING: 'Uang Muka WH Incoming',
  UM_WH_OUTGOING: 'Uang Muka WH Outgoing',
  UM_MASKAPAI: 'Uang Muka Maskapai',
  UM_RA_OUTGOING: 'Uang Muka RA Outgoing',
  UM_PPH23_MASKAPAI: 'Uang Muka PPh 23 Maskapai',
  UM_PPH23_KONSUMEN: 'Uang Muka PPh 23 Konsumen',
  HUTANG_VENDOR: 'Hutang Vendor',
  HUTANG_SMU: 'Hutang SMU',
  HUTANG_SMU_DOKUMEN: 'Hutang SMU Dokumen',
  HUTANG_WAREHOUSE: 'Hutang Warehouse',
  HUTANG_WH_DOKUMEN: 'Hutang WH Dokumen',
  HUTANG_RA: 'Hutang RA',
  HUTANG_VOID_SMU: 'Hutang Void SMU',
  HUTANG_LAIN: 'Hutang Lain-lain',
  HUTANG_PPN_SMU: 'Hutang Ppn SMU',
  HUTANG_KOREKSI_SMU: 'Koreksi Hutang SMU',
  HUTANG_PPN_TT: 'Hutang Ppn TT',
  KOMISI_SMU: 'Komisi SMU',
  KOMISI_WH_OUTGOING: 'Komisi WH Outgoing',
  KOMISI_WH_INCOMING: 'Komisi WH Incoming',
  KOMISI_VOID_SMU: 'Komisi Void SMU',
  KOMISI_VENDOR: 'Komisi Vendor',
  KOMISI_LAIN: 'Komisi Lain-lain',
  PENDAPATAN_LAIN: 'Pendapatan Lain-lain',
  BEBAN_LAIN: 'Beban Lain-lain',
  BEBAN_SMU: 'Beban SMU',
  BEBAN_WAREHOUSE: 'Beban Warehouse',
  BEBAN_RA: 'Beban RA',
  BEBAN_VENDOR: 'Beban Vendor',
  BEBAN_PREMI_MASKAPAI: 'Beban Premi Maskapai',
  INSENTIF_MASKAPAI: 'Insentif Maskapai',
  BEBAN_OHC: 'Outgoing Handling Charge',
  BEBAN_IHC: 'Incoming Handling Charge',
  PENDAPATAN_OUTGOING: 'Pendapatan Outgoing',
  PENDAPATAN_INCOMING: 'Pendapatan Incoming',
} as const;
export type KunciDefaultAkun = keyof typeof DEFAULT_AKUN;

export class GalatJurnal extends Error {
  readonly kode:
    | 'JURNAL_KOSONG'
    | 'BARIS_TIDAK_SAH'
    | 'TIDAK_SEIMBANG'
    | 'AKUN_TIDAK_BISA_DIPOSTING'
    | 'PERIODE_TERTUTUP'
    | 'DEFAULT_AKUN_BELUM_DIATUR'
    | 'JURNAL_TIDAK_ADA'
    | 'SUDAH_DIBALIK'
    | 'TIDAK_BISA_DIBALIK';

  constructor(kode: GalatJurnal['kode'], pesan: string) {
    super(pesan);
    this.name = 'GalatJurnal';
    this.kode = kode;
  }
}

export type BarisJurnal = { akunId: number; debit?: string; kredit?: string; deskripsi?: string; reference?: string };

export type Jurnal = {
  noJurnal: string;
  portId: number;
  tipe: 'KAS' | 'BANK' | 'UMUM' | 'OTOMATIS';
  tanggal: string;
  akunKasBankId?: number;
  arah?: 'D' | 'K';
  catatan?: string;
  sourceType?: string;
  sourceId?: number;
  reversalOfId?: number;
  userId: number | null;
  baris: BarisJurnal[];
};

const rupiah = (x: bigint) => {
  const [bulat, pecahan] = teks(x, 2).split('.');
  return `${bulat.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${pecahan}`;
};

async function cekPeriode(conn: Conn, portId: number, tanggal: string) {
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(tanggal);
  if (!m) throw new RangeError(`tanggal jurnal harus YYYY-MM-DD: ${tanggal}`);
  const [rows] = await conn.query<RowDataPacket[]>(
    'SELECT status FROM periode_akuntansi WHERE port_id = ? AND tahun = ? AND bulan = ? FOR SHARE',
    [portId, Number(m[1]), Number(m[2])]);
  if (rows[0]?.status === 'CLOSED') {
    throw new GalatJurnal('PERIODE_TERTUTUP', `Periode ${m[2]}/${m[1]} port ini sudah ditutup`);
  }
}

async function cekAkun(conn: Conn, akunIds: number[], cekAktif: boolean) {
  const unik = [...new Set(akunIds)];
  const [rows] = await conn.query<RowDataPacket[]>(
    'SELECT id, no_akun, is_postable, is_aktif FROM akun WHERE id IN (?)', [unik]);
  const ada = new Map(rows.map((r) => [r.id, r]));
  const salah = unik.flatMap((id) => {
    const a = ada.get(id);
    if (!a) return [`#${id} (tidak ada)`];
    if (!a.is_postable) return [`${a.no_akun} (akun induk)`];
    if (cekAktif && !a.is_aktif) return [`${a.no_akun} (nonaktif)`];
    return [];
  });
  if (salah.length) {
    throw new GalatJurnal('AKUN_TIDAK_BISA_DIPOSTING', `Akun tidak bisa diposting: ${salah.join(', ')}`);
  }
}

async function tulis(conn: Conn, j: Jurnal, cekAktif: boolean): Promise<number> {
  const baris = j.baris
    .map((b) => ({ ...b, d: desimal(b.debit), k: desimal(b.kredit) }))
    .filter((b) => b.d !== 0n || b.k !== 0n);
  if (!baris.length) throw new GalatJurnal('JURNAL_KOSONG', 'Jurnal tidak punya baris bernilai');
  if (baris.some((b) => b.d < 0n || b.k < 0n || (b.d > 0n && b.k > 0n))) {
    throw new GalatJurnal('BARIS_TIDAK_SAH', 'Setiap baris jurnal hanya boleh berisi debit atau kredit, tidak negatif');
  }
  const debit = jumlah(baris.map((b) => b.d));
  const kredit = jumlah(baris.map((b) => b.k));
  if (debit !== kredit) {
    throw new GalatJurnal('TIDAK_SEIMBANG', `Jurnal tidak seimbang: debit ${rupiah(debit)}, kredit ${rupiah(kredit)}`);
  }
  await cekPeriode(conn, j.portId, j.tanggal);
  await cekAkun(conn, baris.map((b) => b.akunId), cekAktif);

  const [hasil] = await conn.query<ResultSetHeader>(
    `INSERT INTO jurnal (no_jurnal, port_id, tipe, tgl_transaksi, akun_kas_bank_id, arah, catatan,
                         source_type, source_id, reversal_of_id, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [j.noJurnal, j.portId, j.tipe, j.tanggal, j.akunKasBankId ?? null, j.arah ?? null, j.catatan ?? null,
      j.sourceType ?? null, j.sourceId ?? null, j.reversalOfId ?? null, j.userId]);
  await conn.query(
    `INSERT INTO jurnal_detail (jurnal_id, line_no, akun_id, port_id, tgl_transaksi, debit, kredit, deskripsi, reference)
     VALUES ?`,
    [baris.map((b, i) => [hasil.insertId, i + 1, b.akunId, j.portId, j.tanggal, teks(b.d), teks(b.k),
      b.deskripsi ?? null, b.reference ?? null])]);
  return hasil.insertId;
}

export const postingJurnal = (conn: Conn, j: Jurnal) => tulis(conn, j, true);

export async function balikJurnal(conn: Conn, o: { jurnalId: number; tanggal: string; userId: number | null }) {
  const [[asli]] = await conn.query<RowDataPacket[]>('SELECT * FROM jurnal WHERE id = ? FOR UPDATE', [o.jurnalId]);
  if (!asli) throw new GalatJurnal('JURNAL_TIDAK_ADA', `Jurnal #${o.jurnalId} tidak ditemukan`);
  if (asli.reversal_of_id != null) {
    throw new GalatJurnal('TIDAK_BISA_DIBALIK', `Jurnal ${asli.no_jurnal} adalah jurnal pembalik`);
  }
  const [sudah] = await conn.query<RowDataPacket[]>('SELECT no_jurnal FROM jurnal WHERE reversal_of_id = ?', [asli.id]);
  if (sudah.length) {
    throw new GalatJurnal('SUDAH_DIBALIK', `Jurnal ${asli.no_jurnal} sudah dibalik oleh ${sudah[0].no_jurnal}`);
  }
  const [rincian] = await conn.query<RowDataPacket[]>(
    'SELECT akun_id, debit, kredit, deskripsi, reference FROM jurnal_detail WHERE jurnal_id = ? ORDER BY line_no',
    [asli.id]);
  return tulis(conn, {
    noJurnal: `${asli.no_jurnal}/V`,
    portId: asli.port_id,
    tipe: asli.tipe,
    tanggal: o.tanggal,
    akunKasBankId: asli.akun_kas_bank_id ?? undefined,
    arah: asli.arah ? (asli.arah === 'D' ? 'K' : 'D') : undefined,
    catatan: `Pembalik ${asli.no_jurnal}`,
    sourceType: asli.source_type ?? undefined,
    sourceId: asli.source_id ?? undefined,
    reversalOfId: asli.id,
    userId: o.userId,
    baris: rincian.map((r) => ({
      akunId: r.akun_id, debit: r.kredit, kredit: r.debit, deskripsi: r.deskripsi ?? undefined, reference: r.reference ?? undefined,
    })),
  }, false);
}

export async function akunDefault<K extends KunciDefaultAkun>(conn: Conn, portId: number, kunci: K[]) {
  const hasil = {} as Record<K, number>;
  if (!kunci.length) return hasil;
  const [rows] = await conn.query<RowDataPacket[]>(
    `WITH RECURSIVE rantai AS (
       SELECT id, head_office_id, 0 AS jarak FROM port WHERE id = ?
       UNION ALL
       SELECT p.id, p.head_office_id, r.jarak + 1 FROM port p JOIN rantai r ON p.id = r.head_office_id WHERE r.jarak < 20
     )
     SELECT d.kode_setting, d.akun_id FROM rantai r
       JOIN default_akun d ON d.port_id = r.id AND d.kode_setting IN (?)
      ORDER BY r.jarak`,
    [portId, kunci]);
  for (const r of rows) hasil[r.kode_setting as K] ??= r.akun_id;
  const kosong = kunci.filter((k) => hasil[k] == null);
  if (kosong.length) {
    throw new GalatJurnal('DEFAULT_AKUN_BELUM_DIATUR',
      `Default Akun belum diatur: ${kosong.map((k) => DEFAULT_AKUN[k]).join(', ')}`);
  }
  return hasil;
}

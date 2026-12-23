import ExcelJS from 'exceljs';
import type { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/db';
import { ApiError } from '../utils/http';

// Ekspor Excel rate tujuan per maskapai per cabang (rate_maskapai_jual_kota).
// Impor sengaja belum dibuat: nama kolom tiap port bisa berbeda dan kolom Excel
// bisa lebih banyak dari database, jadi format ini disiapkan sebagai format baku
// ekspor yang kelak menjadi format impor.

export type BarisRateJual = {
  port_inisial: string;
  port_nama: string;
  kota_asal_kode: string;
  kota_asal_nama: string;
  maskapai_kode: string;
  maskapai_nama: string;
  kota_tujuan_kode: string;
  kota_tujuan_nama: string;
  range_awal_kg: string | null;
  range_akhir_kg: string | null;
  kelas: string | null;
  harga_pokok: string;
  harga_jual_allin: string;
  harga_minimum: string;
  harga_pokok_dok: string;
  harga_jual_dok: string;
};

const KOLOM: { kunci: keyof BarisRateJual; judul: string; lebar: number; angka?: boolean }[] = [
  { kunci: 'port_inisial', judul: 'Port', lebar: 10 },
  { kunci: 'port_nama', judul: 'Nama Port', lebar: 18 },
  { kunci: 'kota_asal_kode', judul: 'Kode Kota Asal', lebar: 14 },
  { kunci: 'kota_asal_nama', judul: 'Kota Asal', lebar: 18 },
  { kunci: 'maskapai_kode', judul: 'Kode Maskapai', lebar: 14 },
  { kunci: 'maskapai_nama', judul: 'Maskapai', lebar: 22 },
  { kunci: 'kota_tujuan_kode', judul: 'Kode Kota Tujuan', lebar: 16 },
  { kunci: 'kota_tujuan_nama', judul: 'Kota Tujuan', lebar: 18 },
  { kunci: 'range_awal_kg', judul: 'Range Awal (kg)', lebar: 15, angka: true },
  { kunci: 'range_akhir_kg', judul: 'Range Akhir (kg)', lebar: 16, angka: true },
  { kunci: 'kelas', judul: 'Kelas', lebar: 8 },
  { kunci: 'harga_pokok', judul: 'Harga Pokok per kg', lebar: 19, angka: true },
  { kunci: 'harga_jual_allin', judul: 'Harga Jual All-In per kg', lebar: 24, angka: true },
  { kunci: 'harga_minimum', judul: 'Harga Minimum', lebar: 16, angka: true },
  { kunci: 'harga_pokok_dok', judul: 'Harga Pokok Dokumen', lebar: 21, angka: true },
  { kunci: 'harga_jual_dok', judul: 'Harga Jual Dokumen', lebar: 20, angka: true },
];

export const JUDUL_KOLOM_EKSPOR = KOLOM.map((k) => k.judul);

type Db = Pool | PoolConnection;

export async function ambilBarisRateJual(
  db: Db,
  akses: number[],
  filter: { portId?: number | null; maskapaiId?: number | null } = {},
): Promise<BarisRateJual[]> {
  if (filter.portId != null && !akses.includes(filter.portId)) {
    throw new ApiError(403, 'FORBIDDEN', 'Di luar cakupan port Anda.', [
      { field: 'port_id', message: 'di luar cakupan port Anda' },
    ]);
  }
  const syarat = ['r.port_id IN (?)'];
  const params: unknown[] = [filter.portId != null ? [filter.portId] : akses];
  if (filter.maskapaiId != null) {
    syarat.push('r.maskapai_id = ?');
    params.push(filter.maskapaiId);
  }
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT p.inisial AS port_inisial, p.nama AS port_nama,
            ka.kode AS kota_asal_kode, ka.nama AS kota_asal_nama,
            m.kode AS maskapai_kode, m.nama AS maskapai_nama,
            kt.kode AS kota_tujuan_kode, kt.nama AS kota_tujuan_nama,
            g.range_awal_kg, g.range_akhir_kg, k.kelas,
            k.harga_pokok, k.harga_jual_allin, k.harga_minimum,
            r.harga_pokok_dok, r.harga_jual_dok
       FROM rate_maskapai_jual r
       JOIN port p ON p.id = r.port_id
       JOIN kota ka ON ka.id = r.kota_asal_id
       JOIN maskapai m ON m.id = r.maskapai_id
       JOIN rate_maskapai_jual_kota k ON k.rate_id = r.id
       JOIN kota kt ON kt.id = k.kota_id
       LEFT JOIN maskapai_range_kg g ON g.id = k.range_kg_id
      WHERE ${syarat.join(' AND ')}
      ORDER BY p.inisial, m.nama, kt.nama, g.range_awal_kg, k.kelas`,
    params,
  );
  return rows as BarisRateJual[];
}

export async function buatWorkbookRateJual(rows: BarisRateJual[], keterangan: string[] = []): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'DMK ERP';
  wb.created = new Date();
  const ws = wb.addWorksheet('Rate Maskapai Jual');
  ws.columns = KOLOM.map((k) => ({ header: k.judul, key: k.kunci, width: k.lebar }));
  const kepala = ws.getRow(1);
  kepala.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  kepala.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF28356D' } };
  kepala.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  kepala.height = 30;
  for (const r of rows) {
    const baris: Record<string, string | number | null> = {};
    for (const k of KOLOM) {
      const v = r[k.kunci];
      baris[k.kunci] = k.angka ? (v == null ? null : Number(v)) : v;
    }
    ws.addRow(baris);
  }
  for (const k of KOLOM) {
    if (k.angka) ws.getColumn(k.kunci).numFmt = '#,##0.00';
  }
  ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: KOLOM.length } };

  const info = wb.addWorksheet('Keterangan');
  info.columns = [{ width: 110 }];
  const teks = [
    'Ekspor Rate Maskapai Jual per kota tujuan (rate_maskapai_jual_kota).',
    'Satu baris = satu tarif tujuan per maskapai per port, termasuk range kg dan kelas bila ada.',
    'Format kolom ini adalah format baku ekspor dan disiapkan menjadi format impor kelak.',
    'Impor Excel belum tersedia: nama kolom tiap port bisa berbeda dan kolom bisa lebih banyak dari database.',
    ...keterangan,
  ];
  for (const t of teks) info.addRow([t]);

  return Buffer.from(await wb.xlsx.writeBuffer());
}

function idFilter(v: unknown, field: string): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field, message: 'harus id yang sah' }]);
  }
  return n;
}

export async function eksporRateMaskapaiJual(akses: number[], query: Record<string, unknown>) {
  const portId = idFilter(query.port_id, 'port_id');
  const maskapaiId = idFilter(query.maskapai_id, 'maskapai_id');
  const rows = await ambilBarisRateJual(pool, akses, { portId, maskapaiId });
  const tanggal = new Date().toISOString().slice(0, 10);
  const buffer = await buatWorkbookRateJual(rows, [
    `Diekspor ${tanggal}, ${rows.length} baris.`,
    portId ? `Filter port_id ${portId}.` : 'Semua port dalam cakupan pengguna.',
    ...(maskapaiId ? [`Filter maskapai_id ${maskapaiId}.`] : []),
  ]);
  return { buffer, namaFile: `rate-maskapai-jual-${tanggal}.xlsx`, jumlahBaris: rows.length };
}

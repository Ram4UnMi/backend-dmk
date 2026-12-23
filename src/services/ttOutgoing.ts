import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { type AuditCtx, catatAudit } from '../auth/audit';
import { cekRujukan } from '../auth/port';
import { withTransaction } from '../config/db';
import { ApiError } from '../utils/http';
import { cariTarifOutgoing } from './cariTarif';
import { balikJurnal } from './jurnal';
import { hitungOutgoing } from './mesinTarif';
import { hariIni, nomorDokumen } from './nomorDokumen';
import { postingTt, rencanaJurnalOutgoing } from './postingTt';

type Conn = PoolConnection;
export type Isi = Record<string, unknown>;

export const salah = (field: string, message: string) =>
  new ApiError(422, 'VALIDATION_ERROR', 'Validasi gagal.', [{ field, message }]);
export const konflik = (code: string, message: string, field?: string) =>
  new ApiError(409, code, message, field ? [{ field, message }] : undefined);
export const tidakAda = (id: unknown) => new ApiError(404, 'NOT_FOUND', `Data dengan id ${id} tidak ditemukan.`);

const kosong = (v: unknown) => v === undefined || v === null || String(v).trim() === '';
const ANGKA = /^\d+(\.\d{1,4})?$/;

export function desimalIsi(v: unknown, field: string, wajib = false) {
  if (kosong(v)) {
    if (wajib) throw salah(field, 'wajib diisi');
    return '0';
  }
  const s = String(v).trim();
  if (!ANGKA.test(s)) throw salah(field, 'harus angka ≥ 0 dengan paling banyak 4 desimal');
  return s;
}

export function idIsi(v: unknown, field: string, wajib = false) {
  if (kosong(v)) {
    if (wajib) throw salah(field, 'wajib diisi');
    return null;
  }
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw salah(field, 'harus id yang sah');
  return n;
}

export function teksIsi(v: unknown, field: string, wajib = false) {
  if (kosong(v)) {
    if (wajib) throw salah(field, 'wajib diisi');
    return null;
  }
  return String(v).trim();
}

export const benar = (v: unknown) => v === true || v === 1 || v === '1' || v === 'true';

export function bulatIsi(v: unknown, field: string, min: number) {
  const n = Number(v);
  if (kosong(v) || !Number.isInteger(n) || n < min) throw salah(field, `harus bilangan bulat ≥ ${min}`);
  return n;
}

export function tanggalIsi(v: unknown, field: string, zona: string) {
  const hari = hariIni(zona);
  if (kosong(v)) return hari;
  const s = String(v);
  const sah = /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
  if (!sah) throw salah(field, 'format tanggal YYYY-MM-DD');
  if (s > hari) throw salah(field, 'tidak boleh tanggal yang akan datang');
  return s;
}

export function daftar(v: unknown, field: string, maks: number, min = 0) {
  const xs = v ?? [];
  if (!Array.isArray(xs)) throw salah(field, 'harus berupa daftar');
  if (xs.length < min) throw salah(field, `paling sedikit ${min} baris`);
  if (xs.length > maks) throw salah(field, `paling banyak ${maks} baris`);
  return xs.map((x) => (x ?? {}) as Isi);
}

export async function satu(conn: Conn, sql: string, params: unknown[]) {
  const [rows] = await conn.query<RowDataPacket[]>(sql, params);
  return rows[0];
}

export async function milikPort(conn: Conn, tabel: string, id: number | null, portId: number, field: string) {
  if (id === null) return;
  const row = await satu(conn, `SELECT port_id FROM \`${tabel}\` WHERE id = ?`, [id]);
  if (!row || Number(row.port_id) !== portId) throw salah(field, 'harus data milik port TT');
}

export async function areaDiKota(conn: Conn, areaId: number | null, kotaId: number, field: string) {
  if (areaId === null) return;
  const row = await satu(conn, 'SELECT kota_id FROM area WHERE id = ?', [areaId]);
  if (!row || Number(row.kota_id) !== kotaId) throw salah(field, 'bukan area di kota yang dipilih');
}

export async function zonaPort(conn: Conn, portId: number) {
  return String((await satu(conn, 'SELECT zona_waktu FROM port WHERE id = ?', [portId]))?.zona_waktu ?? 'Asia/Jakarta');
}

export async function sisip(conn: Conn, tabel: string, isi: Isi) {
  const kolom = Object.keys(isi);
  const [r] = await conn.query<ResultSetHeader>(
    `INSERT INTO \`${tabel}\` (${kolom.map((k) => `\`${k}\``).join(', ')}) VALUES (?)`, [kolom.map((k) => isi[k])]);
  return r.insertId;
}

export async function kunciDokumen(conn: Conn, tabel: string, id: unknown, akses: number[]) {
  const row = await satu(conn, `SELECT * FROM \`${tabel}\` WHERE id = ? AND port_id IN (?) FOR UPDATE`, [id, akses]);
  if (!row) throw tidakAda(id);
  if (row.is_void) throw konflik('SUDAH_VOID', 'Dokumen sudah di-void.');
  if (row.sts_pembayaran !== 'BELUM') throw konflik('SUDAH_DITAGIH', 'Dokumen sudah masuk penagihan atau pembayaran.');
  return row;
}

export function cekVersi(b: Isi, lama: RowDataPacket) {
  if (!('updated_at' in b)) throw salah('updated_at', 'wajib dikirim (versi data yang dibuka)');
  if (String(b.updated_at ?? '') !== String(lama.updated_at ?? '')) {
    throw new ApiError(409, 'UPDATE_CONFLICT',
      'Data sudah diubah pengguna lain sejak Anda membukanya. Muat ulang, lalu ulangi perubahan.',
      [{ field: 'updated_at', message: 'tidak sama dengan data terbaru' }]);
  }
}

export async function voidJurnal(conn: Conn, sumber: string, id: number, tanggal: string, userId: number | null) {
  const j = await satu(conn,
    'SELECT id FROM jurnal WHERE source_type = ? AND source_id = ? AND reversal_of_id IS NULL ORDER BY id DESC LIMIT 1',
    [sumber, id]);
  if (j) await balikJurnal(conn, { jurnalId: Number(j.id), tanggal, userId });
}

const PIHAK = ['nama', 'alamat', 'telp', 'hp', 'email'];
const BOLEH_UBAH = new Set([
  'flight', 'area_asal_id', 'area_tujuan_id', 'catatan', 'no_smu',
  ...PIHAK.map((k) => `pengirim_${k}`), ...PIHAK.map((k) => `penerima_${k}`),
]);
const WAJIB_TEKS = new Set(['no_smu', 'pengirim_hp']);

function smuGanda(e: { code?: string; sqlMessage?: string }): never {
  if (e.code === 'ER_DUP_ENTRY' && /uq_tto_smu_aktif/.test(e.sqlMessage ?? '')) {
    throw konflik('DUPLICATE_ENTRY', 'No. SMU sudah dipakai TT Outgoing lain yang masih aktif.', 'no_smu');
  }
  throw e;
}

async function siapkan(conn: Conn, body: unknown, akses: number[]) {
  const b = (body ?? {}) as Isi;
  const portId = idIsi(b.port_id, 'port_id', true)!;
  const maskapaiId = idIsi(b.maskapai_id, 'maskapai_id', true)!;
  const konsumenId = idIsi(b.konsumen_id, 'konsumen_id');
  const beliDariVendor = benar(b.beli_dari_vendor);
  const vendorId = idIsi(b.vendor_id, 'vendor_id');
  if (beliDariVendor && vendorId === null) throw salah('vendor_id', 'wajib diisi bila beli dari vendor');
  if (!beliDariVendor && vendorId !== null) throw salah('vendor_id', 'hanya diisi bila beli dari vendor');
  const jenisCargo = b.jenis_cargo;
  if (jenisCargo !== 'GENERAL' && jenisCargo !== 'SPECIFIC') throw salah('jenis_cargo', 'pilih GENERAL atau SPECIFIC');
  const jenisId = idIsi(b.jenis_specific_cargo_id, 'jenis_specific_cargo_id');
  if (jenisCargo === 'SPECIFIC' && jenisId === null) throw salah('jenis_specific_cargo_id', 'wajib diisi untuk cargo specific');
  if (jenisCargo === 'GENERAL' && jenisId !== null) throw salah('jenis_specific_cargo_id', 'hanya untuk cargo specific');
  const kotaAsalId = idIsi(b.kota_asal_id, 'kota_asal_id', true)!;
  const kotaTujuanId = idIsi(b.kota_tujuan_id, 'kota_tujuan_id', true)!;

  const kepala: Isi = {
    port_id: portId,
    konsumen_id: konsumenId,
    is_umum: konsumenId === null,
    maskapai_id: maskapaiId,
    no_smu: teksIsi(b.no_smu, 'no_smu', true),
    flight: teksIsi(b.flight, 'flight'),
    beli_dari_vendor: beliDariVendor,
    vendor_id: vendorId,
    jenis_cargo: jenisCargo,
    jenis_specific_cargo_id: jenisId,
    layanan_pengiriman: teksIsi(b.layanan_pengiriman, 'layanan_pengiriman') ?? 'PORT_TO_PORT',
    kota_asal_id: kotaAsalId,
    area_asal_id: idIsi(b.area_asal_id, 'area_asal_id'),
    kota_tujuan_id: kotaTujuanId,
    area_tujuan_id: idIsi(b.area_tujuan_id, 'area_tujuan_id'),
    is_transit: benar(b.is_transit),
    catatan: teksIsi(b.catatan, 'catatan'),
  };
  for (const sisi of ['pengirim', 'penerima']) {
    for (const k of PIHAK) kepala[`${sisi}_${k}`] = teksIsi(b[`${sisi}_${k}`], `${sisi}_${k}`, WAJIB_TEKS.has(`${sisi}_${k}`));
  }

  const barang = daftar(b.barang, 'barang', 100, 1).map((x, i) => {
    const p = `barang.${i}.`;
    return {
      jumlah_koli: bulatIsi(x.jumlah_koli, `${p}jumlah_koli`, 1),
      jenis_barang: teksIsi(x.jenis_barang, `${p}jenis_barang`, true),
      panjang_cm: desimalIsi(x.panjang_cm, `${p}panjang_cm`, true),
      lebar_cm: desimalIsi(x.lebar_cm, `${p}lebar_cm`, true),
      tinggi_cm: desimalIsi(x.tinggi_cm, `${p}tinggi_cm`, true),
      berat_kg: desimalIsi(x.berat_kg, `${p}berat_kg`, true),
      sc_heavy_persen: desimalIsi(x.sc_heavy_persen, `${p}sc_heavy_persen`),
      keterangan: teksIsi(x.keterangan, `${p}keterangan`),
    };
  });
  const tambahan = daftar(b.tambahan, 'tambahan', 20).map((x, i) => ({
    komponen: teksIsi(x.komponen, `tambahan.${i}.komponen`, true)!,
    qty: desimalIsi(x.qty, `tambahan.${i}.qty`, true),
    tarif: desimalIsi(x.tarif, `tambahan.${i}.tarif`, true),
  }));
  const manual = daftar(b.manual, 'manual', 20).map((x, i) => ({
    komponen: teksIsi(x.komponen, `manual.${i}.komponen`, true)!,
    jual: desimalIsi(x.jual, `manual.${i}.jual`),
    pokok: desimalIsi(x.pokok, `manual.${i}.pokok`),
  }));
  const diskon = desimalIsi(b.diskon, 'diskon');
  // Kosong = null (perilaku lama), bukan '0'; terisi divalidasi >= 0 oleh desimalIsi.
  const pjkp2uCisKg = kosong(b.pjkp2u_cis_kg) ? null : desimalIsi(b.pjkp2u_cis_kg, 'pjkp2u_cis_kg');
  const potongPph = benar(b.is_pph_dipotong);

  await cekRujukan('tt_outgoing', kepala, akses);
  await milikPort(conn, 'maskapai', maskapaiId, portId, 'maskapai_id');
  await milikPort(conn, 'konsumen', konsumenId, portId, 'konsumen_id');
  await milikPort(conn, 'vendor', vendorId, portId, 'vendor_id');
  await areaDiKota(conn, kepala.area_asal_id as number | null, kotaAsalId, 'area_asal_id');
  await areaDiKota(conn, kepala.area_tujuan_id as number | null, kotaTujuanId, 'area_tujuan_id');
  const tanggal = tanggalIsi(b.tgl_outgoing, 'tgl_outgoing', await zonaPort(conn, portId));

  const lembar = await cariTarifOutgoing(conn, {
    tanggal, portId, kotaAsalId, kotaTujuanId, maskapaiId, konsumenId, jenisSpecificCargoId: jenisId, vendorId,
  });
  const hasil = hitungOutgoing(lembar, {
    tanggal,
    transit: kepala.is_transit as boolean,
    barang: barang.map((x) => ({
      koli: x.jumlah_koli, beratKg: x.berat_kg, panjangCm: x.panjang_cm, lebarCm: x.lebar_cm, tinggiCm: x.tinggi_cm,
    })),
    tambahan,
    manual,
    diskon,
    potongPph,
    pjkp2uCisKg,
  });
  if (hasil.grand_total.startsWith('-')) throw salah('diskon', 'melebihi sub total');
  return { kepala, barang, hasil, tanggal, potongPph, beliDariVendor };
}

export function hitungTtOutgoing(body: unknown, akses: number[]) {
  return withTransaction(async (conn: Conn) => (await siapkan(conn, body, akses)).hasil);
}

async function stokTersedia(conn: Conn, noSmu: unknown, maskapaiId: unknown) {
  const row = await satu(conn,
    "SELECT id FROM stok_smu WHERE no_smu = ? AND maskapai_id = ? AND status = 'TERSEDIA' FOR UPDATE", [noSmu, maskapaiId]);
  return row ? Number(row.id) : null;
}

export async function bacaTtOutgoing(conn: Conn, id: number) {
  const tt = await satu(conn, 'SELECT * FROM tt_outgoing WHERE id = ?', [id]);
  const anak = async (tabel: string, urut: string) =>
    (await conn.query<RowDataPacket[]>(`SELECT * FROM \`${tabel}\` WHERE tt_outgoing_id = ? ORDER BY ${urut}`, [id]))[0];
  return {
    ...tt,
    barang: await anak('tt_outgoing_barang', 'line_no'),
    biaya: await anak('tt_outgoing_biaya', 'id'),
    checklist: await anak('tt_outgoing_checklist', 'tt_outgoing_id'),
    warehouse: await anak('tt_outgoing_warehouse', 'tt_outgoing_id'),
  };
}

export function simpanTtOutgoing(body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const { kepala, barang, hasil, tanggal, potongPph, beliDariVendor } = await siapkan(conn, body, akses);
    const portId = kepala.port_id as number;
    const noTt = await nomorDokumen(conn, portId, 'TT_OUTGOING', tanggal);
    const stok = await stokTersedia(conn, kepala.no_smu, kepala.maskapai_id);
    const id = await sisip(conn, 'tt_outgoing', {
      no_tt: noTt,
      tgl_outgoing: tanggal,
      ...kepala,
      stok_smu_id: stok,
      total_koli: hasil.total_koli,
      total_berat_kg: hasil.total_berat_kg,
      berat_dikenakan_kg: hasil.berat_dikenakan_kg,
      pjkp2u_cis_kg: hasil.pjkp2u_cis_kg,
      tarif_per_kg: hasil.tarif_per_kg,
      surcharge_persen: hasil.surcharge_persen,
      surcharge_wh_persen: hasil.surcharge_wh_persen,
      sub_total: hasil.sub_total,
      diskon: hasil.diskon,
      ppn_persen: hasil.ppn_persen,
      ppn: hasil.ppn,
      is_pph_dipotong: potongPph,
      pph_jasa: hasil.pph_jasa,
      grand_total: hasil.grand_total,
      created_by: ctx.userId,
    }).catch(smuGanda);
    for (const [i, x] of barang.entries()) {
      await sisip(conn, 'tt_outgoing_barang', { tt_outgoing_id: id, line_no: i + 1, ...x, jumlah_kg: hasil.barang[i].jumlah_kg });
    }
    for (const x of hasil.biaya) await sisip(conn, 'tt_outgoing_biaya', { tt_outgoing_id: id, ...x });
    await sisip(conn, 'tt_outgoing_checklist', { tt_outgoing_id: id });
    await sisip(conn, 'tt_outgoing_warehouse', { tt_outgoing_id: id });
    if (stok) await conn.query("UPDATE stok_smu SET status = 'TERPAKAI', tt_outgoing_id = ? WHERE id = ?", [id, stok]);
    await postingTt(conn, {
      sumber: 'TT_OUTGOING', sourceId: id, noDokumen: noTt, portId, tanggal, userId: ctx.userId,
      rencana: rencanaJurnalOutgoing(hasil, { beliDariVendor }),
    });
    const row = await bacaTtOutgoing(conn, id);
    await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'TAMBAH', tabel: 'tt_outgoing', recordId: id, portId, sesudah: row });
    return row;
  });
}

export function ubahTtOutgoing(id: unknown, body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const b = (body ?? {}) as Isi;
    const lama = await kunciDokumen(conn, 'tt_outgoing', id, akses);
    for (const k of Object.keys(b)) {
      if (k !== 'updated_at' && !BOLEH_UBAH.has(k)) throw salah(k, 'tidak bisa diubah; void TT lalu buat TT baru');
    }
    cekVersi(b, lama);
    const ubah: Isi = {};
    for (const k of Object.keys(b)) {
      if (k === 'updated_at') continue;
      ubah[k] = k.startsWith('area_') ? idIsi(b[k], k) : teksIsi(b[k], k, WAJIB_TEKS.has(k));
    }
    if ('area_asal_id' in ubah) await areaDiKota(conn, ubah.area_asal_id as number | null, Number(lama.kota_asal_id), 'area_asal_id');
    if ('area_tujuan_id' in ubah) {
      await areaDiKota(conn, ubah.area_tujuan_id as number | null, Number(lama.kota_tujuan_id), 'area_tujuan_id');
    }
    if ('no_smu' in ubah && ubah.no_smu !== lama.no_smu) {
      await conn.query("UPDATE stok_smu SET status = 'TERSEDIA', tt_outgoing_id = NULL WHERE tt_outgoing_id = ?", [lama.id]);
      const stok = await stokTersedia(conn, ubah.no_smu, lama.maskapai_id);
      ubah.stok_smu_id = stok;
      if (stok) await conn.query("UPDATE stok_smu SET status = 'TERPAKAI', tt_outgoing_id = ? WHERE id = ?", [lama.id, stok]);
    }
    const kolom = Object.keys(ubah);
    await conn.query(
      `UPDATE tt_outgoing SET ${kolom.map((k) => `\`${k}\` = ?, `).join('')}updated_at = UTC_TIMESTAMP(), updated_by = ? WHERE id = ?`,
      [...kolom.map((k) => ubah[k]), ctx.userId, lama.id]).catch(smuGanda);
    const row = await bacaTtOutgoing(conn, Number(lama.id));
    await catatAudit(conn, ctx, {
      kategori: 'DATA', aksi: 'UBAH', tabel: 'tt_outgoing', recordId: lama.id, portId: lama.port_id, sebelum: lama, sesudah: row,
    });
    return row;
  });
}

export function voidTtOutgoing(id: unknown, body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const lama = await kunciDokumen(conn, 'tt_outgoing', id, akses);
    const alasan = teksIsi((body as Isi | undefined)?.alasan, 'alasan', true);
    const tanggal = hariIni(await zonaPort(conn, Number(lama.port_id)));
    await voidJurnal(conn, 'TT_OUTGOING', Number(lama.id), tanggal, ctx.userId);
    await conn.query(
      `UPDATE tt_outgoing SET is_void = 1, tgl_void = ?, void_by = ?, void_alasan = ?, updated_at = UTC_TIMESTAMP(), updated_by = ?
        WHERE id = ?`, [tanggal, ctx.userId, alasan, ctx.userId, lama.id]);
    await conn.query("UPDATE stok_smu SET status = 'VOID' WHERE tt_outgoing_id = ?", [lama.id]);
    const row = await bacaTtOutgoing(conn, Number(lama.id));
    await catatAudit(conn, ctx, {
      kategori: 'DATA', aksi: 'VOID', tabel: 'tt_outgoing', recordId: lama.id, portId: lama.port_id, sebelum: lama, sesudah: row,
    });
    return row;
  });
}

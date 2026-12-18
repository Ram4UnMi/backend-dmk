import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { type AuditCtx, catatAudit } from '../auth/audit';
import { pool, withTransaction } from '../config/db';
import { ApiError } from '../utils/http';
import { parsePagination } from '../utils/query';
import { hariIni } from './nomorDokumen';
import { benar, daftar, idIsi, type Isi, konflik, salah, satu, teksIsi, zonaPort } from './ttOutgoing';

type Conn = PoolConnection;

const STATUS_WH = ['IN_PROGRESS', 'BERANGKAT', 'TUNDA', 'GAGAL_BERANGKAT'];
const WH_SELESAI = new Set(['BERANGKAT', 'GAGAL_BERANGKAT']);

const KOLOM = `t.id AS tt_outgoing_id, t.no_tt, t.tgl_outgoing, t.port_id, t.no_smu, t.maskapai_id, m.nama AS maskapai_nama,
  t.is_void, t.pengirim_nama, t.kota_tujuan_id, kt.kode AS kota_tujuan_kode, t.total_koli, t.berat_dikenakan_kg,
  c.status AS status_outgoing, c.is_complete AS complete_outgoing, c.tgl_checklist AS tgl_checklist_outgoing,
  c.tgl_update AS tgl_update_outgoing, c.keterangan AS keterangan_outgoing,
  w.status AS status_warehouse, w.is_complete AS complete_warehouse, w.tgl_update AS tgl_update_warehouse,
  w.keterangan AS keterangan_warehouse`;

const FILTER_WH: Record<string, string> = {
  COMPLETE: 'w.is_complete = 1',
  TERBUKA: "w.status IN ('IN_PROGRESS', 'TUNDA')",
  ...Object.fromEntries(STATUS_WH.map((s) => [s, `w.status = '${s}'`])),
};

export async function daftarOutgoing(q: Record<string, unknown>, akses: number[]) {
  const { page, limit, offset } = parsePagination(q);
  const syarat = ['t.port_id IN (?)'];
  const params: unknown[] = [akses];
  const tambah = (sql: string, nilai: unknown) => {
    syarat.push(sql);
    params.push(nilai);
  };
  if (q.dari) tambah('t.tgl_outgoing >= ?', q.dari);
  if (q.sampai) tambah('t.tgl_outgoing <= ?', q.sampai);
  if (q.no_smu) tambah('t.no_smu LIKE ?', `%${q.no_smu}%`);
  if (q.maskapai_id) tambah('t.maskapai_id = ?', q.maskapai_id);
  if (q.status_outgoing === 'IN_PROGRESS' || q.status_outgoing === 'COMPLETE') tambah('c.status = ?', q.status_outgoing);
  if (typeof q.status_warehouse === 'string' && FILTER_WH[q.status_warehouse]) syarat.push(FILTER_WH[q.status_warehouse]);
  const dari = `FROM tt_outgoing t
    JOIN tt_outgoing_checklist c ON c.tt_outgoing_id = t.id
    JOIN tt_outgoing_warehouse w ON w.tt_outgoing_id = t.id
    JOIN maskapai m ON m.id = t.maskapai_id
    JOIN kota kt ON kt.id = t.kota_tujuan_id
    WHERE ${syarat.join(' AND ')}`;
  const [[n]] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total ${dari}`, params);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ${KOLOM} ${dari} ORDER BY t.tgl_outgoing DESC, t.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const total = Number(n.total);
  return { rows, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

type Jenis = 'OUTGOING' | 'WAREHOUSE';

async function simpanBaris(conn: Conn, jenis: Jenis, x: Isi, i: number, akses: number[], ctx: AuditCtx) {
  const p = `baris.${i}.`;
  const tabel = jenis === 'OUTGOING' ? 'tt_outgoing_checklist' : 'tt_outgoing_warehouse';
  const id = idIsi(x.tt_outgoing_id, `${p}tt_outgoing_id`, true);
  const lama = await satu(conn,
    `SELECT c.*, t.port_id, t.is_void FROM \`${tabel}\` c JOIN tt_outgoing t ON t.id = c.tt_outgoing_id
      WHERE c.tt_outgoing_id = ? AND t.port_id IN (?) FOR UPDATE`, [id, akses]);
  if (!lama) throw salah(`${p}tt_outgoing_id`, 'TT tidak ditemukan');
  if (lama.is_void) throw konflik('SUDAH_VOID', 'Checklist TT yang sudah di-void tidak bisa diubah.', `${p}tt_outgoing_id`);
  if (!('tgl_update' in x)) throw salah(`${p}tgl_update`, 'wajib dikirim (versi data yang dibuka)');
  if (String(x.tgl_update ?? '') !== String(lama.tgl_update ?? '')) {
    throw new ApiError(409, 'UPDATE_CONFLICT', 'Data sudah diubah pengguna lain sejak Anda membukanya. Muat ulang, lalu ulangi.',
      [{ field: `${p}tgl_update`, message: 'tidak sama dengan data terbaru' }]);
  }
  const keterangan = teksIsi(x.keterangan, `${p}keterangan`);
  if (jenis === 'OUTGOING') {
    const selesai = benar(x.is_complete);
    const tetap = selesai && Boolean(lama.is_complete);
    const tanggal = selesai && !tetap ? hariIni(await zonaPort(conn, Number(lama.port_id))) : null;
    const tanda = tetap ? '' : `, tgl_checklist = ?, checked_by = ?, checked_at = ${selesai ? 'UTC_TIMESTAMP()' : 'NULL'}`;
    await conn.query(
      `UPDATE tt_outgoing_checklist SET is_complete = ?, keterangan = ?, tgl_update = UTC_TIMESTAMP()${tanda}
        WHERE tt_outgoing_id = ?`,
      tetap ? [selesai, keterangan, id] : [selesai, keterangan, tanggal, selesai ? ctx.userId : null, id]);
  } else {
    const status = x.status;
    if (typeof status !== 'string' || !STATUS_WH.includes(status)) throw salah(`${p}status`, `pilih ${STATUS_WH.join(' / ')}`);
    await conn.query(
      `UPDATE tt_outgoing_warehouse SET status = ?, is_complete = ?, keterangan = ?, tgl_update = UTC_TIMESTAMP(), updated_by = ?
        WHERE tt_outgoing_id = ?`, [status, WH_SELESAI.has(status), keterangan, ctx.userId, id]);
  }
  const sesudah = await satu(conn, `SELECT * FROM \`${tabel}\` WHERE tt_outgoing_id = ?`, [id]);
  await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'UBAH', tabel, recordId: id, portId: lama.port_id, sebelum: lama, sesudah });
  return sesudah;
}

export function simpanChecklist(jenis: Jenis, body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const baris = daftar((body as Isi | undefined)?.baris, 'baris', 500, 1);
    const hasil = [];
    for (const [i, x] of baris.entries()) hasil.push(await simpanBaris(conn, jenis, x, i, akses, ctx));
    return hasil;
  });
}

export async function daftarRatesOutgoing(q: Record<string, unknown>, akses: number[]) {
  const { page, limit, offset } = parsePagination(q);
  const syarat = ['j.port_id IN (?)', 'k.kelas IS NULL'];
  const params: unknown[] = [akses];
  for (const [kolom, sql] of [['maskapai_id', 'j.maskapai_id = ?'], ['kota_asal_id', 'j.kota_asal_id = ?'], ['kota_tujuan_id', 'k.kota_id = ?']]) {
    if (q[kolom]) {
      syarat.push(sql);
      params.push(q[kolom]);
    }
  }
  if (q.q) {
    syarat.push('(m.nama LIKE ? OR kt.kode LIKE ? OR kt.nama LIKE ?)');
    params.push(...Array(3).fill(`%${q.q}%`));
  }
  const dari = `FROM rate_maskapai_jual j
    JOIN rate_maskapai_jual_kota k ON k.rate_id = j.id
    JOIN maskapai m ON m.id = j.maskapai_id
    JOIN kota ka ON ka.id = j.kota_asal_id
    JOIN kota kt ON kt.id = k.kota_id
    LEFT JOIN maskapai_range_kg r ON r.id = k.range_kg_id
    WHERE ${syarat.join(' AND ')}`;
  const [[n]] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total ${dari}`, params);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT j.port_id, j.maskapai_id, m.nama AS maskapai_nama, j.kota_asal_id, ka.kode AS kota_asal_kode,
            k.kota_id AS kota_tujuan_id, kt.kode AS kota_tujuan_kode, r.kode AS range_kg_kode,
            k.harga_jual_allin, k.harga_minimum, j.harga_jual_dok, j.harga_jual_void
       ${dari} ORDER BY m.nama, kt.kode, r.range_awal_kg LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const total = Number(n.total);
  return { rows, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { type AuditCtx, catatAudit } from '../auth/audit';
import { cekRujukan } from '../auth/port';
import { pool, withTransaction } from '../config/db';
import { parsePagination } from '../utils/query';
import {
  bulatIsi, idIsi, type Isi, konflik, milikPort, salah, satu, sisip, tanggalIsi, teksIsi, tidakAda, zonaPort,
} from './ttOutgoing';

type Conn = PoolConnection;
const MAKS_BATCH = 1000;
const diisi = (v: unknown) => v !== undefined && v !== null && v !== '';

export function buatStokSmu(body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const b = (body ?? {}) as Isi;
    const portId = idIsi(b.port_id, 'port_id', true)!;
    const maskapaiId = idIsi(b.maskapai_id, 'maskapai_id', true)!;
    const format = teksIsi(b.format_input, 'format_input', true)!;
    const tanda = /#+/.exec(format);
    if (!tanda) throw salah('format_input', 'isikan tanda # pada bagian yang diberi nomor urut');
    const awal = bulatIsi(b.nilai_awal, 'nilai_awal', 0);
    if (diisi(b.nilai_akhir) === diisi(b.jumlah)) throw salah('jumlah', 'isi nilai akhir atau jumlah, salah satu saja');
    let jumlah: number;
    if (diisi(b.nilai_akhir)) {
      const akhir = bulatIsi(b.nilai_akhir, 'nilai_akhir', 0);
      if (akhir < awal) throw salah('nilai_akhir', 'tidak boleh lebih kecil dari nilai awal');
      jumlah = akhir - awal + 1;
    } else {
      jumlah = bulatIsi(b.jumlah, 'jumlah', 1);
    }
    if (jumlah > MAKS_BATCH) throw salah('jumlah', `paling banyak ${MAKS_BATCH} nomor per batch`);
    const akhir = awal + jumlah - 1;
    if (String(akhir).length > tanda[0].length) {
      throw salah('format_input', `nomor urut ${akhir} melebihi ${tanda[0].length} tanda #`);
    }
    const maksPoin = diisi(b.maks_poin) ? bulatIsi(b.maks_poin, 'maks_poin', 0) : null;
    await cekRujukan('stok_smu_batch', { port_id: portId, maskapai_id: maskapaiId }, akses);
    await milikPort(conn, 'maskapai', maskapaiId, portId, 'maskapai_id');
    const tanggal = tanggalIsi(b.tanggal, 'tanggal', await zonaPort(conn, portId));
    const m = await satu(conn, 'SELECT format_smu FROM maskapai WHERE id = ?', [maskapaiId]);

    const batchId = await sisip(conn, 'stok_smu_batch', {
      port_id: portId, tanggal, maskapai_id: maskapaiId, format_database: m?.format_smu ?? null, format_input: format,
      maks_poin: maksPoin, nilai_awal: String(awal), nilai_akhir: String(akhir), jumlah, created_by: ctx.userId,
    });
    const nomor = Array.from({ length: jumlah }, (_, i) =>
      format.replace(tanda[0], String(awal + i).padStart(tanda[0].length, '0')));
    await conn.query('INSERT INTO stok_smu (batch_id, port_id, maskapai_id, no_smu) VALUES ?',
      [nomor.map((no) => [batchId, portId, maskapaiId, no])]);
    const row = await satu(conn, 'SELECT * FROM stok_smu_batch WHERE id = ?', [batchId]);
    await catatAudit(conn, ctx, {
      kategori: 'DATA', aksi: 'TAMBAH', tabel: 'stok_smu_batch', recordId: batchId, portId, sesudah: { ...row, no_smu: nomor },
    });
    return row;
  });
}

export function hapusStokSmu(id: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const s = await satu(conn, 'SELECT * FROM stok_smu WHERE id = ? AND port_id IN (?) FOR UPDATE', [id, akses]);
    if (!s) throw tidakAda(id);
    if (s.status !== 'TERSEDIA') throw konflik('SMU_TIDAK_TERSEDIA', 'SMU yang sudah terpakai atau void tidak bisa dihapus.');
    await conn.query('DELETE FROM stok_smu WHERE id = ?', [s.id]);
    await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'HAPUS', tabel: 'stok_smu', recordId: s.id, portId: s.port_id, sebelum: s });
    return { deleted: true, id: s.id };
  });
}

export async function daftarStokSmu(q: Record<string, unknown>, akses: number[]) {
  const { page, limit, offset } = parsePagination(q);
  const syarat = ['s.port_id IN (?)'];
  const params: unknown[] = [akses];
  const tambah = (sql: string, ...nilai: unknown[]) => {
    syarat.push(sql);
    params.push(...nilai);
  };
  if (q.dari) tambah('b.tanggal >= ?', q.dari);
  if (q.sampai) tambah('b.tanggal <= ?', q.sampai);
  if (q.status) tambah('s.status = ?', q.status);
  if (q.maskapai_id) tambah('s.maskapai_id = ?', q.maskapai_id);
  if (q.q) tambah('(s.no_smu LIKE ? OR m.nama LIKE ?)', `%${q.q}%`, `%${q.q}%`);
  const dari = `FROM stok_smu s
    JOIN stok_smu_batch b ON b.id = s.batch_id
    JOIN maskapai m ON m.id = s.maskapai_id
    LEFT JOIN tt_outgoing t ON t.id = s.tt_outgoing_id
    LEFT JOIN app_user u ON u.id = b.created_by
    WHERE ${syarat.join(' AND ')}`;
  const [[n]] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total ${dari}`, params);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT s.id, s.no_smu, s.status, s.maskapai_id, m.nama AS maskapai_nama, s.batch_id, b.tanggal,
            s.tt_outgoing_id, t.no_tt, u.username, b.created_at
       ${dari} ORDER BY b.tanggal DESC, s.no_smu LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const total = Number(n.total);
  return { rows, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { cekRentang, tolak } from './aturanMaster';

type Conn = PoolConnection;

async function ada(conn: Conn, sql: string, id: unknown) {
  const [rows] = await conn.query<RowDataPacket[]>(`${sql} LIMIT 1`, [id]);
  return rows.length > 0;
}

const PORT_LAIN = 'harus dari port yang sama dengan tarif';

const PERIKSA: Record<string, (conn: Conn, id: unknown) => Promise<void>> = {
  async rate_ra_pokok(conn, id) {
    if (await ada(conn, `SELECT 1 FROM rate_ra_pokok r JOIN vendor_ra v ON v.id = r.vendor_ra_id
        WHERE r.id = ? AND v.port_id <> r.port_id`, id)) throw tolak('vendor_ra_id', PORT_LAIN);
  },
  async rate_incoming_wh(conn, id) {
    if (await ada(conn, `SELECT 1 FROM rate_incoming_wh_handling_maskapai h JOIN maskapai m ON m.id = h.maskapai_id
        WHERE h.port_id = ? AND m.port_id <> h.port_id`, id)) throw tolak('handling_maskapai', `maskapai ${PORT_LAIN}`);
  },
  async rate_outgoing_wh(conn, id) {
    if (await ada(conn, `SELECT 1 FROM rate_outgoing_wh_handling_jual h JOIN maskapai m ON m.id = h.maskapai_id
        WHERE h.port_id = ? AND m.port_id <> h.port_id`, id)) throw tolak('handling_jual', `maskapai ${PORT_LAIN}`);
    if (await ada(conn, `SELECT 1 FROM rate_outgoing_wh_handling_pokok_maskapai h JOIN maskapai m ON m.id = h.maskapai_id
        WHERE h.port_id = ? AND m.port_id <> h.port_id`, id)) throw tolak('handling_pokok_maskapai', `maskapai ${PORT_LAIN}`);
    if (await ada(conn, `SELECT 1 FROM rate_outgoing_wh_jual_khusus j JOIN konsumen k ON k.id = j.konsumen_id
        WHERE j.port_id = ? AND k.port_id <> j.port_id`, id)) throw tolak('jual_khusus', `konsumen ${PORT_LAIN}`);
  },
  async rate_maskapai_pokok(conn, id) {
    if (await ada(conn, `SELECT 1 FROM rate_maskapai_pokok_kota
        WHERE rate_id = ? AND (range_kg_id IS NOT NULL OR kelas IS NOT NULL)`, id)) {
      throw tolak('kota', 'tarif pokok per group hanya Tipe 1: range kg dan kelas harus kosong');
    }
    const [premi] = await conn.query<RowDataPacket[]>(
      'SELECT range_min AS min, range_max AS max FROM rate_maskapai_pokok_premi WHERE rate_id = ? ORDER BY range_min', [id]);
    cekRentang('premi', premi);
  },
  async rate_maskapai_jual(conn, id) {
    if (await ada(conn, `SELECT 1 FROM rate_maskapai_jual r JOIN maskapai m ON m.id = r.maskapai_id
        WHERE r.id = ? AND m.port_id <> r.port_id`, id)) throw tolak('maskapai_id', PORT_LAIN);
    if (await ada(conn, `SELECT 1 FROM rate_maskapai_jual_kota k
        JOIN rate_maskapai_jual r ON r.id = k.rate_id JOIN maskapai m ON m.id = r.maskapai_id
        LEFT JOIN maskapai_range_kg g ON g.id = k.range_kg_id
        WHERE k.rate_id = ? AND k.range_kg_id IS NOT NULL
          AND (m.tipe_hitung_smu_per_kg <> 2 OR g.maskapai_id <> r.maskapai_id)`, id)) {
      throw tolak('kota', 'range kg hanya untuk maskapai Tipe 2 dan harus milik maskapai ini');
    }
    if (await ada(conn, `SELECT 1 FROM rate_maskapai_jual_kota k
        JOIN rate_maskapai_jual r ON r.id = k.rate_id JOIN maskapai m ON m.id = r.maskapai_id
        WHERE k.rate_id = ? AND k.kelas IS NOT NULL AND m.tipe_hitung_smu_per_kg <> 3`, id)) {
      throw tolak('kota', 'kelas hanya untuk maskapai Tipe 3');
    }
  },
  async rate_maskapai_vendor(conn, id) {
    if (await ada(conn, `SELECT 1 FROM rate_maskapai_vendor r JOIN vendor v ON v.id = r.vendor_id
        WHERE r.id = ? AND v.port_id <> r.port_id`, id)) throw tolak('vendor_id', PORT_LAIN);
    if (await ada(conn, `SELECT 1 FROM rate_maskapai_vendor r JOIN maskapai m ON m.id = r.maskapai_id
        WHERE r.id = ? AND m.port_id <> r.port_id`, id)) throw tolak('maskapai_id', PORT_LAIN);
    if (await ada(conn, `SELECT 1 FROM rate_maskapai_vendor r JOIN maskapai m ON m.id = r.maskapai_id
        JOIN group_maskapai g ON g.id = m.group_maskapai_id WHERE r.id = ? AND g.beli_dari_vendor = 0`, id)) {
      throw tolak('maskapai_id', 'hanya maskapai yang group-nya Beli dari Vendor');
    }
  },
};

export async function periksa(conn: Conn, table: string, id: unknown) {
  await PERIKSA[table]?.(conn, id);
}

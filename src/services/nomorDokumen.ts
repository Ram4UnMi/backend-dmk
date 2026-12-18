import type { PoolConnection, RowDataPacket } from 'mysql2/promise';

const FORMAT = {
  TT_OUTGOING: '2',
  TT_INCOMING: '1',
} as const;

export type JenisDokumen = keyof typeof FORMAT;

const DIGIT_URUT = 6;

export function hariIni(zona: string, saat = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(saat);
}

export async function nomorDokumen(conn: PoolConnection, portId: number, jenis: JenisDokumen, tanggal: string) {
  const periode = tanggal.slice(0, 4);
  const kunci = [portId, jenis, periode];
  await conn.query(
    `INSERT INTO document_counter (port_id, doc_type, periode_key) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE id = id`, kunci);
  await conn.query(
    `UPDATE document_counter SET last_number = last_number + 1, updated_at = UTC_TIMESTAMP()
      WHERE port_id = ? AND doc_type = ? AND periode_key = ?`, kunci);
  const [[c]] = await conn.query<RowDataPacket[]>(
    `SELECT d.last_number, p.inisial FROM document_counter d JOIN port p ON p.id = d.port_id
      WHERE d.port_id = ? AND d.doc_type = ? AND d.periode_key = ?`, kunci);
  const urut = String(c.last_number);
  if (urut.length > DIGIT_URUT) throw new Error(`Nomor urut ${jenis} ${periode} melewati ${DIGIT_URUT} digit`);
  return `${c.inisial}/${periode}/${FORMAT[jenis]}${urut.padStart(DIGIT_URUT, '0')}`;
}

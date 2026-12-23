import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { type AuditCtx, catatAudit } from '../auth/audit';
import { cekRujukan } from '../auth/port';
import { withTransaction } from '../config/db';
import { cariTarifIncoming } from './cariTarif';
import { hitungIncoming } from './mesinTarif';
import { hariIni, nomorDokumen } from './nomorDokumen';
import { postingTt, rencanaJurnalIncoming } from './postingTt';
import {
  benar, cekVersi, daftar, desimalIsi, idIsi, type Isi, konflik, kunciDokumen, salah, satu, sisip, tanggalIsi, teksIsi,
  voidJurnal, zonaPort,
} from './ttOutgoing';

type Conn = PoolConnection;

const PENERIMA = ['nama', 'alamat', 'telp', 'hp', 'email'].map((k) => `penerima_${k}`);
const WAJIB = new Set(['penerima_nama', 'penerima_hp']);
const BOLEH_UBAH = new Set([...PENERIMA, 'catatan']);
const JASA = ['door', 'tampung', 'lain'] as const;

const sama = (a: unknown, b: unknown) => (a ?? null) === (b ?? null);

async function siapkan(conn: Conn, body: unknown, akses: number[]) {
  const b = (body ?? {}) as Isi;
  const portId = idIsi(b.port_id, 'port_id', true)!;
  const kepala: Isi = { port_id: portId, catatan: teksIsi(b.catatan, 'catatan') };
  for (const k of PENERIMA) kepala[k] = teksIsi(b[k], k, WAJIB.has(k));
  const potongPph = benar(b.is_pph_dipotong);

  const isian = daftar(b.smu, 'smu', 50, 1).map((x, i) => {
    const p = `smu.${i}.`;
    const isi: Isi = {
      checklist_incoming_id: idIsi(x.checklist_incoming_id, `${p}checklist_incoming_id`, true),
      pengirim_nama: teksIsi(x.pengirim_nama, `${p}pengirim_nama`, true),
      pengirim_alamat: teksIsi(x.pengirim_alamat, `${p}pengirim_alamat`, true),
      print_smu: benar(x.print_smu),
    };
    for (const j of JASA) {
      isi[`jasa_${j}_qty`] = desimalIsi(x[`jasa_${j}_qty`], `${p}jasa_${j}_qty`);
      isi[`jasa_${j}_tarif`] = desimalIsi(x[`jasa_${j}_tarif`], `${p}jasa_${j}_tarif`);
    }
    return isi;
  });
  await cekRujukan('tt_incoming', kepala, akses);
  const tanggal = tanggalIsi(b.tgl_incoming, 'tgl_incoming', await zonaPort(conn, portId));

  const dipakai = new Set<unknown>();
  const checklist: RowDataPacket[] = [];
  for (const [i, x] of isian.entries()) {
    const field = `smu.${i}.checklist_incoming_id`;
    if (dipakai.has(x.checklist_incoming_id)) throw salah(field, 'checklist dipilih lebih dari sekali');
    dipakai.add(x.checklist_incoming_id);
    const c = await satu(conn,
      `SELECT c.*, m.group_maskapai_id FROM checklist_incoming c JOIN maskapai m ON m.id = c.maskapai_id
        WHERE c.id = ? AND c.port_id = ? FOR UPDATE`, [x.checklist_incoming_id, portId]);
    if (!c) throw salah(field, 'checklist incoming tidak ditemukan di port TT');
    if (c.tt_incoming_id != null) throw konflik('SUDAH_BER_TT', 'SMU ini sudah dibuatkan TT Incoming.', field);
    checklist.push(c);
  }
  const [awal] = checklist;
  const campur = checklist.some((c) => !sama(c.konsumen_id, awal.konsumen_id) || c.jenis_cargo !== awal.jenis_cargo
    || !sama(c.jenis_specific_cargo_id, awal.jenis_specific_cargo_id));
  if (campur) throw salah('smu', 'semua SMU dalam satu TT harus konsumen & jenis cargo yang sama');
  Object.assign(kepala, {
    konsumen_id: awal.konsumen_id,
    is_umum: awal.konsumen_id == null,
    jenis_cargo: awal.jenis_cargo,
    jenis_specific_cargo_id: awal.jenis_specific_cargo_id,
  });

  const lembar = await cariTarifIncoming(conn, {
    portId, konsumenId: awal.konsumen_id, jenisSpecificCargoId: awal.jenis_specific_cargo_id,
  });
  const qt = (x: Isi, j: string) => ({ qty: x[`jasa_${j}_qty`] as string, tarif: x[`jasa_${j}_tarif`] as string });
  const hasil = hitungIncoming(lembar, {
    tanggal,
    potongPph,
    smu: isian.map((x, i) => ({
      groupMaskapaiId: Number(checklist[i].group_maskapai_id),
      maskapaiId: Number(checklist[i].maskapai_id),
      koli: Number(checklist[i].jml_koli_fisik),
      kg: checklist[i].jml_kg_fisik,
      printSmu: x.print_smu as boolean,
      door: qt(x, 'door'),
      tampung: qt(x, 'tampung'),
      lain: qt(x, 'lain'),
    })),
  });
  return { kepala, isian, checklist, hasil, tanggal, potongPph };
}

export function hitungTtIncoming(body: unknown, akses: number[]) {
  return withTransaction(async (conn: Conn) => (await siapkan(conn, body, akses)).hasil);
}

export async function bacaTtIncoming(conn: Conn, id: number) {
  const tt = await satu(conn, 'SELECT * FROM tt_incoming WHERE id = ?', [id]);
  const [smu] = await conn.query<RowDataPacket[]>('SELECT * FROM tt_incoming_smu WHERE tt_incoming_id = ? ORDER BY id', [id]);
  return { ...tt, smu };
}

export function simpanTtIncoming(body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const { kepala, isian, checklist, hasil, tanggal, potongPph } = await siapkan(conn, body, akses);
    const portId = kepala.port_id as number;
    const noTt = await nomorDokumen(conn, portId, 'TT_INCOMING', tanggal);
    const { smu: hasilSmu, ...total } = hasil;
    const id = await sisip(conn, 'tt_incoming', {
      no_tt: noTt, tgl_incoming: tanggal, ...kepala, ...total, is_pph_dipotong: potongPph, created_by: ctx.userId,
    });
    for (const [i, x] of isian.entries()) {
      const c = checklist[i];
      const isi = { ...x };
      delete isi.checklist_incoming_id;
      await sisip(conn, 'tt_incoming_smu', {
        tt_incoming_id: id, no_smu: c.no_smu, maskapai_id: c.maskapai_id, flight: c.flight, konsumen_id: c.konsumen_id,
        jenis_cargo: c.jenis_cargo, jenis_specific_cargo_id: c.jenis_specific_cargo_id, jumlah_koli: c.jml_koli_fisik,
        jumlah_kg: c.jml_kg_fisik, ...isi, biaya_print_smu: hasilSmu[i].biaya_print_smu,
      });
    }
    await conn.query('UPDATE checklist_incoming SET tt_incoming_id = ? WHERE id IN (?)', [id, checklist.map((c) => c.id)]);
    await postingTt(conn, {
      sumber: 'TT_INCOMING', sourceId: id, noDokumen: noTt, portId, tanggal, userId: ctx.userId,
      rencana: rencanaJurnalIncoming(hasil),
    });
    const row = await bacaTtIncoming(conn, id);
    await catatAudit(conn, ctx, { kategori: 'DATA', aksi: 'TAMBAH', tabel: 'tt_incoming', recordId: id, portId, sesudah: row });
    return row;
  });
}

export function ubahTtIncoming(id: unknown, body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const b = (body ?? {}) as Isi;
    const lama = await kunciDokumen(conn, 'tt_incoming', id, akses);
    for (const k of Object.keys(b)) {
      if (k !== 'updated_at' && !BOLEH_UBAH.has(k)) throw salah(k, 'tidak bisa diubah; void TT lalu buat TT baru');
    }
    cekVersi(b, lama);
    const kolom = Object.keys(b).filter((k) => k !== 'updated_at');
    const nilai = kolom.map((k) => teksIsi(b[k], k, WAJIB.has(k)));
    await conn.query(
      `UPDATE tt_incoming SET ${kolom.map((k) => `\`${k}\` = ?, `).join('')}updated_at = UTC_TIMESTAMP(), updated_by = ? WHERE id = ?`,
      [...nilai, ctx.userId, lama.id]);
    const row = await bacaTtIncoming(conn, Number(lama.id));
    await catatAudit(conn, ctx, {
      kategori: 'DATA', aksi: 'UBAH', tabel: 'tt_incoming', recordId: lama.id, portId: lama.port_id, sebelum: lama, sesudah: row,
    });
    return row;
  });
}

export function voidTtIncoming(id: unknown, body: unknown, akses: number[], ctx: AuditCtx) {
  return withTransaction(async (conn: Conn) => {
    const lama = await kunciDokumen(conn, 'tt_incoming', id, akses);
    const alasan = teksIsi((body as Isi | undefined)?.alasan, 'alasan', true);
    const tanggal = hariIni(await zonaPort(conn, Number(lama.port_id)));
    await voidJurnal(conn, 'TT_INCOMING', Number(lama.id), tanggal, ctx.userId);
    await conn.query(
      `UPDATE tt_incoming SET is_void = 1, tgl_void = ?, void_by = ?, void_alasan = ?, updated_at = UTC_TIMESTAMP(), updated_by = ?
        WHERE id = ?`, [tanggal, ctx.userId, alasan, ctx.userId, lama.id]);
    await conn.query('UPDATE checklist_incoming SET tt_incoming_id = NULL WHERE tt_incoming_id = ?', [lama.id]);
    const row = await bacaTtIncoming(conn, Number(lama.id));
    await catatAudit(conn, ctx, {
      kategori: 'DATA', aksi: 'VOID', tabel: 'tt_incoming', recordId: lama.id, portId: lama.port_id, sebelum: lama, sesudah: row,
    });
    return row;
  });
}

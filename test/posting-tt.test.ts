import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { GalatJurnal } from '../src/services/jurnal';
import { hitungIncoming, type HasilOutgoing } from '../src/services/mesinTarif';
import { type BarisRencana, postingTt, rencanaJurnalIncoming, rencanaJurnalOutgoing } from '../src/services/postingTt';
import { desimal, jumlah } from '../src/services/uang';
import { startApp } from './helpers';

let pool: Pool;
let conn: PoolConnection;
let adminId: number;
let portAkar: number;
const REF = 'SUB01/2026/2014339';

function hasil(o: Partial<HasilOutgoing> = {}): HasilOutgoing {
  return {
    barang: [], total_koli: 0, total_berat_kg: '0.000', berat_dikenakan_kg: '0.000',
    pjkp2u_cis_kg: null, selisih_pjkp2u_cis_kg: null, harga_minimum_smu: '0.0000', rincian_per_kg: [],
    tarif_per_kg: '0.0000',
    surcharge_persen: '0.0000', surcharge_wh_persen: '0.0000', biaya: [],
    sub_total: '0.0000', diskon: '0.0000', diskon_terjadwal: null, ppn_persen: '0.0000', ppn: '0.0000', pph_jasa: '0.0000', grand_total: '0.0000',
    ...o,
  };
}

const pokok = (komponen: HasilOutgoing['biaya'][number]['komponen'], nilai: string) =>
  ({ komponen, qty: '1.000', tarif: '0.0000', nilai_pokok: nilai, nilai_jual: '0.0000' });

const BUKTI = hasil({
  sub_total: '977114.0000', ppn: '10748.2500', grand_total: '987862.2500',
  biaya: [pokok('SMU', '600000.0000'), pokok('JASA', '30000.0000'), pokok('KARANTINA', '40000.0000')],
});

function seimbang(r: BarisRencana[]) {
  assert.equal(jumlah(r.map((b) => desimal(b.debit))), jumlah(r.map((b) => desimal(b.kredit))), JSON.stringify(r));
  return r;
}

describe('rencana jurnal TT Outgoing', () => {
  test('bukti TT 2014339: sisi jual persis seperti History Akun, pokok ke pasangan Beban/Hutang', () => {
    assert.deepEqual(seimbang(rencanaJurnalOutgoing(BUKTI, { beliDariVendor: false })), [
      { kunci: 'PIUTANG_UMUM', debit: '987862.2500' },
      { kunci: 'BEBAN_SMU', debit: '600000.0000' },
      { kunci: 'BEBAN_WAREHOUSE', debit: '30000.0000' },
      { kunci: 'BEBAN_LAIN', debit: '40000.0000' },
      { kunci: 'PENDAPATAN_OUTGOING', kredit: '977114.0000' },
      { kunci: 'HUTANG_PPN_TT', kredit: '10748.2500' },
      { kunci: 'HUTANG_SMU', kredit: '600000.0000' },
      { kunci: 'HUTANG_WAREHOUSE', kredit: '30000.0000' },
      { kunci: 'HUTANG_LAIN', kredit: '40000.0000' },
    ]);
  });

  test('pasangan akun per komponen, digabung per akun; komponen tanpa pokok dilewati', () => {
    const h = hasil({
      biaya: [
        pokok('SMU', '500'), pokok('SURCHARGE', '250'), pokok('DOK', '100'), pokok('PPN_SMU', '50'),
        pokok('OHC', '30'), pokok('IHC', '20'), pokok('PREMI', '10'), pokok('DOK_JASA', '5'), pokok('RA', '0'),
        pokok('HANDLING', '7'), pokok('PJKP2U', '3'),
      ],
    });
    assert.deepEqual(seimbang(rencanaJurnalOutgoing(h, { beliDariVendor: false })), [
      { kunci: 'BEBAN_SMU', debit: '900.0000' },
      { kunci: 'BEBAN_OHC', debit: '30.0000' },
      { kunci: 'BEBAN_IHC', debit: '20.0000' },
      { kunci: 'BEBAN_PREMI_MASKAPAI', debit: '10.0000' },
      { kunci: 'BEBAN_WAREHOUSE', debit: '15.0000' },
      { kunci: 'HUTANG_SMU', kredit: '810.0000' },
      { kunci: 'HUTANG_SMU_DOKUMEN', kredit: '100.0000' },
      { kunci: 'HUTANG_PPN_SMU', kredit: '50.0000' },
      { kunci: 'HUTANG_WH_DOKUMEN', kredit: '5.0000' },
      { kunci: 'HUTANG_WAREHOUSE', kredit: '10.0000' },
    ]);
  });

  test('beli dari vendor: biaya SMU ke Beban/Hutang Vendor, Dok tetap Hutang SMU Dokumen', () => {
    const h = hasil({ biaya: [pokok('SMU', '500'), pokok('FS', '40'), pokok('DOK', '100')] });
    assert.deepEqual(seimbang(rencanaJurnalOutgoing(h, { beliDariVendor: true })), [
      { kunci: 'BEBAN_VENDOR', debit: '540.0000' },
      { kunci: 'BEBAN_SMU', debit: '100.0000' },
      { kunci: 'HUTANG_VENDOR', kredit: '540.0000' },
      { kunci: 'HUTANG_SMU_DOKUMEN', kredit: '100.0000' },
    ]);
  });

  test('diskon & PPh dipotong: Piutang = Grand Total, UM PPh 23 Konsumen = PPh, Pendapatan = Sub Total − Diskon', () => {
    const h = hasil({ sub_total: '80000', diskon: '1000', ppn: '869', pph_jasa: '200', grand_total: '79669' });
    assert.deepEqual(seimbang(rencanaJurnalOutgoing(h, { beliDariVendor: false })), [
      { kunci: 'PIUTANG_UMUM', debit: '79669.0000' },
      { kunci: 'UM_PPH23_KONSUMEN', debit: '200.0000' },
      { kunci: 'PENDAPATAN_OUTGOING', kredit: '79000.0000' },
      { kunci: 'HUTANG_PPN_TT', kredit: '869.0000' },
    ]);
  });
});

describe('rencana jurnal TT Incoming', () => {
  test('struktur History Akun 1011568: Piutang, Beban WH / Pendapatan Incoming, PPN TT, Hutang WH', () => {
    const h = hitungIncoming(
      {
        jualAdmin: '8500', jualPerKg: '2500', jualTarifBeratMinim: '0', pokokPrintSmu: '999.90', surchargeWhPersen: '0',
        handlingPerKg: {}, diskonAdmin: '0', diskonPerKg: '0', ppnKategori: 'BESARAN_TERTENTU',
        pokokAdmin: '5000', pokokPerKg: '800', pokokPjkp2uPerKg: '100',
      },
      {
        tanggal: '2026-11-20', potongPph: true,
        smu: [{ groupMaskapaiId: 1, koli: 5, kg: '100', printSmu: true,
          door: { qty: '0', tarif: '0' }, tampung: { qty: '0', tarif: '0' }, lain: { qty: '0', tarif: '0' } }],
      },
    );
    assert.deepEqual(seimbang(rencanaJurnalIncoming(h)), [
      { kunci: 'PIUTANG_UMUM', debit: '257164.4000' },
      { kunci: 'UM_PPH23_KONSUMEN', debit: '5190.0000' },
      { kunci: 'BEBAN_WAREHOUSE', debit: '95999.9000' },
      { kunci: 'PENDAPATAN_INCOMING', kredit: '259499.9000' },
      { kunci: 'HUTANG_PPN_TT', kredit: '2854.5000' },
      { kunci: 'HUTANG_WAREHOUSE', kredit: '95999.9000' },
    ]);
  });
});

describe('posting jurnal TT', () => {
  const akun: Record<string, number> = {};
  const KUNCI = ['PIUTANG_UMUM', 'BEBAN_SMU', 'BEBAN_WAREHOUSE', 'BEBAN_LAIN', 'PENDAPATAN_OUTGOING', 'HUTANG_PPN_TT',
    'HUTANG_SMU', 'HUTANG_WAREHOUSE', 'HUTANG_LAIN'];

  before(async () => {
    ({ pool, adminId, adminPortId: portAkar } = await startApp());
    conn = await pool.getConnection();
    const [induk] = await pool.query<ResultSetHeader>(
      `INSERT INTO akun (no_akun, nama, tipe_akun, normal_balance, statement, level, is_postable)
       VALUES ('P', 'INDUK UJI', 1, 'D', 'B', 1, 0)`);
    for (const [i, k] of KUNCI.entries()) {
      const [r] = await pool.query<ResultSetHeader>(
        `INSERT INTO akun (no_akun, nama, parent_id, tipe_akun, normal_balance, statement, level, is_postable)
         VALUES (?, ?, ?, 1, 'D', 'B', 2, 1)`, [`P.${String(i + 1).padStart(2, '0')}`, k, induk.insertId]);
      akun[k] = r.insertId;
      if (k !== 'HUTANG_LAIN') {
        await pool.query('INSERT INTO default_akun (port_id, kode_setting, akun_id) VALUES (?, ?, ?)', [portAkar, k, r.insertId]);
      }
    }
  });

  after(async () => {
    conn.release();
    await pool.end();
  });

  test('jurnal OTOMATIS bernomor dokumen, akun dari Default Akun; Default Akun kosong menolak sebelum menulis', async () => {
    const tt = {
      sumber: 'TT_OUTGOING' as const, sourceId: 42, noDokumen: REF, portId: portAkar, tanggal: '2026-11-20', userId: adminId,
      rencana: rencanaJurnalOutgoing(BUKTI, { beliDariVendor: false }),
    };
    await assert.rejects(postingTt(conn, tt), (e: unknown) =>
      e instanceof GalatJurnal && e.kode === 'DEFAULT_AKUN_BELUM_DIATUR' && e.message.includes('Hutang Lain-lain'));
    await pool.query('INSERT INTO default_akun (port_id, kode_setting, akun_id) VALUES (?, ?, ?)',
      [portAkar, 'HUTANG_LAIN', akun.HUTANG_LAIN]);

    const id = await postingTt(conn, tt);
    const [[j]] = await conn.query<RowDataPacket[]>(
      'SELECT no_jurnal, tipe, source_type, source_id, tgl_transaksi FROM jurnal WHERE id = ?', [id]);
    assert.deepEqual({ ...j }, {
      no_jurnal: REF, tipe: 'OTOMATIS', source_type: 'TT_OUTGOING', source_id: 42, tgl_transaksi: '2026-11-20' });
    const [d] = await conn.query<RowDataPacket[]>(
      'SELECT akun_id, debit, kredit, deskripsi, reference FROM jurnal_detail WHERE jurnal_id = ? ORDER BY line_no', [id]);
    assert.deepEqual(d.map((r) => [r.akun_id, r.debit, r.kredit, r.deskripsi, r.reference]), [
      [akun.PIUTANG_UMUM, '987862.2500', '0.0000', 'Outgoing', REF],
      [akun.BEBAN_SMU, '600000.0000', '0.0000', 'Outgoing', REF],
      [akun.BEBAN_WAREHOUSE, '30000.0000', '0.0000', 'Outgoing', REF],
      [akun.BEBAN_LAIN, '40000.0000', '0.0000', 'Outgoing', REF],
      [akun.PENDAPATAN_OUTGOING, '0.0000', '977114.0000', 'Outgoing', REF],
      [akun.HUTANG_PPN_TT, '0.0000', '10748.2500', 'Outgoing', REF],
      [akun.HUTANG_SMU, '0.0000', '600000.0000', 'Outgoing', REF],
      [akun.HUTANG_WAREHOUSE, '0.0000', '30000.0000', 'Outgoing', REF],
      [akun.HUTANG_LAIN, '0.0000', '40000.0000', 'Outgoing', REF],
    ]);
  });
});

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { akunDefault, balikJurnal, GalatJurnal, type Jurnal, postingJurnal } from '../src/services/jurnal';
import { type Api, startApp } from './helpers';

let api: Api;
let pool: Pool;
let conn: PoolConnection;
let adminId: number;
let portAkar: number;
let portP: number;
let portQ: number;
let nomor = 0;
const akun: Record<string, number> = {};
const REF = 'SUB01/2026/2014339';

async function sql(q: string, p: unknown[] = []) {
  const [r] = await pool.query<ResultSetHeader>(q, p);
  return r;
}

async function buatAkun(no: string, tipe: number, induk?: string, { postable = true, aktif = true } = {}) {
  const r = await sql(
    `INSERT INTO akun (no_akun, nama, parent_id, tipe_akun, normal_balance, statement, level, is_postable, is_aktif)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [no, `AKUN ${no}`, induk ? akun[induk] : null, tipe, tipe === 1 || tipe === 5 ? 'D' : 'K', tipe <= 3 ? 'B' : 'I',
      induk ? 2 : 1, postable ? 1 : 0, aktif ? 1 : 0]);
  akun[no] = r.insertId;
}

const galat = (kode: string, ...memuat: string[]) => (e: unknown) =>
  e instanceof GalatJurnal && e.kode === kode && memuat.every((m) => e.message.includes(m));

const jurnal = (o: Partial<Jurnal> = {}): Jurnal => ({
  noJurnal: `TES/${++nomor}`,
  portId: portP,
  tipe: 'OTOMATIS',
  tanggal: '2026-12-18',
  sourceType: 'TT_OUTGOING',
  sourceId: 1,
  userId: adminId,
  baris: [
    { akunId: akun['J1.01'], debit: '987862.25', deskripsi: 'Outgoing', reference: REF },
    { akunId: akun['J4.01'], kredit: '977114', deskripsi: 'Outgoing', reference: REF },
    { akunId: akun['J2.01'], kredit: '10748.25', deskripsi: 'Outgoing', reference: REF },
  ],
  ...o,
});

const seratus = (debit: number, kredit = akun['J4.01']) => ({
  baris: [{ akunId: debit, debit: '100' }, { akunId: kredit, kredit: '100' }],
});

async function rincian(id: number) {
  const [rows] = await conn.query<RowDataPacket[]>(
    `SELECT line_no, akun_id, port_id, tgl_transaksi, debit, kredit, deskripsi, reference
       FROM jurnal_detail WHERE jurnal_id = ? ORDER BY line_no`, [id]);
  return rows.map((r) => ({ ...r }));
}

async function potret(id: number) {
  const [[j]] = await conn.query<RowDataPacket[]>('SELECT * FROM jurnal WHERE id = ?', [id]);
  return JSON.stringify({ j, d: await rincian(id) });
}

function ditolak(res: { status: number; body: { error?: { details?: { field: string }[] } } }, field: string) {
  assert.equal(res.status, 422, JSON.stringify(res.body));
  assert.ok(res.body.error?.details?.some((d) => d.field === field), JSON.stringify(res.body));
}

before(async () => {
  ({ pool, api, adminId, adminPortId: portAkar } = await startApp());
  conn = await pool.getConnection();
  const port = async (body: object) => {
    const res = await api.post('/api/v1/port').send(body);
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body.data.id as number;
  };
  portP = await port({ inisial: 'JRP01', kategori: 'CENTER', nama: 'PORT JURNAL P', head_office_id: portAkar });
  portQ = await port({ inisial: 'JRQ01', kategori: 'AGENT', nama: 'PORT JURNAL Q', head_office_id: portP });
  await buatAkun('J1', 1, undefined, { postable: false });
  await buatAkun('J1.01', 1, 'J1');
  await buatAkun('J1.02', 1, 'J1');
  await buatAkun('J1.03', 1, 'J1', { aktif: false });
  await buatAkun('J2', 2, undefined, { postable: false });
  await buatAkun('J2.01', 2, 'J2');
  await buatAkun('J4', 4, undefined, { postable: false });
  await buatAkun('J4.01', 4, 'J4');
});

after(async () => {
  conn.release();
  await pool.end();
});

describe('posting jurnal', () => {
  test('jurnal & rinciannya tertulis: port & tanggal di setiap baris, nomor baris berurutan', async () => {
    const id = await postingJurnal(conn, jurnal({ noJurnal: REF }));
    const [[j]] = await conn.query<RowDataPacket[]>(
      `SELECT no_jurnal, port_id, tipe, tgl_transaksi, source_type, source_id, reversal_of_id, is_void, created_by
         FROM jurnal WHERE id = ?`, [id]);
    assert.deepEqual({ ...j }, {
      no_jurnal: REF, port_id: portP, tipe: 'OTOMATIS', tgl_transaksi: '2026-12-18', source_type: 'TT_OUTGOING',
      source_id: 1, reversal_of_id: null, is_void: false, created_by: adminId,
    });
    assert.deepEqual(await rincian(id), [
      { line_no: 1, akun_id: akun['J1.01'], port_id: portP, tgl_transaksi: '2026-12-18', debit: '987862.2500', kredit: '0.0000', deskripsi: 'Outgoing', reference: REF },
      { line_no: 2, akun_id: akun['J4.01'], port_id: portP, tgl_transaksi: '2026-12-18', debit: '0.0000', kredit: '977114.0000', deskripsi: 'Outgoing', reference: REF },
      { line_no: 3, akun_id: akun['J2.01'], port_id: portP, tgl_transaksi: '2026-12-18', debit: '0.0000', kredit: '10748.2500', deskripsi: 'Outgoing', reference: REF },
    ]);
  });

  test('baris bernilai 0 dilewati; jurnal tanpa baris bernilai ditolak', async () => {
    const j = jurnal();
    const id = await postingJurnal(conn, { ...j, baris: [...j.baris, { akunId: akun['J1.02'], debit: '0' }] });
    assert.equal((await rincian(id)).length, 3);
    await assert.rejects(postingJurnal(conn, jurnal({ baris: [{ akunId: akun['J1.01'], debit: '0' }] })), galat('JURNAL_KOSONG'));
  });

  test('tidak seimbang satu sen pun ditolak dan tidak ada yang tertulis', async () => {
    const j = jurnal();
    j.baris[2] = { ...j.baris[2], kredit: '10748.24' };
    await assert.rejects(postingJurnal(conn, j), galat('TIDAK_SEIMBANG', '987.862,25', '987.862,24'));
    const [ada] = await conn.query<RowDataPacket[]>('SELECT 1 FROM jurnal WHERE no_jurnal = ?', [j.noJurnal]);
    assert.equal(ada.length, 0);
  });

  test('baris berisi debit & kredit sekaligus, atau negatif, ditolak', async () => {
    await assert.rejects(postingJurnal(conn, jurnal({
      baris: [{ akunId: akun['J1.01'], debit: '5', kredit: '5' }] })), galat('BARIS_TIDAK_SAH'));
    await assert.rejects(postingJurnal(conn, jurnal({
      baris: [{ akunId: akun['J1.01'], debit: '-5' }, { akunId: akun['J4.01'], kredit: '-5' }] })), galat('BARIS_TIDAK_SAH'));
  });

  test('akun induk, akun nonaktif, dan akun yang tidak ada ditolak', async () => {
    await assert.rejects(postingJurnal(conn, jurnal(seratus(akun.J1))), galat('AKUN_TIDAK_BISA_DIPOSTING', 'J1'));
    await assert.rejects(postingJurnal(conn, jurnal(seratus(akun['J1.03']))), galat('AKUN_TIDAK_BISA_DIPOSTING', 'J1.03'));
    await assert.rejects(postingJurnal(conn, jurnal(seratus(999999))), galat('AKUN_TIDAK_BISA_DIPOSTING', '999999'));
  });

  test('periode tertutup ditolak; bulan lain dan port lain tetap terbuka', async () => {
    await sql("INSERT INTO periode_akuntansi (port_id, tahun, bulan, status) VALUES (?, 2026, 11, 'CLOSED')", [portP]);
    await assert.rejects(postingJurnal(conn, jurnal({ tanggal: '2026-11-30' })), galat('PERIODE_TERTUTUP', '11/2026'));
    assert.ok(await postingJurnal(conn, jurnal({ tanggal: '2026-12-01' })));
    assert.ok(await postingJurnal(conn, jurnal({ tanggal: '2026-11-30', portId: portQ })));
  });
});

describe('jurnal pembalik (void)', () => {
  test('debit & kredit ditukar, jurnal asli tidak disentuh, tidak bisa dibalik dua kali', async () => {
    const id = await postingJurnal(conn, jurnal({ noJurnal: 'TES/BALIK' }));
    const sebelum = await potret(id);
    const idBalik = await balikJurnal(conn, { jurnalId: id, tanggal: '2026-12-20', userId: adminId });
    const [[b]] = await conn.query<RowDataPacket[]>(
      'SELECT no_jurnal, reversal_of_id, tgl_transaksi, tipe, source_type, source_id FROM jurnal WHERE id = ?', [idBalik]);
    assert.deepEqual({ ...b }, {
      no_jurnal: 'TES/BALIK/V', reversal_of_id: id, tgl_transaksi: '2026-12-20', tipe: 'OTOMATIS',
      source_type: 'TT_OUTGOING', source_id: 1,
    });
    assert.deepEqual((await rincian(idBalik)).map((r) => [r.akun_id, r.debit, r.kredit, r.tgl_transaksi]), [
      [akun['J1.01'], '0.0000', '987862.2500', '2026-12-20'],
      [akun['J4.01'], '977114.0000', '0.0000', '2026-12-20'],
      [akun['J2.01'], '10748.2500', '0.0000', '2026-12-20'],
    ]);
    assert.equal(await potret(id), sebelum);
    await assert.rejects(balikJurnal(conn, { jurnalId: id, tanggal: '2026-12-20', userId: adminId }), galat('SUDAH_DIBALIK'));
    await assert.rejects(balikJurnal(conn, { jurnalId: idBalik, tanggal: '2026-12-20', userId: adminId }), galat('TIDAK_BISA_DIBALIK'));
    await assert.rejects(balikJurnal(conn, { jurnalId: 999999, tanggal: '2026-12-20', userId: adminId }), galat('JURNAL_TIDAK_ADA'));
  });

  test('pembalik tetap bisa walau akunnya sudah dinonaktifkan', async () => {
    const id = await postingJurnal(conn, jurnal(seratus(akun['J1.02'])));
    await sql('UPDATE akun SET is_aktif = 0 WHERE id = ?', [akun['J1.02']]);
    assert.ok(await balikJurnal(conn, { jurnalId: id, tanggal: '2026-12-20', userId: adminId }));
    await sql('UPDATE akun SET is_aktif = 1 WHERE id = ?', [akun['J1.02']]);
  });
});

describe('Default Akun', () => {
  test('dicari di port sendiri, lalu head office, lalu port akar; semua kunci kosong disebut sekaligus', async () => {
    await sql('INSERT INTO default_akun (port_id, kode_setting, akun_id) VALUES (?, ?, ?), (?, ?, ?), (?, ?, ?)', [
      portAkar, 'PIUTANG_UMUM', akun['J1.01'], portAkar, 'HUTANG_PPN_TT', akun['J2.01'], portP, 'PIUTANG_UMUM', akun['J1.02']]);
    assert.deepEqual(await akunDefault(conn, portQ, ['PIUTANG_UMUM', 'HUTANG_PPN_TT']), {
      PIUTANG_UMUM: akun['J1.02'], HUTANG_PPN_TT: akun['J2.01'] });
    assert.deepEqual(await akunDefault(conn, portAkar, ['PIUTANG_UMUM']), { PIUTANG_UMUM: akun['J1.01'] });
    await assert.rejects(akunDefault(conn, portQ, ['PIUTANG_UMUM', 'BEBAN_SMU', 'HUTANG_SMU']), (e: unknown) =>
      galat('DEFAULT_AKUN_BELUM_DIATUR', 'Beban SMU', 'Hutang SMU')(e) && !(e as Error).message.includes('Piutang Umum'));
  });

  test('API hanya menerima kunci yang dikenal dan akun yang bisa diposting — juga saat diubah', async () => {
    const url = '/api/v1/default-akun';
    ditolak(await api.post(url).send({ port_id: portAkar, kode_setting: 'ASAL_SAJA', akun_id: akun['J1.01'] }), 'kode_setting');
    ditolak(await api.post(url).send({ port_id: portAkar, kode_setting: 'BEBAN_SMU', akun_id: akun.J1 }), 'akun_id');
    ditolak(await api.post(url).send({ port_id: portAkar, kode_setting: 'BEBAN_SMU', akun_id: akun['J1.03'] }), 'akun_id');
    const ok = await api.post(url).send({ port_id: portAkar, kode_setting: 'BEBAN_SMU', akun_id: akun['J1.02'] });
    assert.equal(ok.status, 201, JSON.stringify(ok.body));
    ditolak(await api.patch(`${url}/${portAkar},BEBAN_SMU`).send({ akun_id: akun.J1 }), 'akun_id');
    const [[tetap]] = await conn.query<RowDataPacket[]>(
      "SELECT akun_id FROM default_akun WHERE port_id = ? AND kode_setting = 'BEBAN_SMU'", [portAkar]);
    assert.equal(tetap.akun_id, akun['J1.02']);
    ditolak(await api.post('/api/v1/default-akun-kas-bank').send({ port_id: portAkar, jenis: 'KAS', akun_id: akun.J1 }), 'akun_id');
  });
});

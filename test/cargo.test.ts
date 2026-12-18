import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { DEFAULT_AKUN } from '../src/services/jurnal';
import { type Api, startApp } from './helpers';

let api: Api;
let pool: Pool;
let portAdmin: number;
let port: number;
let asal: number;
let tujuan: number;
let tanpaTarif: number;
let area: number;
let areaLain: number;
let m1: number;
let mLain: number;
let k1: number;
let k2: number;
let portLain: number;

async function buat(url: string, body: object) {
  const res = await api.post(`/api/v1/${url}`).send(body);
  assert.equal(res.status, 201, `${url} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

async function satu<T = RowDataPacket>(sql: string, params: unknown[] = []) {
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return rows[0] as T;
}

const hitungBaris = async (tabel: string) => Number((await satu(`SELECT COUNT(*) AS n FROM ${tabel}`)).n);

const KETENTUAN = [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }];
let urutSmu = 0;
const smuBaru = () => `888 0000 ${String(++urutSmu).padStart(4, '0')}`;

function isiTt(o: Record<string, unknown> = {}) {
  return {
    port_id: port,
    tgl_outgoing: '2026-11-20',
    konsumen_id: k1,
    maskapai_id: m1,
    no_smu: smuBaru(),
    flight: 'QG642',
    jenis_cargo: 'GENERAL',
    kota_asal_id: asal,
    kota_tujuan_id: tujuan,
    pengirim_nama: 'PENGIRIM UJI',
    pengirim_hp: '0800000001',
    penerima_nama: 'PENERIMA UJI',
    barang: [{ jumlah_koli: 1, jenis_barang: 'PAKET', panjang_cm: '10', lebar_cm: '10', tinggi_cm: '10', berat_kg: '10' }],
    tambahan: [{ komponen: 'LOADING', qty: '1', tarif: '5000' }],
    ...o,
  };
}

const simpanTt = (o: Record<string, unknown> = {}) => api.post('/api/v1/tt-outgoing').send(isiTt(o));

before(async () => {
  ({ pool, api, adminPortId: portAdmin } = await startApp());
  port = (await buat('port', { inisial: 'CGO01', kategori: 'CENTER', nama: 'PORT CARGO', head_office_id: portAdmin })).id;
  portLain = (await buat('port', { inisial: 'CGO02', kategori: 'CENTER', nama: 'PORT LAIN', head_office_id: portAdmin })).id;
  const group = (await buat('group-maskapai', { nama: 'GROUP CARGO' })).id;
  asal = (await buat('kota', { kode: 'CGA', nama: 'KOTA ASAL CARGO' })).id;
  tujuan = (await buat('kota', { kode: 'CGB', nama: 'KOTA TUJUAN CARGO' })).id;
  tanpaTarif = (await buat('kota', { kode: 'CGC', nama: 'KOTA TANPA TARIF' })).id;
  area = (await buat('area', { kota_id: tujuan, kode: 'CGB-01', nama: 'AREA TUJUAN' })).id;
  areaLain = (await buat('area', { kota_id: asal, kode: 'CGA-01', nama: 'AREA ASAL' })).id;
  m1 = (await buat('maskapai', { port_id: port, group_maskapai_id: group, nama: 'KONTRAK CARGO', ketentuan: KETENTUAN })).id;
  mLain = (await buat('maskapai', { port_id: portLain, group_maskapai_id: group, nama: 'KONTRAK PORT LAIN', ketentuan: KETENTUAN })).id;
  k1 = (await buat('konsumen', { port_id: port, nama: 'KONSUMEN CARGO', kena_harga_minim_outgoing: false, ppn_kategori: 'UMUM' })).id;
  await buat('rate-maskapai-jual', {
    port_id: port, kota_asal_id: asal, maskapai_id: m1, harga_pokok_dok: '20000', harga_jual_dok: '25000',
    kota: [{ kota_id: tujuan, harga_pokok: '6000', harga_jual_allin: '7000' }],
  });
  await buat('rate-ra-jual', { port_id: port, general_per_kg: '700' });
  k2 = (await buat('konsumen', { port_id: port, nama: 'KONSUMEN KEDUA' })).id;
  await buat('rate-incoming-wh', {
    port_id: port, jual_biaya_admin: '8500', jual_per_kg: '2500', pokok_biaya_print_smu: '999.90',
    pokok_biaya_admin: '5000', pokok_per_kg: '800', pokok_pjkp2u_per_kg: '100',
    handling: [{ group_maskapai_id: group, handling_per_kg: '100' }],
  });

  const [induk] = await pool.query<ResultSetHeader>(
    `INSERT INTO akun (no_akun, nama, tipe_akun, normal_balance, statement, level, is_postable)
     VALUES ('C', 'INDUK CARGO', 1, 'D', 'B', 1, 0)`);
  for (const [i, kunci] of Object.keys(DEFAULT_AKUN).entries()) {
    const [r] = await pool.query<ResultSetHeader>(
      `INSERT INTO akun (no_akun, nama, parent_id, tipe_akun, normal_balance, statement, level, is_postable)
       VALUES (?, ?, ?, 1, 'D', 'B', 2, 1)`, [`C.${String(i + 1).padStart(2, '0')}`, kunci, induk.insertId]);
    await pool.query('INSERT INTO default_akun (port_id, kode_setting, akun_id) VALUES (?, ?, ?)', [portAdmin, kunci, r.insertId]);
  }
});

after(async () => {
  await pool.end();
});

async function jurnalTt(sumber: string, id: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT j.id, j.no_jurnal, j.tgl_transaksi, j.reversal_of_id, a.nama AS kunci, d.debit, d.kredit
       FROM jurnal j JOIN jurnal_detail d ON d.jurnal_id = j.id JOIN akun a ON a.id = d.akun_id
      WHERE j.source_type = ? AND j.source_id = ? ORDER BY j.id, d.line_no`, [sumber, id]);
  return rows;
}

describe('TT Outgoing — hitung (F8 Set Rate / Ref. Rate)', () => {
  test('mengembalikan hasil mesin tarif tanpa menulis apa pun', async () => {
    const res = await api.post('/api/v1/tt-outgoing/hitung').send(isiTt());
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const h = res.body.data;
    assert.equal(h.berat_dikenakan_kg, '10.000');
    assert.deepEqual(h.biaya.map((b: { komponen: string; nilai_pokok: string; nilai_jual: string }) =>
      [b.komponen, b.nilai_pokok, b.nilai_jual]), [
      ['SMU', '60000.0000', '70000.0000'],
      ['DOK', '20000.0000', '25000.0000'],
      ['RA', '0.0000', '7000.0000'],
      ['LOADING', '0.0000', '5000.0000'],
    ]);
    assert.deepEqual([h.sub_total, h.ppn_persen, h.ppn, h.grand_total], ['107000.0000', '11.0000', '11770.0000', '118770.0000']);
    assert.equal(await hitungBaris('tt_outgoing'), 0);
    assert.equal(await hitungBaris('document_counter'), 0);
  });

  test('tarif tidak ada → 422 TARIF_TIDAK_ADA', async () => {
    const res = await api.post('/api/v1/tt-outgoing/hitung').send(isiTt({ kota_tujuan_id: tanpaTarif }));
    assert.equal(res.status, 422);
    assert.equal(res.body.error.code, 'TARIF_TIDAK_ADA');
  });
});

describe('TT Outgoing — simpan', () => {
  test('satu transaksi: nomor, nilai dari server, barang, biaya, checklist, jurnal, audit', async () => {
    const res = await simpanTt({ grand_total: '1', sub_total: '1', diskon: '0' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const tt = res.body.data;
    assert.equal(tt.no_tt, 'CGO01/2026/2000001');
    assert.deepEqual([tt.sub_total, tt.ppn_persen, tt.ppn, tt.grand_total, tt.is_umum, tt.sts_pembayaran],
      ['107000.0000', '11.0000', '11770.0000', '118770.0000', false, 'BELUM']);
    assert.deepEqual([tt.total_koli, tt.total_berat_kg, tt.berat_dikenakan_kg, tt.tarif_per_kg], [1, '10.000', '10.000', '7000.0000']);
    assert.equal(tt.barang.length, 1);
    assert.equal(tt.barang[0].jumlah_kg, '10.000');
    assert.equal(tt.biaya.length, 4);
    assert.equal(tt.checklist[0].status, 'IN_PROGRESS');
    assert.equal(tt.warehouse[0].status, 'IN_PROGRESS');

    const j = await jurnalTt('TT_OUTGOING', tt.id);
    assert.ok(j.every((r) => r.no_jurnal === tt.no_tt && r.tgl_transaksi === '2026-11-20'));
    assert.deepEqual(j.map((r) => [r.kunci, r.debit, r.kredit]), [
      ['PIUTANG_UMUM', '118770.0000', '0.0000'],
      ['BEBAN_SMU', '80000.0000', '0.0000'],
      ['PENDAPATAN_OUTGOING', '0.0000', '107000.0000'],
      ['HUTANG_PPN_TT', '0.0000', '11770.0000'],
      ['HUTANG_SMU', '0.0000', '60000.0000'],
      ['HUTANG_SMU_DOKUMEN', '0.0000', '20000.0000'],
    ]);
    const audit = await satu("SELECT aksi, port_id FROM audit_log WHERE tabel = 'tt_outgoing' AND record_id = ?", [String(tt.id)]);
    assert.deepEqual([audit.aksi, audit.port_id], ['TAMBAH', port]);

    const kedua = await simpanTt();
    assert.equal(kedua.body.data.no_tt, 'CGO01/2026/2000002');
  });

  test('nomor urut per tahun tanggal TT', async () => {
    const res = await simpanTt({ tgl_outgoing: '2025-12-31' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.no_tt, 'CGO01/2025/2000001');
  });

  test('SMU yang dipakai TT aktif → 409 no_smu, tanpa jejak, nomor tidak loncat', async () => {
    const no = smuBaru();
    const pertama = await simpanTt({ no_smu: no });
    assert.equal(pertama.status, 201);
    const urut = Number(pertama.body.data.no_tt.slice(-6));
    const [tt, jurnal] = [await hitungBaris('tt_outgoing'), await hitungBaris('jurnal')];
    const ganda = await simpanTt({ no_smu: no });
    assert.equal(ganda.status, 409, JSON.stringify(ganda.body));
    assert.equal(ganda.body.error.details[0].field, 'no_smu');
    assert.deepEqual([await hitungBaris('tt_outgoing'), await hitungBaris('jurnal')], [tt, jurnal]);
    const berikut = await simpanTt();
    assert.equal(Number(berikut.body.data.no_tt.slice(-6)), urut + 1);
  });

  test('periode tertutup → 422 PERIODE_TERTUTUP, TT & nomor batal', async () => {
    await pool.query("INSERT INTO periode_akuntansi (port_id, tahun, bulan, status) VALUES (?, 2026, 10, 'CLOSED')", [port]);
    const tt = await hitungBaris('tt_outgoing');
    const res = await simpanTt({ tgl_outgoing: '2026-10-15' });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.code, 'PERIODE_TERTUTUP');
    assert.equal(await hitungBaris('tt_outgoing'), tt);
    const c = await satu("SELECT last_number FROM document_counter WHERE port_id = ? AND periode_key = '2026'", [port]);
    const lanjut = await simpanTt();
    assert.equal(Number(lanjut.body.data.no_tt.slice(-6)), Number(c.last_number) + 1);
  });

  test('validasi isian', async () => {
    const kasus: [Record<string, unknown>, string][] = [
      [{ tgl_outgoing: '2999-01-01' }, 'tgl_outgoing'],
      [{ barang: [] }, 'barang'],
      [{ jenis_cargo: 'SPECIFIC' }, 'jenis_specific_cargo_id'],
      [{ beli_dari_vendor: true }, 'vendor_id'],
      [{ maskapai_id: mLain }, 'maskapai_id'],
      [{ area_tujuan_id: areaLain }, 'area_tujuan_id'],
      [{ no_smu: '' }, 'no_smu'],
      [{ pengirim_hp: '' }, 'pengirim_hp'],
      [{ barang: [{ jumlah_koli: 0, jenis_barang: 'X', panjang_cm: '1', lebar_cm: '1', tinggi_cm: '1', berat_kg: '1' }] }, 'barang.0.jumlah_koli'],
      [{ tambahan: [{ komponen: 'LOADING', qty: '-1', tarif: '5000' }] }, 'tambahan.0.qty'],
      [{ barang: Array.from({ length: 101 }, () => isiTt().barang[0]) }, 'barang'],
    ];
    for (const [o, field] of kasus) {
      const res = await simpanTt(o);
      assert.equal(res.status, 422, `${field} ${JSON.stringify(res.body)}`);
      assert.equal(res.body.error.details?.[0]?.field, field, JSON.stringify(res.body));
    }
    const ok = await simpanTt({ area_tujuan_id: area, konsumen_id: null });
    assert.equal(ok.status, 201, JSON.stringify(ok.body));
    assert.equal(ok.body.data.is_umum, true);
  });
});

describe('TT Outgoing — ubah & void', () => {
  test('ubah hanya isian non-uang, wajib versi', async () => {
    const tt = (await simpanTt()).body.data;
    const url = `/api/v1/tt-outgoing/${tt.id}`;
    assert.equal((await api.patch(url).send({ catatan: 'X' })).status, 422);
    const uang = await api.patch(url).send({ updated_at: tt.updated_at, diskon: '1000' });
    assert.equal(uang.status, 422);
    assert.equal(uang.body.error.details[0].field, 'diskon');
    const res = await api.patch(url).send({ updated_at: tt.updated_at, catatan: 'TITIP', penerima_nama: 'BARU', area_tujuan_id: area });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual([res.body.data.catatan, res.body.data.penerima_nama, res.body.data.grand_total], ['TITIP', 'BARU', tt.grand_total]);
    const basi = await api.patch(url).send({ updated_at: tt.updated_at, catatan: 'LAGI' });
    assert.equal(basi.status, 409);
    const audit = await satu("SELECT COUNT(*) AS n FROM audit_log WHERE tabel = 'tt_outgoing' AND record_id = ? AND aksi = 'UBAH'", [String(tt.id)]);
    assert.equal(Number(audit.n), 1);
  });

  test('Chg SMU: boleh ke SMU bebas, ditolak bila dipakai TT aktif', async () => {
    const a = (await simpanTt()).body.data;
    const b = (await simpanTt()).body.data;
    const ganti = await api.patch(`/api/v1/tt-outgoing/${a.id}`).send({ updated_at: a.updated_at, no_smu: b.no_smu });
    assert.equal(ganti.status, 409);
    const bebas = smuBaru();
    const ok = await api.patch(`/api/v1/tt-outgoing/${a.id}`).send({ updated_at: a.updated_at, no_smu: bebas });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.equal(ok.body.data.no_smu, bebas);
  });

  test('void: jurnal pembalik, SMU lepas, tidak bisa dua kali, tidak bisa diubah', async () => {
    const tt = (await simpanTt()).body.data;
    const url = `/api/v1/tt-outgoing/${tt.id}`;
    assert.equal((await api.post(`${url}/void`).send({})).status, 422);
    const res = await api.post(`${url}/void`).send({ alasan: 'SALAH KOTA' });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual([res.body.data.is_void, res.body.data.void_alasan], [true, 'SALAH KOTA']);
    assert.ok(res.body.data.tgl_void);

    const j = await jurnalTt('TT_OUTGOING', tt.id);
    const [asli, balik] = [j.filter((r) => r.reversal_of_id === null), j.filter((r) => r.reversal_of_id !== null)];
    assert.equal(balik.length, asli.length);
    assert.equal(balik[0].no_jurnal, `${tt.no_tt}/V`);
    assert.deepEqual(balik.map((r) => [r.kunci, r.debit, r.kredit]), asli.map((r) => [r.kunci, r.kredit, r.debit]));

    assert.equal((await api.post(`${url}/void`).send({ alasan: 'LAGI' })).status, 409);
    assert.equal((await api.patch(url).send({ updated_at: res.body.data.updated_at, catatan: 'X' })).status, 409);
    assert.equal((await simpanTt({ no_smu: tt.no_smu })).status, 201);
  });

  test('TT yang sudah ditagih tidak bisa di-void atau diubah', async () => {
    const tt = (await simpanTt()).body.data;
    await pool.query("UPDATE tt_outgoing SET sts_pembayaran = 'DITAGIH' WHERE id = ?", [tt.id]);
    assert.equal((await api.post(`/api/v1/tt-outgoing/${tt.id}/void`).send({ alasan: 'X' })).status, 409);
    assert.equal((await api.patch(`/api/v1/tt-outgoing/${tt.id}`).send({ updated_at: tt.updated_at, catatan: 'X' })).status, 409);
  });
});

async function checklistMasuk(o: { port?: number; konsumen?: number | null } = {}) {
  const [r] = await pool.query<ResultSetHeader>(
    `INSERT INTO checklist_incoming (port_id, tanggal, no_smu, maskapai_id, konsumen_id, jenis_cargo, penerima_nama,
       jml_koli_manifest, jml_koli_fisik, jml_kg_manifest, jml_kg_fisik)
     VALUES (?, '2026-11-20', ?, ?, ?, 'GENERAL', 'PENERIMA', 2, 2, '100', '100')`,
    [o.port ?? port, smuBaru(), o.port === portLain ? mLain : m1, o.konsumen === undefined ? k1 : o.konsumen]);
  return r.insertId;
}

const smuMasuk = (id: number, o: Record<string, unknown> = {}) => ({
  checklist_incoming_id: id, pengirim_nama: 'PENGIRIM', pengirim_alamat: 'JAKARTA', print_smu: true,
  jasa_door_qty: '1', jasa_door_tarif: '10000', ...o,
});

const isiMasuk = (smu: object[], o: Record<string, unknown> = {}) => ({
  port_id: port, tgl_incoming: '2026-11-20', penerima_nama: 'PENERIMA', penerima_hp: '0800000002', smu, ...o,
});

describe('TT Incoming', () => {
  test('hitung tanpa menulis', async () => {
    const c = await checklistMasuk();
    const res = await api.post('/api/v1/tt-incoming/hitung').send(isiMasuk([smuMasuk(c)]));
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual([res.body.data.grand_total, res.body.data.pokok_warehouse], ['310244.8900', '95999.9000']);
    assert.equal((await satu('SELECT tt_incoming_id FROM checklist_incoming WHERE id = ?', [c])).tt_incoming_id, null);
  });

  test('simpan: nomor, nilai dari server, SMU dari checklist, jurnal', async () => {
    const c = await checklistMasuk();
    const res = await api.post('/api/v1/tt-incoming').send(isiMasuk([smuMasuk(c)], { grand_total: '1' }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const tt = res.body.data;
    assert.equal(tt.no_tt, 'CGO01/2026/1000001');
    assert.deepEqual(
      [tt.konsumen_id, tt.is_umum, tt.jml_smu, tt.total_koli, tt.total_berat_kg, tt.biaya_admin, tt.biaya_dikenakan,
        tt.handling_charge, tt.total_biaya_print_smu, tt.total_jasa_door, tt.ppn_persen, tt.ppn, tt.grand_total, tt.pokok_warehouse],
      [k1, false, 1, 2, '100.000', '8500.0000', '250000.0000', '10000.0000', '999.9000', '10000.0000', '11.0000', '30744.9900',
        '310244.8900', '95999.9000']);
    assert.equal(tt.smu.length, 1);
    assert.deepEqual([tt.smu[0].maskapai_id, tt.smu[0].konsumen_id, tt.smu[0].jumlah_kg, tt.smu[0].biaya_print_smu],
      [m1, k1, '100.000', '999.9000']);
    const cek = await satu('SELECT tt_incoming_id, sts_tt FROM checklist_incoming WHERE id = ?', [c]);
    assert.deepEqual([cek.tt_incoming_id, cek.sts_tt], [tt.id, 'COMPLETE']);
    const j = await jurnalTt('TT_INCOMING', tt.id);
    assert.deepEqual(j.map((r) => [r.kunci, r.debit, r.kredit]), [
      ['PIUTANG_UMUM', '310244.8900', '0.0000'],
      ['BEBAN_WAREHOUSE', '95999.9000', '0.0000'],
      ['PENDAPATAN_INCOMING', '0.0000', '279499.9000'],
      ['HUTANG_PPN_TT', '0.0000', '30744.9900'],
      ['HUTANG_WAREHOUSE', '0.0000', '95999.9000'],
    ]);
  });

  test('aturan SMU: sudah ber-TT, konsumen campur, port lain, ganda, kosong', async () => {
    const c = await checklistMasuk();
    assert.equal((await api.post('/api/v1/tt-incoming').send(isiMasuk([smuMasuk(c)]))).status, 201);
    const jumlah = await hitungBaris('tt_incoming');
    const kasus: [object[], number, string][] = [
      [[smuMasuk(c)], 409, 'smu.0.checklist_incoming_id'],
      [[smuMasuk(await checklistMasuk()), smuMasuk(await checklistMasuk({ konsumen: k2 }))], 422, 'smu'],
      [[smuMasuk(await checklistMasuk({ port: portLain }))], 422, 'smu.0.checklist_incoming_id'],
      [(() => { const id = 0; return [smuMasuk(id)]; })(), 422, 'smu.0.checklist_incoming_id'],
      [[], 422, 'smu'],
      [[smuMasuk(await checklistMasuk(), { pengirim_nama: '' })], 422, 'smu.0.pengirim_nama'],
    ];
    const dobel = await checklistMasuk();
    kasus.push([[smuMasuk(dobel), smuMasuk(dobel)], 422, 'smu.1.checklist_incoming_id']);
    for (const [smu, status, field] of kasus) {
      const res = await api.post('/api/v1/tt-incoming').send(isiMasuk(smu));
      assert.equal(res.status, status, `${field} ${JSON.stringify(res.body)}`);
      assert.equal(res.body.error.details?.[0]?.field, field, JSON.stringify(res.body));
    }
    assert.equal(await hitungBaris('tt_incoming'), jumlah);
  });

  test('ubah non-uang & void melepas checklist', async () => {
    const c = await checklistMasuk();
    const tt = (await api.post('/api/v1/tt-incoming').send(isiMasuk([smuMasuk(c)]))).body.data;
    const url = `/api/v1/tt-incoming/${tt.id}`;
    const uang = await api.patch(url).send({ updated_at: tt.updated_at, grand_total: '1' });
    assert.equal(uang.status, 422);
    const ubah = await api.patch(url).send({ updated_at: tt.updated_at, penerima_nama: 'GANTI', catatan: 'C' });
    assert.equal(ubah.status, 200, JSON.stringify(ubah.body));
    assert.equal(ubah.body.data.penerima_nama, 'GANTI');

    const v = await api.post(`${url}/void`).send({ alasan: 'DOBEL' });
    assert.equal(v.status, 200, JSON.stringify(v.body));
    assert.deepEqual([v.body.data.is_void, v.body.data.void_alasan], [true, 'DOBEL']);
    const j = await jurnalTt('TT_INCOMING', tt.id);
    assert.equal(j.filter((r) => r.reversal_of_id !== null).length, 5);
    const cek = await satu('SELECT tt_incoming_id, sts_tt FROM checklist_incoming WHERE id = ?', [c]);
    assert.deepEqual([cek.tt_incoming_id, cek.sts_tt], [null, 'IN_PROGRESS']);
    assert.equal((await api.post(`${url}/void`).send({ alasan: 'LAGI' })).status, 409);
    assert.equal((await api.post('/api/v1/tt-incoming').send(isiMasuk([smuMasuk(c)]))).status, 201);
  });
});

describe('Checklist Incoming (CRUD generik + aturan)', () => {
  const isiCk = (o: Record<string, unknown> = {}) => ({
    port_id: port, tanggal: '2026-11-21', no_smu: smuBaru(), maskapai_id: m1, konsumen_id: k1, jenis_cargo: 'GENERAL',
    penerima_nama: 'PENERIMA', jml_koli_manifest: 1, jml_koli_fisik: 1, jml_kg_manifest: '5', jml_kg_fisik: '5', ...o,
  });

  test('tambah, ubah, hapus selama belum ber-TT; tautan TT tidak bisa diisi klien', async () => {
    const res = await api.post('/api/v1/checklist-incoming').send(isiCk({ tt_incoming_id: 1 }));
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.deepEqual([res.body.data.tt_incoming_id, res.body.data.sts_tt], [null, 'IN_PROGRESS']);
    const url = `/api/v1/checklist-incoming/${res.body.data.id}`;
    const ubah = await api.patch(url).send({ updated_at: null, jml_kg_fisik: '6' });
    assert.equal(ubah.status, 200, JSON.stringify(ubah.body));
    assert.equal((await api.delete(url)).status, 200);
  });

  test('aturan port & jenis cargo', async () => {
    const kasus: [Record<string, unknown>, string][] = [
      [{ maskapai_id: mLain }, 'maskapai_id'],
      [{ jenis_cargo: 'SPECIFIC' }, 'jenis_specific_cargo_id'],
    ];
    for (const [o, field] of kasus) {
      const res = await api.post('/api/v1/checklist-incoming').send(isiCk(o));
      assert.equal(res.status, 422, JSON.stringify(res.body));
      assert.equal(res.body.error.details[0].field, field);
    }
  });

  test('sudah ber-TT → tidak bisa diubah atau dihapus', async () => {
    const c = (await api.post('/api/v1/checklist-incoming').send(isiCk())).body.data;
    assert.equal((await api.post('/api/v1/tt-incoming').send(isiMasuk([smuMasuk(c.id)]))).status, 201);
    const url = `/api/v1/checklist-incoming/${c.id}`;
    assert.equal((await api.patch(url).send({ jml_kg_fisik: '7' })).status, 409);
    assert.equal((await api.delete(url)).status, 409);
  });
});

describe('Checklist Outgoing, Checklist Warehouse, Monitoring', () => {
  test('daftar + simpan grid Checklist Outgoing', async () => {
    const tt = (await simpanTt()).body.data;
    const daftar = await api.get(`/api/v1/checklist-outgoing?no_smu=${encodeURIComponent(tt.no_smu)}&status_outgoing=IN_PROGRESS`);
    assert.equal(daftar.status, 200, JSON.stringify(daftar.body));
    assert.equal(daftar.body.data.length, 1);
    const baris = daftar.body.data[0];
    assert.deepEqual([baris.no_tt, baris.status_outgoing, baris.status_warehouse, baris.is_void], [tt.no_tt, 'IN_PROGRESS', 'IN_PROGRESS', false]);

    const simpan = await api.put('/api/v1/checklist-outgoing').send({
      baris: [{ tt_outgoing_id: tt.id, is_complete: true, keterangan: 'SUDAH', tgl_update: baris.tgl_update_outgoing }],
    });
    assert.equal(simpan.status, 200, JSON.stringify(simpan.body));
    const lagi = (await api.get(`/api/v1/checklist-outgoing?no_smu=${encodeURIComponent(tt.no_smu)}`)).body.data[0];
    assert.deepEqual([lagi.status_outgoing, lagi.keterangan_outgoing], ['COMPLETE', 'SUDAH']);
    assert.ok(lagi.tgl_checklist_outgoing);
    const basi = await api.put('/api/v1/checklist-outgoing').send({
      baris: [{ tt_outgoing_id: tt.id, is_complete: false, tgl_update: baris.tgl_update_outgoing }],
    });
    assert.equal(basi.status, 409);
    assert.equal(basi.body.error.details[0].field, 'baris.0.tgl_update');
  });

  test('Checklist Warehouse: Complete = Berangkat / Gagal Berangkat; filter terbuka; TT void ditolak', async () => {
    const tt = (await simpanTt()).body.data;
    const smu = encodeURIComponent(tt.no_smu);
    const simpan = (status: string, tgl: unknown) =>
      api.put('/api/v1/checklist-warehouse').send({ baris: [{ tt_outgoing_id: tt.id, status, keterangan: status, tgl_update: tgl }] });
    assert.equal((await simpan('SALAH', null)).status, 422);
    assert.equal((await simpan('TUNDA', null)).status, 200);
    let b = (await api.get(`/api/v1/checklist-warehouse?no_smu=${smu}&status_warehouse=TERBUKA`)).body.data[0];
    assert.deepEqual([b.status_warehouse, b.complete_warehouse], ['TUNDA', false]);
    assert.equal((await simpan('BERANGKAT', b.tgl_update_warehouse)).status, 200);
    b = (await api.get(`/api/v1/monitoring-outgoing?no_smu=${smu}&status_warehouse=COMPLETE`)).body.data[0];
    assert.deepEqual([b.status_warehouse, b.complete_warehouse], ['BERANGKAT', true]);
    assert.equal((await api.get(`/api/v1/checklist-warehouse?no_smu=${smu}&status_warehouse=TERBUKA`)).body.data.length, 0);

    await api.post(`/api/v1/tt-outgoing/${tt.id}/void`).send({ alasan: 'X' });
    const v = await api.put('/api/v1/checklist-outgoing').send({ baris: [{ tt_outgoing_id: tt.id, is_complete: true, tgl_update: null }] });
    assert.equal(v.status, 409);
  });

  test('List Rates Outgoing dari Maskapai Jual per kota', async () => {
    const res = await api.get(`/api/v1/list-rates-outgoing?maskapai_id=${m1}`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.length, 1);
    const r = res.body.data[0];
    assert.deepEqual([r.maskapai_nama, r.kota_tujuan_kode, r.harga_jual_allin, r.harga_jual_dok], ['KONTRAK CARGO', 'CGB', '7000.0000', '25000.0000']);
    assert.equal(res.body.meta.total, 1);
  });
});

describe('Stok SMU', () => {
  const batch = (o: Record<string, unknown>) =>
    api.post('/api/v1/stok-smu').send({ port_id: port, tanggal: '2026-11-20', maskapai_id: m1, format_input: '888 77 ###', maks_poin: 6, nilai_awal: 1, ...o });

  test('batch berdasarkan range & jumlah; daftar', async () => {
    const r = await batch({ nilai_akhir: 3 });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.deepEqual([r.body.data.jumlah, r.body.data.nilai_awal, r.body.data.nilai_akhir], [3, '1', '3']);
    const j = await batch({ nilai_awal: 4, jumlah: 2 });
    assert.equal(j.status, 201, JSON.stringify(j.body));
    const daftar = await api.get('/api/v1/daftar-stok-smu?q=888 77');
    assert.equal(daftar.status, 200, JSON.stringify(daftar.body));
    assert.deepEqual(daftar.body.data.map((s: { no_smu: string; status: string }) => [s.no_smu, s.status]).sort(), [
      ['888 77 001', 'TERSEDIA'], ['888 77 002', 'TERSEDIA'], ['888 77 003', 'TERSEDIA'], ['888 77 004', 'TERSEDIA'], ['888 77 005', 'TERSEDIA'],
    ]);
  });

  test('validasi batch & nomor ganda', async () => {
    const kasus: [Record<string, unknown>, number, string][] = [
      [{ format_input: '888 77 001', jumlah: 1 }, 422, 'format_input'],
      [{ nilai_akhir: 3, jumlah: 3 }, 422, 'jumlah'],
      [{}, 422, 'jumlah'],
      [{ nilai_awal: 1, jumlah: 1001 }, 422, 'jumlah'],
      [{ nilai_awal: 999, jumlah: 2 }, 422, 'format_input'],
      [{ nilai_awal: 5, nilai_akhir: 4 }, 422, 'nilai_akhir'],
      [{ maskapai_id: mLain, jumlah: 1 }, 422, 'maskapai_id'],
      [{ nilai_awal: 3, jumlah: 1 }, 409, 'no_smu'],
    ];
    const stok = await hitungBaris('stok_smu');
    for (const [o, status, field] of kasus) {
      const res = await batch(o);
      assert.equal(res.status, status, `${field} ${JSON.stringify(res.body)}`);
      assert.equal(res.body.error.details?.[0]?.field, field, JSON.stringify(res.body));
    }
    assert.equal(await hitungBaris('stok_smu'), stok);
  });

  test('TT memakai SMU dari stok: Terpakai, void → Void; hapus hanya yang Tersedia', async () => {
    const tt = (await simpanTt({ no_smu: '888 77 002' })).body.data;
    const s = await satu("SELECT id, status, tt_outgoing_id FROM stok_smu WHERE no_smu = '888 77 002'");
    assert.deepEqual([s.status, s.tt_outgoing_id, tt.stok_smu_id], ['TERPAKAI', tt.id, s.id]);
    const terpakai = await api.delete(`/api/v1/stok-smu/${s.id}`);
    assert.deepEqual([terpakai.status, terpakai.body.error.code], [409, 'SMU_TIDAK_TERSEDIA']);
    await api.post(`/api/v1/tt-outgoing/${tt.id}/void`).send({ alasan: 'X' });
    assert.equal((await satu('SELECT status FROM stok_smu WHERE id = ?', [s.id])).status, 'VOID');
    const bebas = await satu("SELECT id FROM stok_smu WHERE no_smu = '888 77 005'");
    assert.equal((await api.delete(`/api/v1/stok-smu/${bebas.id}`)).status, 200);
    assert.equal(await satu('SELECT id FROM stok_smu WHERE id = ?', [bebas.id]), undefined);
  });
});

import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import { type Api, startApp } from './helpers';

let api: Api;
let pool: Pool;
let adminPortId: number;
let port: { id: number; kode: string };
let groupId: number;
let kotaId: number;

async function buat(url: string, body: object) {
  const res = await api.post(url).send(body);
  assert.equal(res.status, 201, `${url} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

const KETENTUAN = [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }];
const buatMaskapai = (body: object = {}) =>
  api.post('/api/v1/maskapai').send({ port_id: port.id, group_maskapai_id: groupId, nama: 'KONTRAK', ketentuan: KETENTUAN, ...body });

before(async () => {
  ({ pool, api, adminPortId } = await startApp());
  port = await buat('/api/v1/port', { inisial: 'MD01', kategori: 'CENTER', nama: 'PORT MASTER', head_office_id: adminPortId });
  groupId = (await buat('/api/v1/group-maskapai', { nama: 'GROUP MASTER', format_smu: '990 ____ ____' })).id;
  kotaId = (await buat('/api/v1/kota', { kode: 'KMD', nama: 'KOTA MASTER' })).id;
});

after(async () => {
  await pool.end();
});

describe('M4 saldo awal tidak lewat Master Data', () => {
  test('saldo awal & eliminasi yang dikirim lewat /akun tidak tersimpan', async () => {
    const res = await api.post('/api/v1/akun').send({
      no_akun: '1.7', nama: 'AKUN M4', tipe_akun: 1, normal_balance: 'D', statement: 'B',
      saldo_awal: [{ port_id: adminPortId, tahun: 2026, tanggal: '2026-01-01', debit: '1000' }],
      eliminasi: [{ keterangan: 'X' }],
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.saldo_awal, undefined);
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT (SELECT COUNT(*) FROM akun_saldo_awal WHERE akun_id = ?) AS saldo,
              (SELECT COUNT(*) FROM akun_eliminasi WHERE akun_id = ?) AS elim`, [res.body.data.id, res.body.data.id]);
    assert.deepEqual([Number(rows[0].saldo), Number(rows[0].elim)], [0, 0]);
  });

  test('endpoint saldo awal & eliminasi tertutup, juga untuk admin', async () => {
    for (const url of ['/api/v1/akun-saldo-awal', '/api/v1/akun-eliminasi']) {
      assert.equal((await api.get(url)).status, 403, url);
      assert.equal((await api.post(url).send({})).status, 403, url);
    }
  });

  test('saldo awal deposit konsumen diabaikan', async () => {
    const res = await api.post('/api/v1/konsumen')
      .send({ kode: 'KS-M4', port_id: adminPortId, nama: 'KONSUMEN M4', pakai_deposit: true, saldo_awal_deposit: '500' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(Number(res.body.data.saldo_awal_deposit), 0);
  });
});

describe('M5 kode otomatis', () => {
  test('kode dibuat server sesuai format desktop, kiriman klien diabaikan', async () => {
    const k1 = await buat('/api/v1/konsumen', { kode: 'KS-NGAWUR', port_id: port.id, nama: 'abc trans' });
    const k2 = await buat('/api/v1/konsumen', { port_id: port.id, nama: 'Apel' });
    const k3 = await buat('/api/v1/konsumen', { port_id: port.id, nama: '21 express (wh)' });
    assert.deepEqual([k1.kode, k2.kode, k3.kode], ['KS-A001', 'KS-A002', 'KS-2001']);
    assert.equal((await buat('/api/v1/vendor', { port_id: port.id, nama: 'beta' })).kode, 'VD-B001');
    assert.equal((await buat('/api/v1/vendor-ra', { port_id: port.id, nama: 'cakra' })).kode, 'VR-C001');
    assert.equal((await buat('/api/v1/jenis-specific-cargo', { kode: 'X', nama: 'LIVE ANIMAL' })).kode, 'SC-001');
    assert.equal((await buat('/api/v1/group-maskapai', { nama: 'GROUP KEDUA' })).kode, 'MG00002');
    assert.equal(port.kode, 'PR00015');
    const m = await buatMaskapai({ kode: 'MP-999' });
    assert.equal(m.status, 201, JSON.stringify(m.body));
    assert.equal(m.body.data.kode, 'MP-001');
  });

  test('kode tidak bisa diubah', async () => {
    const k = await buat('/api/v1/konsumen', { port_id: port.id, nama: 'Delta' });
    const res = await api.patch(`/api/v1/konsumen/${k.id}`).send({ kode: 'KS-X999', nama: 'Delta Baru' });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual([res.body.data.kode, res.body.data.nama], [k.kode, 'Delta Baru']);
  });

  test('simpan serentak tetap menghasilkan kode berbeda', async () => {
    const hasil = await Promise.all([1, 2, 3, 4].map((i) =>
      api.post('/api/v1/konsumen').send({ port_id: port.id, nama: `Zeta ${i}` })));
    assert.deepEqual(hasil.map((r) => r.status), [201, 201, 201, 201], JSON.stringify(hasil.map((r) => r.body)));
    assert.deepEqual(hasil.map((r) => r.body.data.kode).sort(), ['KS-Z001', 'KS-Z002', 'KS-Z003', 'KS-Z004']);
  });

  test('nama tanpa huruf atau angka ditolak', async () => {
    const res = await api.post('/api/v1/konsumen').send({ port_id: port.id, nama: '---' });
    assert.equal(res.status, 422);
    assert.deepEqual(res.body.error.details, [{ field: 'nama', message: 'harus mengandung huruf atau angka' }]);
  });
});

describe('M6 kode akun', () => {
  test('akun teratas: sifat dari tipe, isian klien untuk kolom hitungan diabaikan', async () => {
    const a = await buat('/api/v1/akun',
      { no_akun: '1.9', nama: 'ASET UJI', tipe_akun: 1, normal_balance: 'K', statement: 'I', level: 7, is_postable: false });
    assert.deepEqual([a.normal_balance, a.statement, a.level, a.is_postable], ['D', 'B', 1, true]);
  });

  test('sub-akun mewarisi induk; induk tidak bisa diposting selama punya sub-akun', async () => {
    const induk = await buat('/api/v1/akun', { no_akun: '4.9', nama: 'PENDAPATAN UJI', tipe_akun: 4 });
    const anak = await buat('/api/v1/akun', { no_akun: '4.9.01', nama: 'PENDAPATAN UJI 1', tipe_akun: 1, parent_id: induk.id });
    assert.deepEqual([anak.tipe_akun, anak.normal_balance, anak.statement, anak.level, anak.is_postable], [4, 'K', 'I', 2, true]);
    assert.equal((await api.get(`/api/v1/akun/${induk.id}`)).body.data.is_postable, false);
    assert.equal((await api.delete(`/api/v1/akun/${anak.id}`)).status, 200);
    assert.equal((await api.get(`/api/v1/akun/${induk.id}`)).body.data.is_postable, true);
  });

  test('nomor akun wajib mengikuti tipe atau induk', async () => {
    const induk = await buat('/api/v1/akun', { no_akun: '5.9', nama: 'BEBAN UJI', tipe_akun: 5 });
    const coba = (body: object) => api.post('/api/v1/akun').send({ nama: 'X', tipe_akun: 5, ...body });
    const salahTipe = await coba({ no_akun: '2.1' });
    const salahInduk = await coba({ no_akun: '5.8.01', parent_id: induk.id });
    const tanpaInduk = await coba({ no_akun: '5.9.01', parent_id: 999999 });
    assert.deepEqual([salahTipe.status, salahInduk.status, tanpaInduk.status], [422, 422, 422]);
    assert.deepEqual([salahTipe, salahInduk, tanpaInduk].map((r) => r.body.error.details[0].field), ['no_akun', 'no_akun', 'parent_id']);
  });

  test('nomor, induk, dan tipe terkunci setelah dibuat', async () => {
    const induk = await buat('/api/v1/akun', { no_akun: '3.9', nama: 'EKUITAS UJI', tipe_akun: 3 });
    const anak = await buat('/api/v1/akun', { no_akun: '3.9.01', nama: 'EKUITAS UJI 1', tipe_akun: 3, parent_id: induk.id });
    const res = await api.patch(`/api/v1/akun/${anak.id}`).send({ no_akun: '3.9.99', tipe_akun: 5, parent_id: null, nama: 'UBAH' });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual([res.body.data.no_akun, res.body.data.tipe_akun, res.body.data.parent_id, res.body.data.nama],
      ['3.9.01', 3, induk.id, 'UBAH']);
  });

  test('akun yang punya saldo awal tidak bisa diberi sub-akun', async () => {
    const akun = await buat('/api/v1/akun', { no_akun: '2.9', nama: 'HUTANG UJI', tipe_akun: 2 });
    await pool.query("INSERT INTO akun_saldo_awal (akun_id, port_id, tahun, tanggal, kredit) VALUES (?, ?, 2026, '2026-01-01', 1)",
      [akun.id, adminPortId]);
    const res = await api.post('/api/v1/akun').send({ no_akun: '2.9.01', nama: 'X', tipe_akun: 2, parent_id: akun.id });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.details[0].field, 'parent_id');
  });
});

describe('M7 optimistic locking', () => {
  test('updated_at basi ditolak 409, yang terbaru diterima, tanpa updated_at tetap jalan', async () => {
    const sc = await buat('/api/v1/jenis-specific-cargo', { nama: 'VERSI' });
    assert.equal(sc.updated_at, null);
    const url = `/api/v1/jenis-specific-cargo/${sc.id}`;
    const pertama = await api.patch(url).send({ nama: 'VERSI A', updated_at: null });
    assert.equal(pertama.status, 200, JSON.stringify(pertama.body));
    const basi = await api.patch(url).send({ nama: 'VERSI B', updated_at: null });
    assert.equal(basi.status, 409);
    assert.equal(basi.body.error.code, 'UPDATE_CONFLICT');
    assert.equal((await api.patch(url).send({ nama: 'VERSI C', updated_at: pertama.body.data.updated_at })).status, 200);
    assert.equal((await api.patch(url).send({ nama: 'VERSI D' })).status, 200);
    assert.equal((await api.get(url)).body.data.nama, 'VERSI D');
  });
});

describe('M8 validasi master', () => {
  test('persen di luar 0–100 ditolak', async () => {
    for (const nilai of ['150', '-1']) {
      const res = await api.post('/api/v1/konsumen').send({ port_id: port.id, nama: 'PERSEN', disk_smu_per_kg_persen: nilai });
      assert.equal(res.status, 422, nilai);
      assert.deepEqual(res.body.error.details, [{ field: 'disk_smu_per_kg_persen', message: 'harus 0 sampai 100' }]);
    }
  });

  test('ketentuan Direct & Transit wajib keduanya; format SMU bawaan dari group', async () => {
    const kurang = await buatMaskapai({ ketentuan: [{ jenis: 'DIRECT' }] });
    assert.equal(kurang.status, 422);
    assert.equal(kurang.body.error.details[0].field, 'ketentuan');
    const lengkap = await buatMaskapai();
    assert.equal(lengkap.status, 201, JSON.stringify(lengkap.body));
    assert.equal(lengkap.body.data.format_smu, '990 ____ ____');
  });

  test('rentang surcharge heavy: boleh bersentuhan, tidak boleh tumpang tindih atau terbalik', async () => {
    const heavy = (rows: number[][]) => buatMaskapai({
      surcharge_heavy: rows.map(([min, max]) => ({ berat_min_kg: String(min), berat_max_kg: String(max), surcharge_persen: '10' })) });
    assert.equal((await heavy([[0, 45], [45, 100]])).status, 201);
    const tindih = await heavy([[0, 50], [45, 100]]);
    const terbalik = await heavy([[50, 50]]);
    assert.deepEqual([tindih.status, terbalik.status], [422, 422]);
    assert.deepEqual([tindih, terbalik].map((r) => r.body.error.details[0].field), ['surcharge_heavy', 'surcharge_heavy']);
  });

  test('range kg hanya untuk Tipe 2, juga saat tipe diubah belakangan', async () => {
    const range = [{ kode: 'R1', range_awal_kg: '0', range_akhir_kg: '45' }, { kode: 'R2', range_awal_kg: '45', range_akhir_kg: '100' }];
    const tipe1 = await buatMaskapai({ tipe_hitung_smu_per_kg: 1, range_kg: range });
    assert.equal(tipe1.status, 422);
    assert.equal(tipe1.body.error.details[0].field, 'range_kg');
    const tipe2 = await buatMaskapai({ tipe_hitung_smu_per_kg: 2, range_kg: range });
    assert.equal(tipe2.status, 201, JSON.stringify(tipe2.body));
    const ubah = await api.patch(`/api/v1/maskapai/${tipe2.body.data.id}`).send({ tipe_hitung_smu_per_kg: 1 });
    assert.equal(ubah.status, 422);
    assert.equal((await api.get(`/api/v1/maskapai/${tipe2.body.data.id}`)).body.data.tipe_hitung_smu_per_kg, 2);
  });

  test('diskon maskapai konsumen hanya maskapai port yang sama', async () => {
    const portLain = await buat('/api/v1/port', { inisial: 'MD02', kategori: 'CENTER', nama: 'PORT LAIN', head_office_id: adminPortId });
    const maskapaiLain = await buatMaskapai({ port_id: portLain.id });
    assert.equal(maskapaiLain.status, 201, JSON.stringify(maskapaiLain.body));
    const res = await api.post('/api/v1/konsumen').send({
      port_id: port.id, nama: 'DISKON', maskapai_diskon: [{ maskapai_id: maskapaiLain.body.data.id, diskon_persen: '5' }] });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.details[0].field, 'maskapai_diskon');
  });

  test('pembagi berat volume harus lebih dari 0', async () => {
    const res = await api.post('/api/v1/group-maskapai').send({ nama: 'NOL', divisor_berat_volume: 0 });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.details[0].field, 'divisor_berat_volume');
  });

  test('Port Agent wajib di bawah Port Center dan tidak membawahi port lain', async () => {
    const center = await buat('/api/v1/port', { inisial: 'MD03', kategori: 'CENTER', nama: 'CENTER', head_office_id: adminPortId });
    const agent = await buat('/api/v1/port', { inisial: 'MD04', kategori: 'AGENT', nama: 'AGENT', head_office_id: center.id });
    const diBawahAgent = await api.post('/api/v1/port').send({ inisial: 'MD05', kategori: 'AGENT', nama: 'X', head_office_id: agent.id });
    assert.equal(diBawahAgent.status, 422);
    assert.equal(diBawahAgent.body.error.details[0].field, 'head_office_id');
    const jadiAgent = await api.patch(`/api/v1/port/${center.id}`).send({ kategori: 'AGENT' });
    assert.equal(jadiAgent.status, 422);
    assert.equal(jadiAgent.body.error.details[0].field, 'kategori');
  });

  test('data awal: 13 port, SUB01 akar, 6 Center, DPS01 WITA', async () => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.inisial, p.kategori, h.inisial AS induk, p.zona_waktu FROM port p
         LEFT JOIN port h ON h.id = p.head_office_id WHERE p.kode REGEXP '^PR000(0[1-9]|1[0-4])$' ORDER BY p.kode`);
    assert.equal(rows.length, 13);
    assert.deepEqual(rows.filter((r) => r.induk === null).map((r) => r.inisial), ['SUB01']);
    assert.ok(rows.filter((r) => r.inisial !== 'SUB01').every((r) => r.induk === 'SUB01'));
    assert.deepEqual(rows.filter((r) => r.kategori === 'CENTER').map((r) => r.inisial),
      ['SUB01', 'SOC01', 'YIA01', 'SRG01', 'DHX01', 'DPS01']);
    assert.deepEqual(rows.filter((r) => r.zona_waktu !== 'Asia/Jakarta').map((r) => r.inisial), ['DPS01']);
  });
});

describe('hapus master yang masih dipakai', () => {
  test('group maskapai yang dipakai maskapai tidak bisa dihapus', async () => {
    const res = await api.delete(`/api/v1/group-maskapai/${groupId}`);
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'STILL_REFERENCED');
    assert.equal((await api.get(`/api/v1/group-maskapai/${groupId}`)).status, 200);
  });
});

describe('M10 area · M14 isian teks', () => {
  test('area: kode manual, kota rute', async () => {
    const area = await buat('/api/v1/area', { kode: 'KMD-JUANDA', nama: 'JUANDA', kota_id: kotaId });
    assert.deepEqual([area.kode, area.kota_id], ['KMD-JUANDA', kotaId]);
    const ubah = await api.patch(`/api/v1/area/${area.id}`).send({ nama: 'JUANDA T1' });
    assert.equal(ubah.body.data.nama, 'JUANDA T1');
  });

  test('dropdown tanpa daftar lengkap disimpan sebagai teks', async () => {
    const k = await buat('/api/v1/konsumen',
      { port_id: port.id, nama: 'TEKS', tipe_konsumen: 'Umum (SMU Hrg Jual)', perhitungan_pph_outgoing: 'Jasa Saja' });
    assert.deepEqual([k.tipe_konsumen, k.perhitungan_pph_outgoing], ['Umum (SMU Hrg Jual)', 'Jasa Saja']);
  });
});

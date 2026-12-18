import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import { type Api, startApp } from './helpers';

let api: Api;
let pool: Pool;
let portP: number;
let portQ: number;
let groupBiasa: number;
let groupVendor: number;
let kota1: number;
let kota2: number;
let sc: number;
let mP: number;
let mPVendor: number;
let mQ: number;
let mTipe2: { id: number; range: number };
let mTipe2Lain: { id: number; range: number };
let mTipe3: number;
let konsumenP: number;
let konsumenQ: number;
let vendorP: number;
let vendorQ: number;
let raP: number;
let raQ: number;

async function buat(url: string, body: object) {
  const res = await api.post(url).send(body);
  assert.equal(res.status, 201, `${url} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

const KETENTUAN = [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }];
const maskapai = (port: number, group: number, body: object = {}) =>
  buat('/api/v1/maskapai', { port_id: port, group_maskapai_id: group, nama: 'KONTRAK RATES', ketentuan: KETENTUAN, ...body });

async function maskapaiTipe2(kode: string) {
  const m = await maskapai(portP, groupBiasa, {
    tipe_hitung_smu_per_kg: 2, range_kg: [{ kode, range_awal_kg: '0', range_akhir_kg: '100' }] });
  return { id: m.id, range: m.range_kg[0].id };
}

function ditolak(res: { status: number; body: { error?: { details?: { field: string }[] } } }, field: string) {
  assert.equal(res.status, 422, JSON.stringify(res.body));
  assert.ok(res.body.error?.details?.some((d) => d.field === field), JSON.stringify(res.body));
}

async function hitung(sql: string, params: unknown[] = []) {
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return Number(rows[0].n);
}

before(async () => {
  let adminPortId: number;
  ({ pool, api, adminPortId } = await startApp());
  portP = (await buat('/api/v1/port', { inisial: 'RTP01', kategori: 'CENTER', nama: 'PORT RATES P', head_office_id: adminPortId })).id;
  portQ = (await buat('/api/v1/port', { inisial: 'RTQ01', kategori: 'CENTER', nama: 'PORT RATES Q', head_office_id: adminPortId })).id;
  groupBiasa = (await buat('/api/v1/group-maskapai', { nama: 'GROUP BIASA' })).id;
  groupVendor = (await buat('/api/v1/group-maskapai', { nama: 'GROUP VENDOR', beli_dari_vendor: true })).id;
  kota1 = (await buat('/api/v1/kota', { kode: 'RT1', nama: 'KOTA RATES 1' })).id;
  kota2 = (await buat('/api/v1/kota', { kode: 'RT2', nama: 'KOTA RATES 2' })).id;
  sc = (await buat('/api/v1/jenis-specific-cargo', { nama: 'LIVE ANIMAL' })).id;
  mP = (await maskapai(portP, groupBiasa)).id;
  mPVendor = (await maskapai(portP, groupVendor)).id;
  mQ = (await maskapai(portQ, groupBiasa)).id;
  mTipe2 = await maskapaiTipe2('A');
  mTipe2Lain = await maskapaiTipe2('B');
  mTipe3 = (await maskapai(portP, groupBiasa, { tipe_hitung_smu_per_kg: 3 })).id;
  konsumenP = (await buat('/api/v1/konsumen', { port_id: portP, nama: 'KONSUMEN P' })).id;
  konsumenQ = (await buat('/api/v1/konsumen', { port_id: portQ, nama: 'KONSUMEN Q' })).id;
  vendorP = (await buat('/api/v1/vendor', { port_id: portP, nama: 'VENDOR P' })).id;
  vendorQ = (await buat('/api/v1/vendor', { port_id: portQ, nama: 'VENDOR Q' })).id;
  raP = (await buat('/api/v1/vendor-ra', { port_id: portP, nama: 'RA P' })).id;
  raQ = (await buat('/api/v1/vendor-ra', { port_id: portQ, nama: 'RA Q' })).id;
});

after(async () => {
  await pool.end();
});

describe('R2 induk + rincian tersimpan sekali jalan', () => {
  test('RA Pokok & Loading: rincian specific ikut induk, diubah di tempat', async () => {
    for (const [url, induk] of [
      ['/api/v1/rate-ra-pokok', { vendor_ra_id: raP }],
      ['/api/v1/rate-loading', { group_maskapai_id: groupBiasa }],
    ] as const) {
      const rate = await buat(url, { port_id: portP, ...induk, general_per_kg: '700',
        specific: [{ jenis_specific_cargo_id: sc, harga_pokok_per_kg: '900' }] });
      assert.equal(rate.specific.length, 1, url);
      const ubah = await api.patch(`${url}/${rate.id}`).send({
        updated_at: rate.updated_at, specific: [{ jenis_specific_cargo_id: sc, harga_pokok_per_kg: '950' }] });
      assert.equal(ubah.status, 200, JSON.stringify(ubah.body));
      assert.equal(ubah.body.data.specific.length, 1);
      assert.equal(Number(ubah.body.data.specific[0].harga_pokok_per_kg), 950);
    }
  });

  test('Outgoing WH: anak & cucu tersimpan, galat di cucu membatalkan semuanya', async () => {
    const rate = await buat('/api/v1/rate-outgoing-wh', {
      port_id: portP,
      handling_jual: [{ maskapai_id: mP, biaya_umum: '100', kota: [{ kota_id: kota1, handling_per_kg: '50' }] }],
      jual_khusus: [{ konsumen_id: konsumenP, biaya_wh_per_kg: '388.5', admin: [{ group_maskapai_id: groupBiasa, biaya_admin: '5550' }] }],
    });
    assert.equal(rate.handling_jual[0].kota.length, 1);
    assert.equal(Number(rate.jual_khusus[0].admin[0].biaya_admin), 5550);

    const hj = rate.handling_jual[0];
    const ubah = await api.patch(`/api/v1/rate-outgoing-wh/${portP}`).send({
      handling_jual: [{ id: hj.id, kota: [{ kota_id: kota1, handling_per_kg: '60' }, { kota_id: kota2, handling_per_kg: '70' }] }] });
    assert.equal(ubah.status, 200, JSON.stringify(ubah.body));
    assert.equal(ubah.body.data.handling_jual[0].kota.length, 2);
    assert.equal(ubah.body.data.handling_jual[0].id, hj.id);

    const gagal = await api.patch(`/api/v1/rate-outgoing-wh/${portP}`).send({
      handling_jual: [{ id: hj.id, biaya_umum: '999', kota: [{ kota_id: 999999, handling_per_kg: '1' }] }] });
    assert.equal(gagal.status, 422, JSON.stringify(gagal.body));
    assert.equal(await hitung('SELECT COUNT(*) AS n FROM rate_outgoing_wh_handling_jual_kota WHERE handling_jual_id = ?', [hj.id]), 2);
    assert.equal(await hitung('SELECT COUNT(*) AS n FROM rate_outgoing_wh_handling_jual WHERE id = ? AND biaya_umum = 100', [hj.id]), 1);
  });

  test('endpoint mandiri tabel rincian tertutup', async () => {
    for (const url of ['/api/v1/rate-ra-pokok-specific', '/api/v1/rate-loading-specific',
      '/api/v1/rate-outgoing-wh-handling-jual-kota', '/api/v1/rate-outgoing-wh-jual-khusus-admin']) {
      assert.equal((await api.get(url)).status, 404, url);
    }
  });
});

describe('R3 aturan Rates', () => {
  test('uang & berat tidak boleh negatif, termasuk di baris rincian', async () => {
    ditolak(await api.post('/api/v1/rate-ra-jual').send({ port_id: portP, general_per_kg: '-1' }), 'general_per_kg');
    ditolak(await api.post('/api/v1/rate-ra-jual').send({ port_id: portP, heavy_batas_kg: '-10' }), 'heavy_batas_kg');
    ditolak(await api.post('/api/v1/rate-maskapai-pokok').send({
      port_id: portP, group_maskapai_id: groupBiasa, kota: [{ kota_id: kota1, harga_pokok: '-5' }] }), 'kota.0.harga_pokok');
    const nol = await api.post('/api/v1/rate-ra-jual').send({ port_id: portP, general_per_kg: '0' });
    assert.equal(nol.status, 201, JSON.stringify(nol.body));
  });

  test('master ber-port yang dirujuk harus dari port yang sama dengan tarif', async () => {
    ditolak(await api.post('/api/v1/rate-ra-pokok').send({ port_id: portP, vendor_ra_id: raQ }), 'vendor_ra_id');
    ditolak(await api.post('/api/v1/rate-maskapai-jual').send({ port_id: portP, kota_asal_id: kota1, maskapai_id: mQ }), 'maskapai_id');
    ditolak(await api.post('/api/v1/rate-maskapai-vendor').send({
      port_id: portP, kota_asal_id: kota1, vendor_id: vendorQ, maskapai_id: mPVendor }), 'vendor_id');
    ditolak(await api.post('/api/v1/rate-outgoing-wh').send({
      port_id: portQ, handling_jual: [{ maskapai_id: mP }] }), 'handling_jual');
    ditolak(await api.post('/api/v1/rate-outgoing-wh').send({
      port_id: portQ, jual_khusus: [{ konsumen_id: konsumenP }] }), 'jual_khusus');
    const sama = await api.post('/api/v1/rate-outgoing-wh').send({ port_id: portQ, jual_khusus: [{ konsumen_id: konsumenQ }] });
    assert.equal(sama.status, 201, JSON.stringify(sama.body));
  });

  test('Maskapai Vendor hanya untuk maskapai ber-group Beli dari Vendor', async () => {
    ditolak(await api.post('/api/v1/rate-maskapai-vendor').send({
      port_id: portP, kota_asal_id: kota1, vendor_id: vendorP, maskapai_id: mP }), 'maskapai_id');
    const ok = await api.post('/api/v1/rate-maskapai-vendor').send({
      port_id: portP, kota_asal_id: kota1, vendor_id: vendorP, maskapai_id: mPVendor, kota: [{ kota_id: kota2, harga_pokok: '6000' }] });
    assert.equal(ok.status, 201, JSON.stringify(ok.body));
  });

  test('rentang premi: awal < akhir, tidak tumpang tindih, boleh bersentuhan', async () => {
    const pokok = (premi: object[]) => api.post('/api/v1/rate-maskapai-pokok')
      .send({ port_id: portP, group_maskapai_id: groupVendor, premi });
    ditolak(await pokok([{ range_min: '0', range_max: '1000', biaya: '5' }, { range_min: '500', range_max: '2000', biaya: '7' }]), 'premi');
    ditolak(await pokok([{ range_min: '1000', range_max: '1000', biaya: '5' }]), 'premi');
    const ok = await pokok([{ range_min: '1000', range_max: '2000', biaya: '7' }, { range_min: '0', range_max: '1000', biaya: '5' }]);
    assert.equal(ok.status, 201, JSON.stringify(ok.body));
    const ubah = await api.patch(`/api/v1/rate-maskapai-pokok/${ok.body.data.id}`).send({
      premi: [{ range_min: '0', range_max: '3000', biaya: '5' }, { range_min: '2000', range_max: '4000', biaya: '9' }] });
    ditolak(ubah, 'premi');
  });

  test('SMU per kg: Pokok hanya Tipe 1; Jual memakai range milik maskapai Tipe 2, kelas hanya Tipe 3', async () => {
    const pokok = (kota: object) => api.post('/api/v1/rate-maskapai-pokok')
      .send({ port_id: portP, group_maskapai_id: groupBiasa, kota: [{ kota_id: kota1, harga_pokok: '7000', ...kota }] });
    ditolak(await pokok({ range_kg_id: mTipe2.range }), 'kota');
    ditolak(await pokok({ kelas: 'A' }), 'kota');

    const jual = (maskapaiId: number, kota: object) => api.post('/api/v1/rate-maskapai-jual')
      .send({ port_id: portP, kota_asal_id: kota2, maskapai_id: maskapaiId, kota: [{ kota_id: kota1, harga_jual_allin: '7000', ...kota }] });
    ditolak(await jual(mP, { range_kg_id: mTipe2.range }), 'kota');
    ditolak(await jual(mTipe2.id, { range_kg_id: mTipe2Lain.range }), 'kota');
    ditolak(await jual(mP, { kelas: 'A' }), 'kota');
    assert.equal((await jual(mTipe2.id, { range_kg_id: mTipe2.range })).status, 201);
    assert.equal((await jual(mTipe3, { kelas: 'A' })).status, 201);
    assert.equal((await jual(mP, {})).status, 201);
  });
});

describe('hapus lalu tambah ulang baris anak dalam satu simpan', () => {
  test('baris yang dikirim ulang tanpa id menggantikan baris lama, tidak bentrok kunci unik', async () => {
    const wh = await api.get(`/api/v1/rate-outgoing-wh/${portP}`).query({ include: 'children' });
    assert.equal(wh.status, 200, JSON.stringify(wh.body));
    assert.ok(wh.body.data.jual_khusus.some((j: { konsumen_id: number }) => j.konsumen_id === konsumenP));
    const ulang = await api.patch(`/api/v1/rate-outgoing-wh/${portP}`).send({
      jual_khusus: [{ konsumen_id: konsumenP, biaya_wh_per_kg: '500', admin: [{ group_maskapai_id: groupVendor, biaya_admin: '1' }] }],
    });
    assert.equal(ulang.status, 200, JSON.stringify(ulang.body));
    assert.equal(ulang.body.data.jual_khusus.length, 1);
    assert.equal(Number(ulang.body.data.jual_khusus[0].biaya_wh_per_kg), 500);
    assert.equal(ulang.body.data.jual_khusus[0].admin.length, 1);

    const pokok = await buat('/api/v1/rate-maskapai-pokok', {
      port_id: portP, group_maskapai_id: groupBiasa, kota: [{ kota_id: kota1, harga_pokok: '7000' }] });
    const ubah = await api.patch(`/api/v1/rate-maskapai-pokok/${pokok.id}`).send({
      kota: [{ kota_id: kota1, harga_pokok: '7500' }] });
    assert.equal(ubah.status, 200, JSON.stringify(ubah.body));
    assert.deepEqual(ubah.body.data.kota.map((k: { harga_pokok: string }) => Number(k.harga_pokok)), [7500]);
  });
});

describe('R6 & R8', () => {
  test('Promo baca-saja sampai dibangun', async () => {
    assert.equal((await api.get('/api/v1/promo-maskapai')).status, 200);
    const res = await api.post('/api/v1/promo-maskapai').send({
      no_promo: 'SUB/26/PRO/00001', port_id: portP, kota_asal_id: kota1, maskapai_id: mP,
      tgl_pembuatan: '2026-12-12', periode_awal: '2026-12-12', periode_akhir: '2026-12-31', jenis_cargo: 'GENERAL' });
    assert.equal(res.status, 405, JSON.stringify(res.body));
  });

  test('menu Rates tanpa aksi Cetak', async () => {
    assert.equal(await hitung(`SELECT COUNT(*) AS n FROM menu_aksi ma JOIN menu m ON m.id = ma.menu_id
      WHERE m.kode LIKE 'RT.%' AND ma.aksi_kode = 'PRINT'`), 0);
  });
});

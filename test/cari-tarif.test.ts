import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise';
import { cariTarifIncoming, cariTarifOutgoing } from '../src/services/cariTarif';
import { GalatTarif, hitungOutgoing, KOMPONEN } from '../src/services/mesinTarif';
import { type Api, startApp } from './helpers';

let api: Api;
let pool: Pool;
let conn: PoolConnection;
let portAdmin: number;
let port: number;
let group: number;
let asal: number;
let tujuanB: number;
let tujuanC: number;
let jenis: number;
let m1: number;
let m2: number;
let range: number[];
let k1: number;
let vendor: number;

async function buat(url: string, body: object) {
  const res = await api.post(`/api/v1/${url}`).send(body);
  assert.equal(res.status, 201, `${url} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

const KETENTUAN = [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }];
const galat = (kode: string) => (e: unknown) => e instanceof GalatTarif && e.kode === kode;
const konteks = (o: Partial<Parameters<typeof cariTarifOutgoing>[1]> = {}) => ({
  tanggal: '2026-11-20',
  portId: port,
  kotaAsalId: asal,
  kotaTujuanId: tujuanB,
  maskapaiId: m1,
  konsumenId: k1,
  jenisSpecificCargoId: jenis,
  vendorId: null,
  ...o,
});

before(async () => {
  ({ pool, api, adminPortId: portAdmin } = await startApp());
  conn = await pool.getConnection();
  port = (await buat('port', { inisial: 'CTP01', kategori: 'CENTER', nama: 'PORT CARI TARIF', head_office_id: portAdmin })).id;
  group = (await buat('group-maskapai', { nama: 'GROUP CARI', beli_dari_vendor: true })).id;
  asal = (await buat('kota', { kode: 'CTA', nama: 'KOTA ASAL' })).id;
  tujuanB = (await buat('kota', { kode: 'CTB', nama: 'KOTA TUJUAN B' })).id;
  tujuanC = (await buat('kota', { kode: 'CTC', nama: 'KOTA TUJUAN C' })).id;
  jenis = (await buat('jenis-specific-cargo', { nama: 'LIVE ANIMAL CARI' })).id;
  m1 = (await buat('maskapai', {
    port_id: port, group_maskapai_id: group, nama: 'KONTRAK TIPE 1', ketentuan: KETENTUAN,
    berat_minim_kg: '10', pembulatan_berat_volume: 'ROUND_UP', fs_berat_minim_kg: '10',
    surcharge_specific: [{ jenis_specific_cargo_id: jenis, surcharge_persen: '50' }],
    berat_minim_khusus: [{ kota_id: tujuanB, berat_minim_kg: '15' }],
  })).id;
  const tipe2 = await buat('maskapai', {
    port_id: port, group_maskapai_id: group, nama: 'KONTRAK TIPE 2', ketentuan: KETENTUAN, tipe_hitung_smu_per_kg: 2,
    range_kg: [
      { kode: '-45', range_awal_kg: '0', range_akhir_kg: '45' },
      { kode: '+45', range_awal_kg: '45', range_akhir_kg: '100' },
    ],
  });
  m2 = tipe2.id;
  range = ['-45', '+45'].map((kode) => tipe2.range_kg.find((r: { kode: string }) => r.kode === kode).id);
  k1 = (await buat('konsumen', {
    port_id: port, nama: 'KONSUMEN KHUSUS', kena_harga_minim_outgoing: false, ppn_kategori: 'UMUM',
    disk_admin_wh_incoming: '500', disk_wh_per_kg_incoming: '100',
  })).id;
  vendor = (await buat('vendor', { port_id: port, nama: 'VENDOR CARI' })).id;

  await buat('rate-maskapai-jual', {
    port_id: port, kota_asal_id: asal, maskapai_id: m1, harga_pokok_dok: '20000', harga_jual_dok: '25000',
    fs_pokok_tarif_minim: '10000', fs_pokok_tarif_diatas: '1000', fs_jual_tarif_minim: '15000', fs_jual_tarif_diatas: '1200',
    kota: [
      { kota_id: tujuanB, harga_pokok: '6000', harga_jual_allin: '7000', harga_minimum: '50000' },
      { kota_id: tujuanC, harga_pokok: '0', harga_jual_allin: '8000' },
    ],
    surcharge: [{
      jenis_specific_cargo_id: jenis, kota_id: tujuanC, harga_pokok_minim: '40000', harga_pokok_normal: '1500',
      harga_jual_minim: '50000', harga_jual_normal: '2000',
    }],
  });
  await buat('rate-maskapai-jual', {
    port_id: port, kota_asal_id: asal, maskapai_id: m2,
    kota: [
      { kota_id: tujuanB, range_kg_id: range[1], harga_pokok: '7500', harga_jual_allin: '8000' },
      { kota_id: tujuanB, range_kg_id: range[0], harga_pokok: '8500', harga_jual_allin: '9000' },
    ],
  });
  await buat('rate-maskapai-pokok', {
    port_id: port, group_maskapai_id: group, harga_pokok_dok: '18000',
    kota: [{ kota_id: tujuanC, harga_pokok: '5500' }],
    charge: [
      { jenis: 'CHC', perhitungan_berat: 'BERAT_VOLUME', biaya_outgoing: '180', kota: [{ kota_id: tujuanB }] },
      { jenis: 'THC', perhitungan_berat: 'BERAT_ACTUAL', biaya_outgoing: '50', kota: [{ kota_id: tujuanC }] },
      { jenis: 'MY', perhitungan_berat: 'BERAT_VOLUME', biaya_outgoing: '500' },
    ],
  });
  await buat('rate-maskapai-vendor', {
    port_id: port, kota_asal_id: asal, vendor_id: vendor, maskapai_id: m1, harga_pokok_dok: '15000',
    kota: [{ kota_id: tujuanB, harga_pokok: '5000' }],
  });
  await buat('rate-ra-jual', {
    port_id: port, general_per_kg: '700', heavy_batas_kg: '10', heavy_per_kg: '900',
    specific: [{ jenis_specific_cargo_id: jenis, harga_jual_per_kg: '788.10' }],
  });
  await buat('rate-outgoing-wh', {
    port_id: port, pokok_biaya_admin: '5000', pokok_per_kg: '388.50', jual_umum_per_kg: '1000',
    surcharge: [{ jenis_specific_cargo_id: jenis, surcharge_persen: '25' }],
    handling_pokok: [{ group_maskapai_id: group, handling_per_kg: '200' }],
    handling_jual: [{ maskapai_id: m1, biaya_umum: '300', kota: [{ kota_id: tujuanB, handling_per_kg: '350' }] }],
    jual_khusus: [{ konsumen_id: k1, biaya_wh_per_kg: '2484.50', admin: [{ group_maskapai_id: group, biaya_admin: '15000' }] }],
  });
  await buat('rate-incoming-wh', {
    port_id: port, jual_biaya_admin: '8500', jual_per_kg: '2500', pokok_biaya_print_smu: '999.90',
    pokok_biaya_admin: '5000', pokok_per_kg: '800', pokok_pjkp2u_per_kg: '100',
    surcharge: [{ jenis_specific_cargo_id: jenis, surcharge_persen: '10' }],
    handling: [{ group_maskapai_id: group, handling_per_kg: '100' }],
  });
});

after(async () => {
  conn.release();
  await pool.end();
});

describe('data awal biaya_komponen', () => {
  test('kode & grup komponen mesin tarif sama persis dengan data awal', async () => {
    const [rows] = await conn.query<RowDataPacket[]>("SELECT kode, grup FROM biaya_komponen WHERE arah = 'OUTGOING'");
    assert.deepEqual(Object.fromEntries(rows.map((r) => [r.kode, r.grup])), { ...KOMPONEN });
  });
});

describe('cari tarif Outgoing', () => {
  test('kontrak Tipe 1 ke kota B: semua sumber tarif terbaca dari Rates & master', async () => {
    assert.deepEqual(await cariTarifOutgoing(conn, konteks()), {
      tipeHitung: 1,
      divisorVolume: 6000,
      pembulatan: 'ROUND_UP',
      beratMinimKg: '15.000',
      kenaHargaMinim: false,
      smu: [{ jual: '7000.0000', pokok: '6000.0000', minimum: '50000.0000' }],
      dok: { jual: '25000.0000', pokok: '20000.0000' },
      surchargePersen: '50.0000',
      surchargeBiayaLainPerKg: '0.0000',
      diskonMaskapai: null,
      surchargeKota: null,
      ohc: { perhitungan: 'BERAT_VOLUME', tarif: '180.0000' },
      thc: null,
      my: { perhitungan: 'BERAT_VOLUME', tarif: '500.0000' },
      fs: {
        beratMinimKg: '10.000', jualMinim: '15000.0000', jualDiatas: '1200.0000',
        pokokMinim: '10000.0000', pokokDiatas: '1000.0000',
      },
      ra: { general: '700.0000', heavyBatasKg: '10.000', heavy: '900.0000', specific: '788.1000' },
      handling: { jual: '350.0000', pokok: '200.0000' },
      jasa: { jualPerKg: '2484.5000', jualAdmin: '15000.0000', pokokPerKg: '388.5000', pokokAdmin: '5000.0000' },
      pjkp2uPokokPerKg: '0.0000',
      jasterPokokPerKg: '388.5000',
      surchargeWh: { persen: '25.0000', jualUmumPerKg: '1000.0000' },
      ppnKategori: 'UMUM',
    });
  });

  test('lembar dari DB langsung bisa dihitung mesin', async () => {
    const h = hitungOutgoing(await cariTarifOutgoing(conn, konteks()), {
      tanggal: '2026-11-20', transit: false, barang: [{ koli: 1, beratKg: '20', panjangCm: '0', lebarCm: '0', tinggiCm: '0' }],
      tambahan: [], manual: [], diskon: '0', potongPph: false,
    });
    assert.equal(h.berat_dikenakan_kg, '20.000');
    assert.equal(h.sub_total, '365052.0000');
    assert.equal(h.ppn, '40155.7200');
    assert.equal(h.grand_total, '405207.7200');
  });

  test('pokok SMU & Dok: vendor bila beli dari vendor, kontrak bila tidak, group Pokok bila kontrak 0', async () => {
    const lewatVendor = await cariTarifOutgoing(conn, konteks({ vendorId: vendor }));
    assert.equal(lewatVendor.smu[0].pokok, '5000.0000');
    assert.equal(lewatVendor.dok.pokok, '15000.0000');

    const keC = await cariTarifOutgoing(conn, konteks({ kotaTujuanId: tujuanC }));
    assert.deepEqual(keC.smu, [{ jual: '8000.0000', pokok: '5500.0000', minimum: '0.0000' }]);
    assert.equal(keC.dok.pokok, '20000.0000');
    assert.equal(keC.beratMinimKg, '10.000');
  });

  test('kota tujuan menentukan CHC/THC yang dikenakan, surcharge per kota, dan handling per kota', async () => {
    const keC = await cariTarifOutgoing(conn, konteks({ kotaTujuanId: tujuanC }));
    assert.equal(keC.ohc, null);
    assert.deepEqual(keC.thc, { perhitungan: 'BERAT_ACTUAL', tarif: '50.0000' });
    assert.deepEqual(keC.surchargeKota, {
      jualMinim: '50000.0000', jualNormal: '2000.0000', pokokMinim: '40000.0000', pokokNormal: '1500.0000',
    });
    assert.deepEqual(keC.handling, { jual: '300.0000', pokok: '200.0000' });
  });

  test('UMUM & General: tanpa jasa khusus, tanpa surcharge, kena harga minim, PPN 1 / 1.1%', async () => {
    const t = await cariTarifOutgoing(conn, konteks({ konsumenId: null, jenisSpecificCargoId: null }));
    assert.equal(t.jasa, null);
    assert.equal(t.surchargePersen, '0');
    assert.equal(t.ra.specific, null);
    assert.equal(t.surchargeWh.persen, '0');
    assert.equal(t.kenaHargaMinim, true);
    assert.equal(t.ppnKategori, 'BESARAN_TERTENTU');
  });

  test('Tipe 2: baris range kota tujuan diurutkan, beserta batas kg', async () => {
    const t = await cariTarifOutgoing(conn, konteks({ maskapaiId: m2, konsumenId: null }));
    assert.equal(t.tipeHitung, 2);
    assert.deepEqual(t.smu, [
      { awalKg: '0.000', akhirKg: '45.000', jual: '9000.0000', pokok: '8500.0000', minimum: '0.0000' },
      { awalKg: '45.000', akhirKg: '100.000', jual: '8000.0000', pokok: '7500.0000', minimum: '0.0000' },
    ]);
    assert.equal(t.handling, null);
  });

  test('tarif SMU belum diisi untuk kota asal ini → mesin menolak, bukan menghitung 0', async () => {
    const t = await cariTarifOutgoing(conn, konteks({ kotaAsalId: tujuanB }));
    assert.deepEqual(t.smu, []);
    assert.throws(() => hitungOutgoing(t, {
      tanggal: '2026-11-20', transit: false, barang: [], tambahan: [], manual: [], diskon: '0', potongPph: false,
    }), galat('TARIF_TIDAK_ADA'));
  });

  test('maskapai tidak ada → galat', async () => {
    await assert.rejects(cariTarifOutgoing(conn, konteks({ maskapaiId: 999999 })), galat('TARIF_TIDAK_ADA'));
  });
});

describe('cari tarif Incoming', () => {
  test('tarif port, surcharge jenis, handling per group, diskon & PPN konsumen', async () => {
    assert.deepEqual(await cariTarifIncoming(conn, { portId: port, konsumenId: k1, jenisSpecificCargoId: jenis }), {
      jualAdmin: '8500.0000',
      jualPerKg: '2500.0000',
      jualTarifBeratMinim: '0.0000',
      pokokPrintSmu: '999.9000',
      surchargeWhPersen: '10.0000',
      handlingPerKg: { [group]: '100.0000' },
      handlingMaskapaiPerKg: {},
      diskonAdmin: '500.0000',
      diskonPerKg: '100.0000',
      ppnKategori: 'UMUM',
      pokokAdmin: '5000.0000',
      pokokPerKg: '800.0000',
      pokokPjkp2uPerKg: '100.0000',
    });
  });

  test('UMUM & General: tanpa diskon & surcharge, PPN 1 / 1.1%', async () => {
    const t = await cariTarifIncoming(conn, { portId: port, konsumenId: null, jenisSpecificCargoId: null });
    assert.equal(t.surchargeWhPersen, '0');
    assert.equal(t.diskonAdmin, '0');
    assert.equal(t.diskonPerKg, '0');
    assert.equal(t.ppnKategori, 'BESARAN_TERTENTU');
  });

  test('port tanpa tarif Incoming Warehouse → galat, bukan 0', async () => {
    await assert.rejects(
      cariTarifIncoming(conn, { portId: portAdmin, konsumenId: null, jenisSpecificCargoId: null }),
      galat('TARIF_TIDAK_ADA'),
    );
  });
});

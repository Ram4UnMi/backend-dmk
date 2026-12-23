import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import ExcelJS from 'exceljs';
import { mapsUrlValid, periksa } from '../src/services/aturanMaster';
import { ambilBarisRateJual, buatWorkbookRateJual, JUDUL_KOLOM_EKSPOR } from '../src/services/eksporRate';
import {
  hitungIncoming,
  hitungOutgoing,
  type IsianOutgoing,
  type LembarIncoming,
  type LembarOutgoing,
} from '../src/services/mesinTarif';

const NOL = '0';
const galatDetail = (pola: RegExp) => (e: unknown) =>
  pola.test(JSON.stringify((e as { details?: unknown }).details ?? ''));

function lembar(o: Partial<LembarOutgoing> = {}): LembarOutgoing {
  return {
    tipeHitung: 1,
    divisorVolume: 6000,
    pembulatan: 'ROUND_UP',
    beratMinimKg: NOL,
    kenaHargaMinim: false,
    smu: [{ jual: '7000', pokok: '6000', minimum: NOL }],
    dok: { jual: NOL, pokok: NOL },
    surchargePersen: NOL,
    surchargeKota: null,
    ohc: null,
    thc: null,
    my: null,
    fs: { beratMinimKg: NOL, jualMinim: NOL, jualDiatas: NOL, pokokMinim: NOL, pokokDiatas: NOL },
    ra: { general: NOL, heavyBatasKg: NOL, heavy: NOL, specific: null },
    handling: null,
    jasa: null,
    surchargeWh: { persen: NOL, jualUmumPerKg: NOL },
    ppnKategori: 'TIDAK_ADA',
    ...o,
  };
}

const isian = (o: Partial<IsianOutgoing> = {}): IsianOutgoing => ({
  tanggal: '2026-12-24',
  transit: false,
  barang: [{ koli: 1, beratKg: '10', panjangCm: NOL, lebarCm: NOL, tinggiCm: NOL }],
  tambahan: [],
  manual: [],
  diskon: NOL,
  potongPph: false,
  ...o,
});

describe('item 1: diskon berperiode terjadwal', () => {
  test('diskon periode terpilih = persen dari nilai jual SMU, ditambah diskon manual', () => {
    const h = hitungOutgoing(
      lembar({
        diskonMaskapai: {
          persen: '10',
          berlakuDari: '2026-12-24',
          berlakuSampai: '2026-12-31',
          keteranganMou: 'MOU-001',
        },
      }),
      isian({ diskon: '5000' }),
    );
    // SMU jual 10 kg x 7.000 = 70.000; diskon terjadwal 10% = 7.000; manual 5.000.
    assert.equal(h.sub_total, '70000.0000');
    assert.deepEqual(h.diskon_terjadwal, {
      persen: '10.0000',
      nilai: '7000.0000',
      berlaku_dari: '2026-12-24',
      berlaku_sampai: '2026-12-31',
      keterangan_mou: 'MOU-001',
    });
    assert.equal(h.diskon, '12000.0000');
    assert.equal(h.grand_total, '58000.0000');
  });

  test('tanpa diskon terpilih (di luar periode / terjadwal masa depan) perilaku lama utuh', () => {
    const h = hitungOutgoing(lembar({ diskonMaskapai: null }), isian());
    assert.equal(h.diskon_terjadwal, null);
    assert.equal(h.diskon, '0.0000');
    assert.equal(h.grand_total, '70000.0000');
  });

  test('data lama tanggal kosong berlaku selalu', () => {
    const h = hitungOutgoing(
      lembar({ diskonMaskapai: { persen: '5', berlakuDari: null, berlakuSampai: null, keteranganMou: null } }),
      isian(),
    );
    assert.equal(h.diskon_terjadwal?.nilai, '3500.0000');
    assert.equal(h.grand_total, '66500.0000');
  });

  test('periode tumpang tindih sesama maskapai ditolak, periode berurutan lolos', async () => {
    const connPalsu = (baris: object[]) => {
      let panggilan = 0;
      return {
        query: async () => (panggilan++ === 0 ? [[]] : [baris]),
      } as never;
    };
    const tumpang = [
      { maskapai_id: 7, diskon_persen: '10', berlaku_dari: '2026-12-24', berlaku_sampai: '2026-12-31' },
      { maskapai_id: 7, diskon_persen: '15', berlaku_dari: '2026-12-30', berlaku_sampai: '2027-01-05' },
    ];
    await assert.rejects(periksa(connPalsu(tumpang), 'konsumen', 1), galatDetail(/tumpang tindih/));

    const berurutan = [
      { maskapai_id: 7, diskon_persen: '10', berlaku_dari: '2026-12-24', berlaku_sampai: '2026-12-31' },
      { maskapai_id: 7, diskon_persen: '15', berlaku_dari: '2027-01-01', berlaku_sampai: null },
      { maskapai_id: 8, diskon_persen: '5', berlaku_dari: null, berlaku_sampai: null },
    ];
    await periksa(connPalsu(berurutan), 'konsumen', 1);

    const terbalik = [
      { maskapai_id: 7, diskon_persen: '10', berlaku_dari: '2027-01-10', berlaku_sampai: '2027-01-01' },
    ];
    await assert.rejects(periksa(connPalsu(terbalik), 'konsumen', 1), galatDetail(/berlaku_dari/));
  });
});

describe('item 2: maps_url port', () => {
  test('tautan Google Maps sah, domain lain dan http ditolak, kosong boleh', () => {
    assert.equal(mapsUrlValid('https://maps.app.goo.gl/abc123'), true);
    assert.equal(mapsUrlValid('https://www.google.com/maps/place/Klaten'), true);
    assert.equal(mapsUrlValid('https://maps.google.com/?q=-7.7,110.6'), true);
    assert.equal(mapsUrlValid('https://goo.gl/maps/abc123'), true);
    assert.equal(mapsUrlValid('https://example.com/maps'), false);
    assert.equal(mapsUrlValid('http://www.google.com/maps'), false);
    assert.equal(mapsUrlValid('https://www.google.com/search?q=klaten'), false);
    assert.equal(mapsUrlValid('bukan url'), false);
    assert.equal(mapsUrlValid(null), true);
    assert.equal(mapsUrlValid(''), true);
  });

  test('koordinat dan radius di luar rentang ditolak saat simpan port', async () => {
    const connPalsu = (p: object) => ({ query: async () => [[p]] }) as never;
    const dasar = { kategori: 'CENTER', kategori_induk: null, lat: '-7.7056', lng: '110.6067', radius_m: 100, maps_url: null };
    await periksa(connPalsu(dasar), 'port', 1);
    await assert.rejects(periksa(connPalsu({ ...dasar, lat: '91' }), 'port', 1), galatDetail(/lat/));
    await assert.rejects(periksa(connPalsu({ ...dasar, lng: '-181' }), 'port', 1), galatDetail(/lng/));
    await assert.rejects(periksa(connPalsu({ ...dasar, radius_m: -1 }), 'port', 1), galatDetail(/radius_m/));
    await assert.rejects(
      periksa(connPalsu({ ...dasar, maps_url: 'https://example.com/x' }), 'port', 1),
      galatDetail(/maps_url/),
    );
  });
});

describe('item 3: handling per maskapai menang atas per group (incoming)', () => {
  const lembarIn = (o: Partial<LembarIncoming> = {}): LembarIncoming => ({
    jualAdmin: NOL,
    jualPerKg: NOL,
    jualTarifBeratMinim: NOL,
    pokokPrintSmu: NOL,
    surchargeWhPersen: NOL,
    handlingPerKg: { 3: '100' },
    handlingMaskapaiPerKg: { 7: '250' },
    diskonAdmin: NOL,
    diskonPerKg: NOL,
    ppnKategori: 'TIDAK_ADA',
    pokokAdmin: NOL,
    pokokPerKg: NOL,
    pokokPjkp2uPerKg: NOL,
    ...o,
  });
  const smu = (maskapaiId?: number) => ({
    groupMaskapaiId: 3,
    maskapaiId,
    koli: 1,
    kg: '10',
    printSmu: false,
    door: { qty: NOL, tarif: NOL },
    tampung: { qty: NOL, tarif: NOL },
    lain: { qty: NOL, tarif: NOL },
  });

  test('tarif maskapai dipakai bila ada, group bila tidak, baris 0 tetap menang', () => {
    const isi = { tanggal: '2026-12-24', potongPph: false };
    assert.equal(hitungIncoming(lembarIn(), { ...isi, smu: [smu(7)] }).handling_charge, '2500.0000');
    assert.equal(hitungIncoming(lembarIn(), { ...isi, smu: [smu(8)] }).handling_charge, '1000.0000');
    assert.equal(
      hitungIncoming(lembarIn({ handlingMaskapaiPerKg: { 7: '0' } }), { ...isi, smu: [smu(7)] }).handling_charge,
      '0.0000',
    );
  });
});

describe('item 4: biaya lain surcharge specific', () => {
  test('biaya_lain per kg masuk pokok dan jual, di atas surcharge persen', () => {
    const h = hitungOutgoing(lembar({ surchargePersen: '50', surchargeBiayaLainPerKg: '1000' }), isian());
    const surcharge = h.biaya.find((b) => b.komponen === 'SURCHARGE');
    // Pokok SMU 60.000 -> 50% = 30.000 + 10 kg x 1.000 = 40.000.
    // Jual SMU 70.000 -> 50% = 35.000 + 10.000 = 45.000.
    assert.equal(surcharge?.nilai_pokok, '40000.0000');
    assert.equal(surcharge?.nilai_jual, '45000.0000');
  });

  test('biaya_lain 0 (data lama) tidak mengubah hasil', () => {
    const lama = hitungOutgoing(lembar({ surchargePersen: '50' }), isian());
    const baru = hitungOutgoing(lembar({ surchargePersen: '50', surchargeBiayaLainPerKg: '0' }), isian());
    assert.deepEqual(baru, lama);
  });
});

describe('item 5: ekspor Excel rate tujuan', () => {
  const baris = [
    {
      port_inisial: 'SUB01',
      port_nama: 'Surabaya 1',
      kota_asal_kode: 'SUB',
      kota_asal_nama: 'Surabaya',
      maskapai_kode: 'MP-001',
      maskapai_nama: 'Lion',
      kota_tujuan_kode: 'ARD',
      kota_tujuan_nama: 'Alor',
      range_awal_kg: null,
      range_akhir_kg: null,
      kelas: null,
      harga_pokok: '6000.0000',
      harga_jual_allin: '7000.0000',
      harga_minimum: '50000.0000',
      harga_pokok_dok: '20000.0000',
      harga_jual_dok: '25000.0000',
    },
  ];

  test('workbook berisi sheet rate dengan judul kolom baku dan nilai angka', async () => {
    const buffer = await buatWorkbookRateJual(baris);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as never);
    const ws = wb.getWorksheet('Rate Maskapai Jual');
    assert.ok(ws);
    const judul = (ws.getRow(1).values as unknown[]).slice(1);
    assert.deepEqual(judul, JUDUL_KOLOM_EKSPOR);
    assert.equal(ws.getRow(2).getCell(1).value, 'SUB01');
    assert.equal(ws.getRow(2).getCell(7).value, 'ARD');
    assert.equal(ws.getRow(2).getCell(13).value, 7000);
    assert.ok(wb.getWorksheet('Keterangan'));
  });

  test('scope port: filter port di luar akses ditolak, query dibatasi akses', async () => {
    let paramsTertangkap: unknown[] = [];
    const dbPalsu = {
      query: async (_sql: string, params: unknown[]) => {
        paramsTertangkap = params;
        return [baris];
      },
    } as never;
    await assert.rejects(ambilBarisRateJual(dbPalsu, [1, 2], { portId: 99 }), /cakupan port/);
    const hasil = await ambilBarisRateJual(dbPalsu, [1, 2], {});
    assert.equal(hasil.length, 1);
    assert.deepEqual(paramsTertangkap[0], [1, 2]);
    await ambilBarisRateJual(dbPalsu, [1, 2], { portId: 2, maskapaiId: 7 });
    assert.deepEqual(paramsTertangkap, [[2], 7]);
  });
});

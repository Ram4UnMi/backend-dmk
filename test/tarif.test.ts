import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  GalatTarif,
  hitungIncoming,
  hitungOutgoing,
  persenPpn,
  type HasilOutgoing,
  type IsianIncoming,
  type IsianOutgoing,
  type LembarIncoming,
  type LembarOutgoing,
} from '../src/services/mesinTarif';
import { desimal, kali, persen, teks } from '../src/services/uang';

const NOL = '0';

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
    ppnKategori: 'BESARAN_TERTENTU',
    ...o,
  };
}

const koli = (n: number, beratKg: string, p = NOL, l = NOL, t = NOL) => ({
  koli: n,
  beratKg,
  panjangCm: p,
  lebarCm: l,
  tinggiCm: t,
});

function isian(o: Partial<IsianOutgoing> = {}): IsianOutgoing {
  return {
    tanggal: '2026-11-20',
    transit: false,
    barang: [koli(1, '10')],
    tambahan: [],
    manual: [],
    diskon: NOL,
    potongPph: false,
    ...o,
  };
}

const baris = (h: HasilOutgoing, kode: string) => h.biaya.find((b) => b.komponen === kode);
const jual = (h: HasilOutgoing, kode: string) => baris(h, kode)?.nilai_jual;
const pokok = (h: HasilOutgoing, kode: string) => baris(h, kode)?.nilai_pokok;
const galat = (kode: string) => (e: unknown) => e instanceof GalatTarif && e.kode === kode;

describe('uang', () => {
  test('desimal diolah tanpa float, angka besar utuh', () => {
    assert.equal(teks(desimal('0.1') + desimal('0.2')), '0.3000');
    assert.equal(teks(desimal('9999999999999999.9999')), '9999999999999999.9999');
    assert.equal(teks(-desimal('12.5')), '-12.5000');
    assert.equal(teks(desimal('87'), 3), '87.000');
  });

  test('teks bukan angka atau lebih dari 4 desimal ditolak', () => {
    assert.throws(() => desimal('1,5'));
    assert.throws(() => desimal('1.23456'));
    assert.throws(() => desimal('abc'));
  });

  test('kali & persen dibulatkan half-up ke 2 desimal, sekali saja', () => {
    assert.equal(teks(kali(desimal('1'), desimal('0.005'))), '0.0100');
    assert.equal(teks(kali(desimal('1'), desimal('0.0049'))), '0.0000');
    assert.equal(teks(kali(desimal('0.005'), desimal('0.9999'))), '0.0000');
    assert.equal(teks(persen(desimal('1.1'), desimal('1450468.80'))), '15955.1600');
  });
});

describe('berat dikenakan', () => {
  test('bukti TT SUB01/2026/2014348: volume per koli dibulatkan ke atas → 87 kg', () => {
    const h = hitungOutgoing(
      lembar(),
      isian({ barang: [koli(11, '5', '50', '36', '23'), koli(1, '5', '50', '36', '32')] }),
    );
    assert.deepEqual(h.barang, [
      { kg_per_koli: '7.000', jumlah_kg: '77.000' },
      { kg_per_koli: '10.000', jumlah_kg: '10.000' },
    ]);
    assert.equal(h.total_koli, 12);
    assert.equal(h.total_berat_kg, '60.000');
    assert.equal(h.berat_dikenakan_kg, '87.000');
  });

  test('berat aktual dipakai bila lebih besar dari volume', () => {
    const h = hitungOutgoing(lembar(), isian({ barang: [koli(2, '8.2', '10', '10', '10')] }));
    assert.equal(h.berat_dikenakan_kg, '18.000');
  });

  test('pembulatan mengikuti maskapai; kosong dianggap Round Up', () => {
    const berat = (pembulatan: LembarOutgoing['pembulatan'], p: string, l: string, t: string) =>
      hitungOutgoing(lembar({ pembulatan }), isian({ barang: [koli(1, '0', p, l, t)] })).berat_dikenakan_kg;
    assert.equal(berat('ROUND_DOWN', '50', '36', '23'), '6.000');
    assert.equal(berat('ROUND_HALF', '50', '39', '20'), '7.000');
    assert.equal(berat('ROUND_HALF', '40', '40', '24'), '6.000');
    assert.equal(berat('ROUND_UP', '40', '40', '24'), '7.000');
    assert.equal(berat(null, '50', '36', '23'), '7.000');
  });

  test('berat minim menjadi batas bawah', () => {
    const h = hitungOutgoing(lembar({ beratMinimKg: '10' }), isian({ barang: [koli(1, '2')] }));
    assert.equal(h.berat_dikenakan_kg, '10.000');
    assert.equal(jual(h, 'SMU'), '70000.0000');
  });
});

describe('TT Outgoing', () => {
  test('bukti TT SUB01/2026/2014348: semua komponen, Sub Total, PPN, Grand Total', () => {
    const h = hitungOutgoing(
      lembar({
        dok: { jual: '25000', pokok: '20000' },
        surchargePersen: '50',
        ohc: { perhitungan: 'BERAT_VOLUME', tarif: '180' },
        my: { perhitungan: 'BERAT_VOLUME', tarif: '500' },
        ra: { general: '788.10', heavyBatasKg: '10', heavy: '900', specific: null },
        jasa: { jualPerKg: '2484.50', jualAdmin: NOL, pokokPerKg: NOL, pokokAdmin: NOL },
      }),
      isian({
        barang: [koli(11, '5', '50', '36', '23'), koli(1, '5', '50', '36', '32')],
        tambahan: [{ komponen: 'LOADING', qty: '12', tarif: '5000' }],
        manual: [{ komponen: 'PPN_SMU', jual: '108092.60', pokok: '108092.60' }],
      }),
    );
    assert.deepEqual(
      Object.fromEntries(h.biaya.map((b) => [b.komponen, b.nilai_jual])),
      {
        SMU: '609000.0000',
        SURCHARGE: '304500.0000',
        DOK: '25000.0000',
        OHC: '15660.0000',
        MY: '43500.0000',
        RA: '68564.7000',
        JASA: '216151.5000',
        LOADING: '60000.0000',
        PPN_SMU: '108092.6000',
      },
    );
    assert.equal(h.tarif_per_kg, '7000.0000');
    assert.equal(h.surcharge_persen, '50.0000');
    assert.equal(h.sub_total, '1450468.8000');
    assert.equal(h.ppn, '15955.1600');
    assert.equal(h.grand_total, '1466423.9600');
    assert.deepEqual(baris(h, 'OHC'), {
      komponen: 'OHC',
      qty: '87.000',
      tarif: '180.0000',
      nilai_pokok: '15660.0000',
      nilai_jual: '15660.0000',
    });
    assert.equal(pokok(h, 'SMU'), '522000.0000');
    assert.equal(pokok(h, 'SURCHARGE'), '261000.0000');
    assert.equal(pokok(h, 'RA'), '0.0000');
  });

  test('Tipe 2 memilih range yang memuat berat; range terakhir termasuk batas atas', () => {
    const smu = [
      { awalKg: '0', akhirKg: '45', jual: '9000', pokok: '8500', minimum: NOL },
      { awalKg: '45', akhirKg: '100', jual: '8000', pokok: '7500', minimum: NOL },
      { awalKg: '100', akhirKg: '9999', jual: '7000', pokok: '6500', minimum: NOL },
    ];
    const tarif = (kg: string) =>
      hitungOutgoing(lembar({ tipeHitung: 2, smu }), isian({ barang: [koli(1, kg)] })).tarif_per_kg;
    assert.equal(tarif('44'), '9000.0000');
    assert.equal(tarif('45'), '8000.0000');
    assert.equal(tarif('87'), '8000.0000');
    assert.equal(tarif('9999'), '7000.0000');
    assert.throws(() => tarif('10000'), galat('TARIF_TIDAK_ADA'));
  });

  test('Tipe 3 ditolak dengan galat jelas', () => {
    assert.throws(() => hitungOutgoing(lembar({ tipeHitung: 3 }), isian()), galat('TIPE_3_BELUM_DIDUKUNG'));
  });

  test('tarif SMU kota tujuan tidak ada → galat, bukan 0', () => {
    assert.throws(() => hitungOutgoing(lembar({ smu: [] }), isian()), galat('TARIF_TIDAK_ADA'));
  });

  test('harga minimum hanya untuk konsumen yang kena harga minim', () => {
    const smu = [{ jual: '7000', pokok: '6000', minimum: '100000' }];
    assert.equal(jual(hitungOutgoing(lembar({ smu }), isian()), 'SMU'), '70000.0000');
    assert.equal(jual(hitungOutgoing(lembar({ smu, kenaHargaMinim: true }), isian()), 'SMU'), '100000.0000');
  });

  test('surcharge per kota menggantikan surcharge %', () => {
    const t = lembar({
      surchargePersen: '50',
      surchargeKota: { jualMinim: '50000', jualNormal: '2000', pokokMinim: '40000', pokokNormal: '1500' },
    });
    const h10 = hitungOutgoing(t, isian());
    assert.equal(jual(h10, 'SURCHARGE'), '50000.0000');
    assert.equal(pokok(h10, 'SURCHARGE'), '40000.0000');
    assert.equal(h10.surcharge_persen, '0.0000');
    assert.equal(jual(hitungOutgoing(t, isian({ barang: [koli(1, '30')] })), 'SURCHARGE'), '60000.0000');
  });

  test('OHC/THC/MY mengikuti perhitungan berat; THC hanya bila transit', () => {
    const t = lembar({
      ohc: { perhitungan: 'BERAT_ACTUAL', tarif: '100' },
      thc: { perhitungan: 'BERAT_VOLUME', tarif: '50' },
      my: { perhitungan: 'TIDAK_ADA', tarif: '500' },
    });
    const barang = [koli(1, '8.5', '50', '36', '23')];
    const biasa = hitungOutgoing(t, isian({ barang }));
    assert.equal(biasa.berat_dikenakan_kg, '9.000');
    assert.equal(jual(biasa, 'OHC'), '850.0000');
    assert.equal(baris(biasa, 'THC'), undefined);
    assert.equal(baris(biasa, 'MY'), undefined);
    assert.equal(jual(hitungOutgoing(t, isian({ barang, transit: true })), 'THC'), '450.0000');
  });

  test('fuel surcharge: tarif minim sampai berat minim, per kg di atasnya', () => {
    const t = lembar({
      fs: { beratMinimKg: '10', jualMinim: '15000', jualDiatas: '1200', pokokMinim: '10000', pokokDiatas: '1000' },
    });
    const h10 = hitungOutgoing(t, isian());
    assert.equal(jual(h10, 'FS'), '15000.0000');
    assert.equal(pokok(h10, 'FS'), '10000.0000');
    const h11 = hitungOutgoing(t, isian({ barang: [koli(1, '11')] }));
    assert.equal(jual(h11, 'FS'), '13200.0000');
    assert.equal(pokok(h11, 'FS'), '11000.0000');
  });

  test('RA: specific → heavy (koli melebihi batas) → general', () => {
    const ra = { general: '700', heavyBatasKg: '10', heavy: '900', specific: null };
    assert.equal(jual(hitungOutgoing(lembar({ ra }), isian()), 'RA'), '7000.0000');
    assert.equal(jual(hitungOutgoing(lembar({ ra }), isian({ barang: [koli(1, '11')] })), 'RA'), '9900.0000');
    assert.equal(
      jual(hitungOutgoing(lembar({ ra: { ...ra, specific: '1000' } }), isian({ barang: [koli(1, '11')] })), 'RA'),
      '11000.0000',
    );
  });

  test('Handling, Jasa, Dokumen Jasa, Surcharge WH', () => {
    const h = hitungOutgoing(
      lembar({
        handling: { jual: '300', pokok: '200' },
        jasa: { jualPerKg: '2484.50', jualAdmin: '15000', pokokPerKg: '388.50', pokokAdmin: '5000' },
        surchargeWh: { persen: '25', jualUmumPerKg: '1000' },
      }),
      isian(),
    );
    assert.equal(jual(h, 'HANDLING'), '3000.0000');
    assert.equal(pokok(h, 'HANDLING'), '2000.0000');
    assert.equal(jual(h, 'JASA'), '24845.0000');
    assert.equal(pokok(h, 'JASA'), '3885.0000');
    assert.equal(jual(h, 'DOK_JASA'), '15000.0000');
    assert.equal(pokok(h, 'DOK_JASA'), '5000.0000');
    assert.equal(jual(h, 'SURCHARGE_WH'), '2500.0000');
    assert.equal(h.surcharge_wh_persen, '25.0000');
  });

  test('jasa tambahan & isian manual; komponen ganda atau tak dikenal ditolak', () => {
    const h = hitungOutgoing(
      lembar(),
      isian({
        tambahan: [
          { komponen: 'LOADING', qty: '12', tarif: '5000' },
          { komponen: 'PACKING', qty: '1', tarif: '10000' },
        ],
        manual: [{ komponen: 'PREMI', jual: '5000', pokok: '4000' }],
      }),
    );
    assert.equal(jual(h, 'LOADING'), '60000.0000');
    assert.equal(pokok(h, 'LOADING'), '0.0000');
    assert.equal(jual(h, 'PACKING'), '10000.0000');
    assert.equal(pokok(h, 'PREMI'), '4000.0000');
    const dua = { komponen: 'LOADING', qty: '1', tarif: '1' };
    assert.throws(() => hitungOutgoing(lembar(), isian({ tambahan: [dua, dua] })), galat('KOMPONEN_GANDA'));
    assert.throws(
      () => hitungOutgoing(lembar(), isian({ manual: [{ komponen: 'SMU', jual: '1', pokok: '1' }] })),
      galat('KOMPONEN_TIDAK_DIKENAL'),
    );
  });

  test('diskon mengurangi dasar PPN; PPh 2% dari komponen grup Jasa saja', () => {
    const h = hitungOutgoing(
      lembar(),
      isian({ tambahan: [{ komponen: 'LOADING', qty: '1', tarif: '10000' }], diskon: '1000', potongPph: true }),
    );
    assert.equal(h.sub_total, '80000.0000');
    assert.equal(h.diskon, '1000.0000');
    assert.equal(h.ppn, '869.0000');
    assert.equal(h.pph_jasa, '200.0000');
    assert.equal(h.grand_total, '79669.0000');
  });

  test('PPN menurut kategori konsumen & tanggal', () => {
    assert.equal(teks(persenPpn('BESARAN_TERTENTU', '2022-03-31')), '1.0000');
    assert.equal(teks(persenPpn('BESARAN_TERTENTU', '2022-04-01')), '1.1000');
    assert.equal(teks(persenPpn('UMUM', '2022-03-31')), '10.0000');
    assert.equal(teks(persenPpn('UMUM', '2026-11-20')), '11.0000');
    assert.equal(teks(persenPpn('TIDAK_ADA', '2026-11-20')), '0.0000');
  });
});


describe('PJKP2U/CIS manual TT Outgoing', () => {
  const lembarPjkp2u = (o: Partial<LembarOutgoing> = {}) =>
    lembar({
      beratMinimKg: '10',
      smu: [{ jual: '7000', pokok: '6000', minimum: '50000' }],
      handling: { jual: '300', pokok: '200' },
      jasa: { jualPerKg: '1000', jualAdmin: '5000', pokokPerKg: '388.50', pokokAdmin: '2000' },
      ra: { general: '700', heavyBatasKg: NOL, heavy: NOL, specific: null },
      pjkp2uPokokPerKg: '541',
      jasterPokokPerKg: '388.50',
      ...o,
    });
  const isiPjkp2u = (o: Partial<IsianOutgoing> = {}) => isian({ barang: [koli(1, '5')], ...o });

  test('manual terisi: pokok PJKP2U & Jaster basis manual, jual Jasa tetap basis berat, tagihan tidak berubah', () => {
    const h = hitungOutgoing(lembarPjkp2u(), isiPjkp2u({ pjkp2uCisKg: '5' }));
    assert.equal(h.berat_dikenakan_kg, '10.000');
    assert.equal(h.pjkp2u_cis_kg, '5.000');
    assert.equal(h.selisih_pjkp2u_cis_kg, '5.000');
    assert.equal(h.harga_minimum_smu, '50000.0000');
    assert.deepEqual(baris(h, 'PJKP2U'), {
      komponen: 'PJKP2U', qty: '5.000', tarif: '541.0000', nilai_pokok: '2705.0000', nilai_jual: '0.0000',
    });
    // qty JASA = basis pokok (manual), tarif = tarif pokok Jaster; nilai jual tetap 10 kg x 1000.
    assert.deepEqual(baris(h, 'JASA'), {
      komponen: 'JASA', qty: '5.000', tarif: '388.5000', nilai_pokok: '1942.5000', nilai_jual: '10000.0000',
    });
    assert.equal(jual(h, 'DOK_JASA'), '5000.0000');
    const kosong = hitungOutgoing(lembarPjkp2u(), isiPjkp2u());
    assert.equal(h.sub_total, kosong.sub_total);
    assert.equal(h.grand_total, kosong.grand_total);
    assert.deepEqual(h.rincian_per_kg.map((r) => r.kode), ['SMU', 'PJKP2U_CIS', 'JASTER', 'HANDLING', 'JASPER_RA']);
    const rincian = Object.fromEntries(h.rincian_per_kg.map((r) => [r.kode, r]));
    assert.equal(rincian.PJKP2U_CIS.basis_kg, '5.000');
    assert.equal(rincian.PJKP2U_CIS.nilai_pokok, '2705.0000');
    assert.equal(rincian.JASTER.basis_kg, '5.000');
    assert.equal(rincian.JASTER.nilai_pokok, '1942.5000');
    assert.equal(rincian.JASTER.nilai_jual, '10000.0000');
    assert.match(rincian.JASTER.keterangan ?? '', /nilai jual basis berat dikenakan 10\.000 kg/);
    assert.equal(rincian.JASPER_RA.label, 'Jasper/RA');
    assert.equal(rincian.JASPER_RA.basis_kg, '10.000');
    assert.equal(rincian.JASPER_RA.keterangan, 'tarif RA; Jasper belum ada tarif tersendiri');
  });

  test('manual kosong: perilaku lama persis, tanpa baris PJKP2U, pokok Jasa basis berat', () => {
    const h = hitungOutgoing(lembarPjkp2u(), isiPjkp2u());
    assert.equal(h.pjkp2u_cis_kg, null);
    assert.equal(h.selisih_pjkp2u_cis_kg, null);
    assert.equal(baris(h, 'PJKP2U'), undefined);
    assert.equal(baris(h, 'JASA')?.qty, '10.000');
    assert.equal(pokok(h, 'JASA'), '3885.0000');
    assert.equal(jual(h, 'JASA'), '10000.0000');
    assert.deepEqual(h.rincian_per_kg.map((r) => r.kode), ['SMU', 'JASTER', 'HANDLING', 'JASPER_RA']);
    assert.equal(h.rincian_per_kg.find((r) => r.kode === 'JASTER')?.basis_kg, '10.000');
  });

  test('manual lebih besar dari CHW diterima, selisih negatif', () => {
    const h = hitungOutgoing(lembarPjkp2u(), isiPjkp2u({ pjkp2uCisKg: '12' }));
    assert.equal(h.selisih_pjkp2u_cis_kg, '-2.000');
    assert.equal(pokok(h, 'PJKP2U'), '6492.0000');
    assert.equal(pokok(h, 'JASA'), '4662.0000');
    assert.equal(jual(h, 'JASA'), '10000.0000');
  });

  test('tanpa jasa khusus: manual terisi mencatat pokok Jaster dari tarif warehouse, jual 0', () => {
    const h = hitungOutgoing(lembarPjkp2u({ jasa: null }), isiPjkp2u({ pjkp2uCisKg: '5' }));
    assert.deepEqual(baris(h, 'JASA'), {
      komponen: 'JASA', qty: '5.000', tarif: '388.5000', nilai_pokok: '1942.5000', nilai_jual: '0.0000',
    });
    assert.equal(baris(h, 'DOK_JASA'), undefined);
    const kosong = hitungOutgoing(lembarPjkp2u({ jasa: null }), isiPjkp2u());
    assert.equal(baris(kosong, 'JASA'), undefined);
    assert.equal(baris(kosong, 'PJKP2U'), undefined);
    assert.match(
      kosong.rincian_per_kg.find((r) => r.kode === 'JASTER')?.keterangan ?? '',
      /belum dicatat sebagai biaya/,
    );
  });
});

function lembarIn(o: Partial<LembarIncoming> = {}): LembarIncoming {
  return {
    jualAdmin: '8500',
    jualPerKg: '2500',
    jualTarifBeratMinim: NOL,
    pokokPrintSmu: '999.90',
    surchargeWhPersen: NOL,
    handlingPerKg: {},
    diskonAdmin: NOL,
    diskonPerKg: NOL,
    ppnKategori: 'BESARAN_TERTENTU',
    pokokAdmin: NOL,
    pokokPerKg: NOL,
    pokokPjkp2uPerKg: NOL,
    ...o,
  };
}

const nihil = { qty: NOL, tarif: NOL };
const smuIn = (o: Partial<IsianIncoming['smu'][number]> = {}): IsianIncoming['smu'][number] => ({
  groupMaskapaiId: 1,
  koli: 5,
  kg: '100',
  printSmu: true,
  door: nihil,
  tampung: nihil,
  lain: nihil,
  ...o,
});

describe('TT Incoming', () => {
  test('bukti TT Incoming: admin, biaya per kg, print SMU harga pokok, PPN 1,1%', () => {
    const h = hitungIncoming(lembarIn(), { tanggal: '2026-11-20', potongPph: false, smu: [smuIn()] });
    assert.equal(h.biaya_admin, '8500.0000');
    assert.equal(h.biaya_dikenakan, '250000.0000');
    assert.equal(h.total_biaya_print_smu, '999.9000');
    assert.deepEqual(h.smu, [{ biaya_print_smu: '999.9000' }]);
    assert.equal(h.ppn, '2854.5000');
    assert.equal(h.grand_total, '262354.4000');
  });

  test('tarif berat minim: total ≤ 10 kg → tanpa biaya admin, biaya = tarif minim', () => {
    const t = lembarIn({ jualTarifBeratMinim: '30000' });
    const kecil = hitungIncoming(t, { tanggal: '2026-11-20', potongPph: false, smu: [smuIn({ kg: '10' })] });
    assert.equal(kecil.biaya_admin, '0.0000');
    assert.equal(kecil.biaya_dikenakan, '30000.0000');
    const besar = hitungIncoming(t, { tanggal: '2026-11-20', potongPph: false, smu: [smuIn({ kg: '10.5' })] });
    assert.equal(besar.biaya_admin, '8500.0000');
    assert.equal(besar.biaya_dikenakan, '26250.0000');
  });

  test('pokok warehouse: admin × SMU + per kg + PJKP2U per kg + print SMU, tidak terpengaruh tarif berat minim', () => {
    const t = lembarIn({ pokokAdmin: '5000', pokokPerKg: '800', pokokPjkp2uPerKg: '100', jualTarifBeratMinim: '30000' });
    const isi = (kg: string) => ({ tanggal: '2026-11-20', potongPph: false, smu: [smuIn({ kg })] });
    assert.equal(hitungIncoming(t, isi('100')).pokok_warehouse, '95999.9000');
    assert.equal(hitungIncoming(t, isi('10')).pokok_warehouse, '14999.9000');
  });

  test('diskon konsumen, surcharge WH, handling per group, jasa, PPh', () => {
    const h = hitungIncoming(
      lembarIn({ surchargeWhPersen: '10', handlingPerKg: { 1: '100' }, diskonAdmin: '500', diskonPerKg: '500' }),
      {
        tanggal: '2026-11-20',
        potongPph: true,
        smu: [
          smuIn({ kg: '20', printSmu: false, door: { qty: '1', tarif: '50000' } }),
          smuIn({ groupMaskapaiId: 2, kg: '30', printSmu: false, tampung: { qty: '2', tarif: '10000' } }),
        ],
      },
    );
    assert.equal(h.jml_smu, 2);
    assert.equal(h.biaya_admin, '16000.0000');
    assert.equal(h.biaya_dikenakan, '100000.0000');
    assert.equal(h.surcharge_wh, '10000.0000');
    assert.equal(h.handling_charge, '2000.0000');
    assert.equal(h.total_jasa_door, '50000.0000');
    assert.equal(h.total_jasa_tampung, '20000.0000');
    assert.equal(h.ppn, '2178.0000');
    assert.equal(h.pph, '3960.0000');
    assert.equal(h.grand_total, '196218.0000');
  });
});

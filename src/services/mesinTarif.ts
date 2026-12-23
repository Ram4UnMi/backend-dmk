import { bagiBulat, desimal, jumlah, kali, maks, persen, teks } from './uang';

export type Desimal = string;
export type Pembulatan = 'ROUND_UP' | 'ROUND_DOWN' | 'ROUND_HALF';
export type PerhitunganBerat = 'TIDAK_ADA' | 'BERAT_VOLUME' | 'BERAT_ACTUAL';
export type KategoriPpn = 'TIDAK_ADA' | 'BESARAN_TERTENTU' | 'UMUM';

export const KOMPONEN = {
  SMU: 'SMU',
  SURCHARGE: 'SMU',
  DOK: 'SMU',
  OHC: 'SMU',
  IHC: 'SMU',
  THC: 'SMU',
  MY: 'SMU',
  FS: 'SMU',
  DG: 'SMU',
  PREMI: 'SMU',
  PPN_SMU: 'SMU',
  SC_HEAVY: 'SMU',
  JASA: 'JASA',
  DOK_JASA: 'JASA',
  HANDLING: 'JASA',
  SURCHARGE_WH: 'JASA',
  RA: 'JASA',
  PJKP2U: 'JASA',
  PACKING: 'JASA',
  EXTRA_LOADING: 'JASA',
  DOOR: 'JASA',
  KARANTINA: 'JASA',
  LOADING: 'JASA',
  LAYANAN: 'JASA',
  LAIN: 'JASA',
} as const;
export type KodeKomponen = keyof typeof KOMPONEN;

const TAMBAHAN = new Set<string>(['PACKING', 'EXTRA_LOADING', 'DOOR', 'KARANTINA', 'LOADING', 'LAYANAN', 'LAIN']);
const MANUAL = new Set<string>(['PPN_SMU', 'PREMI', 'DG', 'IHC', 'SC_HEAVY']);

const SATU = desimal('1');
const PPH_PERSEN = desimal('2');
const PPN_BARU_SEJAK = '2022-04-01';
const BATAS_BERAT_MINIM_INCOMING = desimal('10');

export class GalatTarif extends Error {
  readonly kode: 'TIPE_3_BELUM_DIDUKUNG' | 'TARIF_TIDAK_ADA' | 'KOMPONEN_GANDA' | 'KOMPONEN_TIDAK_DIKENAL';

  constructor(kode: GalatTarif['kode'], pesan: string) {
    super(pesan);
    this.name = 'GalatTarif';
    this.kode = kode;
  }
}

export function persenPpn(kategori: KategoriPpn, tanggal: string): bigint {
  if (kategori === 'TIDAK_ADA') return 0n;
  const baru = tanggal >= PPN_BARU_SEJAK;
  if (kategori === 'UMUM') return desimal(baru ? '11' : '10');
  return desimal(baru ? '1.1' : '1');
}

type Charge = { perhitungan: PerhitunganBerat; tarif: Desimal };

export type LembarOutgoing = {
  tipeHitung: number;
  divisorVolume: number;
  pembulatan: Pembulatan | null;
  beratMinimKg: Desimal;
  kenaHargaMinim: boolean;
  smu: { awalKg?: Desimal; akhirKg?: Desimal; jual: Desimal; pokok: Desimal; minimum: Desimal }[];
  dok: { jual: Desimal; pokok: Desimal };
  surchargePersen: Desimal;
  // Biaya lain surcharge specific, per kg berat dikenakan, masuk pokok & jual (asumsi bawaan).
  surchargeBiayaLainPerKg?: Desimal;
  // Diskon per maskapai yang berlaku pada tanggal TT (dipilih cariTarif); kosong = tidak ada.
  diskonMaskapai?: {
    persen: Desimal;
    berlakuDari: string | null;
    berlakuSampai: string | null;
    keteranganMou: string | null;
  } | null;
  surchargeKota: { jualMinim: Desimal; jualNormal: Desimal; pokokMinim: Desimal; pokokNormal: Desimal } | null;
  ohc: Charge | null;
  thc: Charge | null;
  my: Charge | null;
  fs: { beratMinimKg: Desimal; jualMinim: Desimal; jualDiatas: Desimal; pokokMinim: Desimal; pokokDiatas: Desimal };
  ra: { general: Desimal; heavyBatasKg: Desimal; heavy: Desimal; specific: Desimal | null };
  handling: { jual: Desimal; pokok: Desimal } | null;
  jasa: { jualPerKg: Desimal; jualAdmin: Desimal; pokokPerKg: Desimal; pokokAdmin: Desimal } | null;
  // Tarif pokok per kg dari rate_outgoing_wh; selalu terisi dari cariTarif walau konsumen bukan khusus.
  // pjkp2uPokokPerKg sudah termasuk PPN di tarif tersimpan, jangan ditambah PPN lagi.
  pjkp2uPokokPerKg?: Desimal;
  jasterPokokPerKg?: Desimal;
  surchargeWh: { persen: Desimal; jualUmumPerKg: Desimal };
  ppnKategori: KategoriPpn;
};

type Barang = { koli: number; beratKg: Desimal; panjangCm: Desimal; lebarCm: Desimal; tinggiCm: Desimal };

export type IsianOutgoing = {
  tanggal: string;
  transit: boolean;
  barang: Barang[];
  tambahan: { komponen: string; qty: Desimal; tarif: Desimal }[];
  manual: { komponen: string; jual: Desimal; pokok: Desimal }[];
  diskon: Desimal;
  potongPph: boolean;
  // Kg PJKP2U/CIS satu kolom, input manual pengguna; null/kosong = perilaku lama persis.
  pjkp2uCisKg?: Desimal | null;
};

export type BarisBiaya = { komponen: KodeKomponen; qty: string; tarif: string; nilai_pokok: string; nilai_jual: string };

export type RincianPerKg = {
  kode: 'SMU' | 'PJKP2U_CIS' | 'JASTER' | 'HANDLING' | 'JASPER_RA';
  label: string;
  basis_kg: string;
  tarif_pokok_per_kg: string;
  tarif_jual_per_kg: string;
  nilai_pokok: string;
  nilai_jual: string;
  keterangan?: string;
};

export type HasilOutgoing = {
  barang: { kg_per_koli: string; jumlah_kg: string }[];
  total_koli: number;
  total_berat_kg: string;
  berat_dikenakan_kg: string;
  pjkp2u_cis_kg: string | null;
  selisih_pjkp2u_cis_kg: string | null;
  harga_minimum_smu: string;
  rincian_per_kg: RincianPerKg[];
  tarif_per_kg: string;
  surcharge_persen: string;
  surcharge_wh_persen: string;
  biaya: BarisBiaya[];
  sub_total: string;
  diskon: string;
  diskon_terjadwal: {
    persen: string;
    nilai: string;
    berlaku_dari: string | null;
    berlaku_sampai: string | null;
    keterangan_mou: string | null;
  } | null;
  ppn_persen: string;
  ppn: string;
  pph_jasa: string;
  grand_total: string;
};

const BAGI: Record<Pembulatan, (a: bigint, b: bigint) => bigint> = {
  ROUND_UP: (a, b) => (a + b - 1n) / b,
  ROUND_DOWN: (a, b) => a / b,
  ROUND_HALF: bagiBulat,
};

function kgPerKoli(b: Barang, divisor: bigint, pembulatan: Pembulatan | null) {
  const aktual = desimal(b.beratKg);
  const volume = desimal(b.panjangCm) * desimal(b.lebarCm) * desimal(b.tinggiCm);
  const penyebutVolume = divisor * SATU ** 3n;
  const [pembilang, penyebut] = aktual * penyebutVolume >= volume * SATU ? [aktual, SATU] : [volume, penyebutVolume];
  return BAGI[pembulatan ?? 'ROUND_UP'](pembilang, penyebut) * SATU;
}

function pilihSmu(t: LembarOutgoing, berat: bigint) {
  if (t.tipeHitung !== 2) {
    const baris = t.smu.find((r) => r.awalKg == null);
    if (!baris) throw new GalatTarif('TARIF_TIDAK_ADA', 'Tarif SMU per kg untuk kota tujuan ini belum diisi');
    return baris;
  }
  const range = t.smu.filter((r) => r.awalKg != null).sort((a, b) => (desimal(a.awalKg) < desimal(b.awalKg) ? -1 : 1));
  const baris = range.find((r, i) => {
    const akhir = desimal(r.akhirKg);
    return berat >= desimal(r.awalKg) && (berat < akhir || (i === range.length - 1 && berat <= akhir));
  });
  if (!baris) {
    throw new GalatTarif('TARIF_TIDAK_ADA', `Tidak ada range kg tarif SMU yang memuat berat ${teks(berat, 3)} kg`);
  }
  return baris;
}

export function hitungOutgoing(t: LembarOutgoing, isi: IsianOutgoing): HasilOutgoing {
  if (t.tipeHitung === 3) {
    throw new GalatTarif('TIPE_3_BELUM_DIDUKUNG', 'Maskapai Tipe 3 (kelas A/B) belum didukung mesin tarif');
  }
  const divisor = BigInt(t.divisorVolume);
  const barang = isi.barang.map((b) => {
    const perKoli = kgPerKoli(b, divisor, t.pembulatan);
    return { perKoli, jumlahKg: perKoli * BigInt(b.koli) };
  });
  const aktual = jumlah(isi.barang.map((b) => desimal(b.beratKg) * BigInt(b.koli)));
  const berat = maks(jumlah(barang.map((x) => x.jumlahKg)), desimal(t.beratMinimKg));
  const smu = pilihSmu(t, berat);

  const biaya: BarisBiaya[] = [];
  const catat = (komponen: KodeKomponen, qty: bigint, tarif: bigint, pokok: bigint, jual: bigint) => {
    if (pokok === 0n && jual === 0n) return;
    biaya.push({ komponen, qty: teks(qty, 3), tarif: teks(tarif), nilai_pokok: teks(pokok), nilai_jual: teks(jual) });
  };
  const tetap = (komponen: KodeKomponen, pokok: bigint, jual: bigint) => catat(komponen, SATU, jual, pokok, jual);
  const perKg = (komponen: KodeKomponen, qty: bigint, jual: Desimal, pokok: Desimal) =>
    catat(komponen, qty, desimal(jual), kali(qty, desimal(pokok)), kali(qty, desimal(jual)));

  const tarifSmu = desimal(smu.jual);
  const smuJual = t.kenaHargaMinim ? maks(kali(berat, tarifSmu), desimal(smu.minimum)) : kali(berat, tarifSmu);
  const smuPokok = kali(berat, desimal(smu.pokok));
  catat('SMU', berat, tarifSmu, smuPokok, smuJual);

  const sk = t.surchargeKota;
  const surchargePersen = sk ? 0n : desimal(t.surchargePersen);
  const biayaLain = kali(berat, desimal(t.surchargeBiayaLainPerKg));
  if (sk) {
    tetap(
      'SURCHARGE',
      maks(kali(berat, desimal(sk.pokokNormal)), desimal(sk.pokokMinim)) + biayaLain,
      maks(kali(berat, desimal(sk.jualNormal)), desimal(sk.jualMinim)) + biayaLain,
    );
  } else {
    tetap('SURCHARGE', persen(surchargePersen, smuPokok) + biayaLain, persen(surchargePersen, smuJual) + biayaLain);
  }
  tetap('DOK', desimal(t.dok.pokok), desimal(t.dok.jual));

  const charge: [KodeKomponen, Charge | null][] = [
    ['OHC', t.ohc],
    ['THC', isi.transit ? t.thc : null],
    ['MY', t.my],
  ];
  for (const [kode, c] of charge) {
    if (!c || c.perhitungan === 'TIDAK_ADA') continue;
    perKg(kode, c.perhitungan === 'BERAT_ACTUAL' ? aktual : berat, c.tarif, c.tarif);
  }

  if (berat <= desimal(t.fs.beratMinimKg)) tetap('FS', desimal(t.fs.pokokMinim), desimal(t.fs.jualMinim));
  else perKg('FS', berat, t.fs.jualDiatas, t.fs.pokokDiatas);

  const batasHeavy = desimal(t.ra.heavyBatasKg);
  const heavy = batasHeavy > 0n && isi.barang.some((b) => desimal(b.beratKg) > batasHeavy);
  const tarifRa = t.ra.specific ?? (heavy ? t.ra.heavy : t.ra.general);
  perKg('RA', berat, tarifRa, '0');

  if (t.handling) perKg('HANDLING', berat, t.handling.jual, t.handling.pokok);

  // PJKP2U/CIS satu kolom manual: basis biaya pokok PJKP2U dan Jaster saja.
  // Nilai jual/tagihan konsumen tidak diubah (basis tagihan masih ambigu).
  const manual = isi.pjkp2uCisKg == null || isi.pjkp2uCisKg === '' ? null : desimal(isi.pjkp2uCisKg);
  const tarifPjkp2u = desimal(t.pjkp2uPokokPerKg);
  const tarifJaster = t.jasa ? desimal(t.jasa.pokokPerKg) : desimal(t.jasterPokokPerKg);
  if (manual !== null) catat('PJKP2U', manual, tarifPjkp2u, kali(manual, tarifPjkp2u), 0n);
  if (t.jasa) {
    if (manual === null) {
      perKg('JASA', berat, t.jasa.jualPerKg, t.jasa.pokokPerKg);
    } else {
      // qty = basis pokok (manual) dan tarif = tarif pokok Jaster agar nilai_pokok = qty x tarif terbaca;
      // nilai jual tetap basis berat dikenakan seperti sebelumnya (lihat rincian_per_kg).
      catat('JASA', manual, tarifJaster, kali(manual, tarifJaster), kali(berat, desimal(t.jasa.jualPerKg)));
    }
    tetap('DOK_JASA', desimal(t.jasa.pokokAdmin), desimal(t.jasa.jualAdmin));
  } else if (manual !== null && tarifJaster > 0n) {
    catat('JASA', manual, tarifJaster, kali(manual, tarifJaster), 0n);
  }
  const persenWh = desimal(t.surchargeWh.persen);
  tetap('SURCHARGE_WH', 0n, persen(persenWh, berat, desimal(t.surchargeWh.jualUmumPerKg)));

  const dipakai = new Set<string>();
  const kodeIsian = (kode: string, boleh: Set<string>) => {
    if (!boleh.has(kode)) throw new GalatTarif('KOMPONEN_TIDAK_DIKENAL', `Komponen ${kode} tidak bisa diisi di sini`);
    if (dipakai.has(kode)) throw new GalatTarif('KOMPONEN_GANDA', `Komponen ${kode} diisi lebih dari sekali`);
    dipakai.add(kode);
    return kode as KodeKomponen;
  };
  for (const x of isi.tambahan) {
    const qty = desimal(x.qty);
    catat(kodeIsian(x.komponen, TAMBAHAN), qty, desimal(x.tarif), 0n, kali(qty, desimal(x.tarif)));
  }
  for (const x of isi.manual) tetap(kodeIsian(x.komponen, MANUAL), desimal(x.pokok), desimal(x.jual));

  const nilaiJual = (grup?: 'JASA') =>
    jumlah(biaya.filter((b) => !grup || KOMPONEN[b.komponen] === grup).map((b) => desimal(b.nilai_jual)));
  const subTotal = nilaiJual();
  const diskonManual = desimal(isi.diskon);
  const dm = t.diskonMaskapai ?? null;
  const diskonTerjadwal = dm ? persen(desimal(dm.persen), smuJual) : 0n;
  const diskon = diskonManual + diskonTerjadwal;
  const persenPajak = persenPpn(t.ppnKategori, isi.tanggal);
  const ppn = persen(persenPajak, subTotal - diskon);
  const pph = isi.potongPph ? persen(PPH_PERSEN, nilaiJual('JASA')) : 0n;

  const rincian: RincianPerKg[] = [
    {
      kode: 'SMU',
      label: 'SMU',
      basis_kg: teks(berat, 3),
      tarif_pokok_per_kg: teks(desimal(smu.pokok)),
      tarif_jual_per_kg: teks(tarifSmu),
      nilai_pokok: teks(smuPokok),
      nilai_jual: teks(smuJual),
      ...(smuJual > kali(berat, tarifSmu) ? { keterangan: 'harga minimum SMU berlaku' } : {}),
    },
  ];
  if (manual !== null) {
    rincian.push({
      kode: 'PJKP2U_CIS',
      label: 'PJKP2U/CIS',
      basis_kg: teks(manual, 3),
      tarif_pokok_per_kg: teks(tarifPjkp2u),
      tarif_jual_per_kg: teks(0n),
      nilai_pokok: teks(kali(manual, tarifPjkp2u)),
      nilai_jual: teks(0n),
      ...(tarifPjkp2u === 0n ? { keterangan: 'tarif pokok PJKP2U/CIS belum diisi' } : {}),
    });
  }
  const jualJaster = t.jasa ? kali(berat, desimal(t.jasa.jualPerKg)) : 0n;
  if (tarifJaster > 0n || jualJaster > 0n) {
    const basisJaster = manual ?? berat;
    rincian.push({
      kode: 'JASTER',
      label: 'Jaster',
      basis_kg: teks(basisJaster, 3),
      tarif_pokok_per_kg: teks(tarifJaster),
      tarif_jual_per_kg: teks(t.jasa ? desimal(t.jasa.jualPerKg) : 0n),
      nilai_pokok: teks(kali(basisJaster, tarifJaster)),
      nilai_jual: teks(jualJaster),
      ...(manual !== null && t.jasa
        ? { keterangan: `nilai pokok basis PJKP2U/CIS manual; nilai jual basis berat dikenakan ${teks(berat, 3)} kg` }
        : manual === null && !t.jasa
          ? { keterangan: 'pokok Jaster belum dicatat sebagai biaya tanpa isian PJKP2U/CIS manual' }
          : {}),
    });
  }
  if (t.handling && (desimal(t.handling.jual) > 0n || desimal(t.handling.pokok) > 0n)) {
    rincian.push({
      kode: 'HANDLING',
      label: 'Handling',
      basis_kg: teks(berat, 3),
      tarif_pokok_per_kg: teks(desimal(t.handling.pokok)),
      tarif_jual_per_kg: teks(desimal(t.handling.jual)),
      nilai_pokok: teks(kali(berat, desimal(t.handling.pokok))),
      nilai_jual: teks(kali(berat, desimal(t.handling.jual))),
    });
  }
  if (desimal(tarifRa) > 0n) {
    rincian.push({
      kode: 'JASPER_RA',
      label: 'Jasper/RA',
      basis_kg: teks(berat, 3),
      tarif_pokok_per_kg: teks(0n),
      tarif_jual_per_kg: teks(desimal(tarifRa)),
      nilai_pokok: teks(0n),
      nilai_jual: teks(kali(berat, desimal(tarifRa))),
      keterangan: 'tarif RA; Jasper belum ada tarif tersendiri',
    });
  }

  return {
    barang: barang.map((x) => ({ kg_per_koli: teks(x.perKoli, 3), jumlah_kg: teks(x.jumlahKg, 3) })),
    total_koli: isi.barang.reduce((n, b) => n + b.koli, 0),
    total_berat_kg: teks(aktual, 3),
    berat_dikenakan_kg: teks(berat, 3),
    pjkp2u_cis_kg: manual === null ? null : teks(manual, 3),
    selisih_pjkp2u_cis_kg: manual === null ? null : teks(berat - manual, 3),
    harga_minimum_smu: teks(desimal(smu.minimum)),
    rincian_per_kg: rincian,
    tarif_per_kg: teks(tarifSmu),
    surcharge_persen: teks(surchargePersen),
    surcharge_wh_persen: teks(persenWh),
    biaya,
    sub_total: teks(subTotal),
    diskon: teks(diskon),
    diskon_terjadwal: dm
      ? {
          persen: teks(desimal(dm.persen)),
          nilai: teks(diskonTerjadwal),
          berlaku_dari: dm.berlakuDari,
          berlaku_sampai: dm.berlakuSampai,
          keterangan_mou: dm.keteranganMou,
        }
      : null,
    ppn_persen: teks(persenPajak),
    ppn: teks(ppn),
    pph_jasa: teks(pph),
    grand_total: teks(subTotal - diskon + ppn - pph),
  };
}

export type LembarIncoming = {
  jualAdmin: Desimal;
  jualPerKg: Desimal;
  jualTarifBeratMinim: Desimal;
  pokokPrintSmu: Desimal;
  surchargeWhPersen: Desimal;
  handlingPerKg: Record<number, Desimal>;
  // Tarif handling incoming per maskapai; menang atas tarif per group bila barisnya ada.
  handlingMaskapaiPerKg?: Record<number, Desimal>;
  diskonAdmin: Desimal;
  diskonPerKg: Desimal;
  ppnKategori: KategoriPpn;
  pokokAdmin: Desimal;
  pokokPerKg: Desimal;
  pokokPjkp2uPerKg: Desimal;
};

type QtyTarif = { qty: Desimal; tarif: Desimal };

export type IsianIncoming = {
  tanggal: string;
  potongPph: boolean;
  smu: {
    groupMaskapaiId: number;
    maskapaiId?: number;
    koli: number;
    kg: Desimal;
    printSmu: boolean;
    door: QtyTarif;
    tampung: QtyTarif;
    lain: QtyTarif;
  }[];
};

export type HasilIncoming = {
  jml_smu: number;
  total_koli: number;
  total_berat_kg: string;
  biaya_admin_qty_smu: number;
  biaya_admin_tarif: string;
  biaya_admin: string;
  biaya_qty_koli: number;
  biaya_qty_kg: string;
  biaya_tarif_per_kg: string;
  biaya_dikenakan: string;
  surcharge_wh_persen: string;
  surcharge_wh: string;
  handling_charge: string;
  total_biaya_print_smu: string;
  total_jasa_door: string;
  total_jasa_tampung: string;
  total_jasa_lain: string;
  ppn_persen: string;
  ppn: string;
  pph: string;
  grand_total: string;
  pokok_warehouse: string;
  smu: { biaya_print_smu: string }[];
};

export function hitungIncoming(t: LembarIncoming, isi: IsianIncoming): HasilIncoming {
  const jmlSmu = isi.smu.length;
  const koli = isi.smu.reduce((n, s) => n + s.koli, 0);
  const kg = jumlah(isi.smu.map((s) => desimal(s.kg)));
  const tarifMinim = desimal(t.jualTarifBeratMinim);
  const minim = tarifMinim > 0n && kg <= BATAS_BERAT_MINIM_INCOMING;
  const tarifAdmin = minim ? 0n : maks(desimal(t.jualAdmin) - desimal(t.diskonAdmin), 0n);
  const tarifKg = minim ? 0n : maks(desimal(t.jualPerKg) - desimal(t.diskonPerKg), 0n);

  const admin = kali(BigInt(jmlSmu) * SATU, tarifAdmin);
  const dikenakan = minim ? tarifMinim : kali(kg, tarifKg);
  const persenWh = desimal(t.surchargeWhPersen);
  const surchargeWh = persen(persenWh, dikenakan);
  const handling = jumlah(
    isi.smu.map((s) =>
      kali(
        desimal(s.kg),
        desimal(
          s.maskapaiId != null && t.handlingMaskapaiPerKg && s.maskapaiId in t.handlingMaskapaiPerKg
            ? t.handlingMaskapaiPerKg[s.maskapaiId]
            : t.handlingPerKg[s.groupMaskapaiId],
        ),
      ),
    ),
  );
  const print = isi.smu.map((s) => (s.printSmu ? desimal(t.pokokPrintSmu) : 0n));
  const jasa = (k: 'door' | 'tampung' | 'lain') =>
    jumlah(isi.smu.map((s) => kali(desimal(s[k].qty), desimal(s[k].tarif))));
  const [door, tampung, lain] = [jasa('door'), jasa('tampung'), jasa('lain')];

  const total = admin + dikenakan + surchargeWh + handling + jumlah(print) + door + tampung + lain;
  const persenPajak = persenPpn(t.ppnKategori, isi.tanggal);
  const ppn = persen(persenPajak, total);
  const pph = isi.potongPph ? persen(PPH_PERSEN, total) : 0n;
  const pokokWarehouse =
    kali(BigInt(jmlSmu) * SATU, desimal(t.pokokAdmin)) +
    kali(kg, desimal(t.pokokPerKg)) +
    kali(kg, desimal(t.pokokPjkp2uPerKg)) +
    jumlah(print);

  return {
    jml_smu: jmlSmu,
    total_koli: koli,
    total_berat_kg: teks(kg, 3),
    biaya_admin_qty_smu: jmlSmu,
    biaya_admin_tarif: teks(tarifAdmin),
    biaya_admin: teks(admin),
    biaya_qty_koli: koli,
    biaya_qty_kg: teks(kg, 3),
    biaya_tarif_per_kg: teks(tarifKg),
    biaya_dikenakan: teks(dikenakan),
    surcharge_wh_persen: teks(persenWh),
    surcharge_wh: teks(surchargeWh),
    handling_charge: teks(handling),
    total_biaya_print_smu: teks(jumlah(print)),
    total_jasa_door: teks(door),
    total_jasa_tampung: teks(tampung),
    total_jasa_lain: teks(lain),
    ppn_persen: teks(persenPajak),
    ppn: teks(ppn),
    pph: teks(pph),
    grand_total: teks(total + ppn - pph),
    pokok_warehouse: teks(pokokWarehouse),
    smu: print.map((p) => ({ biaya_print_smu: teks(p) })),
  };
}

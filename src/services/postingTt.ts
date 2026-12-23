import type { PoolConnection } from 'mysql2/promise';
import { akunDefault, type KunciDefaultAkun, postingJurnal } from './jurnal';
import type { HasilIncoming, HasilOutgoing, KodeKomponen } from './mesinTarif';
import { desimal, teks } from './uang';

export type BarisRencana = { kunci: KunciDefaultAkun; debit?: string; kredit?: string };
type Pasangan = readonly [beban: KunciDefaultAkun, hutang: KunciDefaultAkun];

const SMU: Pasangan = ['BEBAN_SMU', 'HUTANG_SMU'];
const WAREHOUSE: Pasangan = ['BEBAN_WAREHOUSE', 'HUTANG_WAREHOUSE'];
const LAIN: Pasangan = ['BEBAN_LAIN', 'HUTANG_LAIN'];
const VENDOR: Pasangan = ['BEBAN_VENDOR', 'HUTANG_VENDOR'];

const PASANGAN: Record<KodeKomponen, Pasangan> = {
  SMU, SURCHARGE: SMU, SC_HEAVY: SMU, FS: SMU, DG: SMU, THC: SMU, MY: SMU,
  DOK: ['BEBAN_SMU', 'HUTANG_SMU_DOKUMEN'],
  PPN_SMU: ['BEBAN_SMU', 'HUTANG_PPN_SMU'],
  OHC: ['BEBAN_OHC', 'HUTANG_SMU'],
  IHC: ['BEBAN_IHC', 'HUTANG_SMU'],
  PREMI: ['BEBAN_PREMI_MASKAPAI', 'HUTANG_SMU'],
  JASA: WAREHOUSE, HANDLING: WAREHOUSE, SURCHARGE_WH: WAREHOUSE, PJKP2U: WAREHOUSE,
  DOK_JASA: ['BEBAN_WAREHOUSE', 'HUTANG_WH_DOKUMEN'],
  RA: ['BEBAN_RA', 'HUTANG_RA'],
  PACKING: LAIN, EXTRA_LOADING: LAIN, DOOR: LAIN, KARANTINA: LAIN, LOADING: LAIN, LAYANAN: LAIN, LAIN,
};
const LEWAT_VENDOR = new Set<KodeKomponen>(['SMU', 'SURCHARGE', 'SC_HEAVY', 'FS', 'DG', 'THC', 'MY']);

type Nilai = [KunciDefaultAkun, bigint];

function susun(debit: Nilai[], kredit: Nilai[]): BarisRencana[] {
  const gabung = (xs: Nilai[]) => {
    const total = new Map<KunciDefaultAkun, bigint>();
    for (const [k, v] of xs) if (v !== 0n) total.set(k, (total.get(k) ?? 0n) + v);
    return [...total];
  };
  return [
    ...gabung(debit).map(([kunci, v]) => ({ kunci, debit: teks(v) })),
    ...gabung(kredit).map(([kunci, v]) => ({ kunci, kredit: teks(v) })),
  ];
}

export function rencanaJurnalOutgoing(h: HasilOutgoing, o: { beliDariVendor: boolean }): BarisRencana[] {
  const pokok = h.biaya.map((b) => {
    const [beban, hutang] = o.beliDariVendor && LEWAT_VENDOR.has(b.komponen) ? VENDOR : PASANGAN[b.komponen];
    return { beban, hutang, nilai: desimal(b.nilai_pokok) };
  });
  return susun(
    [
      ['PIUTANG_UMUM', desimal(h.grand_total)],
      ['UM_PPH23_KONSUMEN', desimal(h.pph_jasa)],
      ...pokok.map((p): Nilai => [p.beban, p.nilai]),
    ],
    [
      ['PENDAPATAN_OUTGOING', desimal(h.sub_total) - desimal(h.diskon)],
      ['HUTANG_PPN_TT', desimal(h.ppn)],
      ...pokok.map((p): Nilai => [p.hutang, p.nilai]),
    ],
  );
}

export function rencanaJurnalIncoming(h: HasilIncoming): BarisRencana[] {
  const [grand, ppn, pph, pokok] = [h.grand_total, h.ppn, h.pph, h.pokok_warehouse].map(desimal);
  return susun(
    [['PIUTANG_UMUM', grand], ['UM_PPH23_KONSUMEN', pph], ['BEBAN_WAREHOUSE', pokok]],
    [['PENDAPATAN_INCOMING', grand - ppn + pph], ['HUTANG_PPN_TT', ppn], ['HUTANG_WAREHOUSE', pokok]],
  );
}

export async function postingTt(
  conn: PoolConnection,
  o: {
    sumber: 'TT_OUTGOING' | 'TT_INCOMING';
    sourceId: number;
    noDokumen: string;
    portId: number;
    tanggal: string;
    userId: number | null;
    rencana: BarisRencana[];
  },
) {
  const akun = await akunDefault(conn, o.portId, [...new Set(o.rencana.map((r) => r.kunci))]);
  const deskripsi = o.sumber === 'TT_OUTGOING' ? 'Outgoing' : 'Incoming';
  return postingJurnal(conn, {
    noJurnal: o.noDokumen,
    portId: o.portId,
    tipe: 'OTOMATIS',
    tanggal: o.tanggal,
    sourceType: o.sumber,
    sourceId: o.sourceId,
    userId: o.userId,
    baris: o.rencana.map((r) => ({
      akunId: akun[r.kunci], debit: r.debit, kredit: r.kredit, deskripsi, reference: o.noDokumen,
    })),
  });
}

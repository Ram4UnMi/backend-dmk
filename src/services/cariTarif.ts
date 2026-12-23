import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import {
  type Desimal,
  GalatTarif,
  type KategoriPpn,
  type LembarIncoming,
  type LembarOutgoing,
  type Pembulatan,
  type PerhitunganBerat,
} from './mesinTarif';
import { desimal } from './uang';

type Conn = PoolConnection;

async function semua(conn: Conn, sql: string, params: unknown[]) {
  const [rows] = await conn.query<RowDataPacket[]>(sql, params);
  return rows;
}

const satu = async (conn: Conn, sql: string, params: unknown[]): Promise<RowDataPacket | undefined> =>
  (await semua(conn, sql, params))[0];

const yangTerisi = (...nilai: (Desimal | null | undefined)[]) =>
  nilai.find((n) => n != null && desimal(n) !== 0n) ?? '0';

export type KonteksOutgoing = {
  // Tanggal TT (YYYY-MM-DD) untuk memilih diskon per maskapai yang berlaku.
  tanggal: string;
  portId: number;
  kotaAsalId: number;
  kotaTujuanId: number;
  maskapaiId: number;
  konsumenId: number | null;
  jenisSpecificCargoId: number | null;
  vendorId: number | null;
};

export async function cariTarifOutgoing(conn: Conn, k: KonteksOutgoing): Promise<LembarOutgoing> {
  const m = await satu(
    conn,
    `SELECT m.group_maskapai_id, m.tipe_hitung_smu_per_kg, m.pembulatan_berat_volume, m.fs_berat_minim_kg,
            COALESCE(bk.berat_minim_kg, m.berat_minim_kg) AS berat_minim_kg, g.divisor_berat_volume
       FROM maskapai m
       JOIN group_maskapai g ON g.id = m.group_maskapai_id
       LEFT JOIN maskapai_berat_minim_khusus bk ON bk.maskapai_id = m.id AND bk.kota_id = ?
      WHERE m.id = ?`,
    [k.kotaTujuanId, k.maskapaiId],
  );
  if (!m) throw new GalatTarif('TARIF_TIDAK_ADA', 'Maskapai tidak ditemukan');
  const group = m.group_maskapai_id;
  const jenis = k.jenisSpecificCargoId;

  const konsumen =
    k.konsumenId == null
      ? undefined
      : await satu(conn, 'SELECT kena_harga_minim_outgoing, ppn_kategori FROM konsumen WHERE id = ?', [k.konsumenId]);
  const jual = await satu(
    conn,
    'SELECT * FROM rate_maskapai_jual WHERE port_id = ? AND kota_asal_id = ? AND maskapai_id = ?',
    [k.portId, k.kotaAsalId, k.maskapaiId],
  );
  const pokok = await satu(conn, 'SELECT * FROM rate_maskapai_pokok WHERE port_id = ? AND group_maskapai_id = ?', [
    k.portId,
    group,
  ]);
  const vendor =
    k.vendorId == null
      ? undefined
      : await satu(
          conn,
          `SELECT v.harga_pokok_dok, vk.harga_pokok
             FROM rate_maskapai_vendor v
             LEFT JOIN rate_maskapai_vendor_kota vk ON vk.rate_id = v.id AND vk.kota_id = ?
            WHERE v.port_id = ? AND v.kota_asal_id = ? AND v.vendor_id = ? AND v.maskapai_id = ?`,
          [k.kotaTujuanId, k.portId, k.kotaAsalId, k.vendorId, k.maskapaiId],
        );
  const pokokKota = pokok
    ? await satu(conn, 'SELECT harga_pokok FROM rate_maskapai_pokok_kota WHERE rate_id = ? AND kota_id = ?', [
        pokok.id,
        k.kotaTujuanId,
      ])
    : undefined;
  const smu = jual
    ? await semua(
        conn,
        `SELECT k.harga_pokok, k.harga_jual_allin, k.harga_minimum, r.range_awal_kg, r.range_akhir_kg
           FROM rate_maskapai_jual_kota k
           LEFT JOIN maskapai_range_kg r ON r.id = k.range_kg_id
          WHERE k.rate_id = ? AND k.kota_id = ? AND k.kelas IS NULL
          ORDER BY r.range_awal_kg`,
        [jual.id, k.kotaTujuanId],
      )
    : [];

  const surchargePersen =
    jenis == null
      ? undefined
      : await satu(
          conn,
          'SELECT surcharge_persen, biaya_lain FROM maskapai_surcharge_specific WHERE maskapai_id = ? AND jenis_specific_cargo_id = ?',
          [k.maskapaiId, jenis],
        );
  // Diskon per maskapai yang berlaku pada tanggal TT; tanggal kosong = berlaku selalu.
  // Di luar periode tidak ada baris yang cocok, diskonnya 0 (tidak jatuh ke diskon umum).
  const diskonMaskapai =
    k.konsumenId == null
      ? undefined
      : await satu(
          conn,
          `SELECT diskon_persen, berlaku_dari, berlaku_sampai, keterangan_mou
             FROM konsumen_maskapai_diskon
            WHERE konsumen_id = ? AND maskapai_id = ?
              AND (berlaku_dari IS NULL OR berlaku_dari <= ?)
              AND (berlaku_sampai IS NULL OR berlaku_sampai >= ?)
            ORDER BY berlaku_dari DESC LIMIT 1`,
          [k.konsumenId, k.maskapaiId, k.tanggal, k.tanggal],
        );
  const surchargeKota =
    jenis == null || !jual
      ? undefined
      : await satu(
          conn,
          `SELECT harga_jual_minim, harga_jual_normal, harga_pokok_minim, harga_pokok_normal
             FROM rate_maskapai_jual_surcharge WHERE rate_id = ? AND jenis_specific_cargo_id = ? AND kota_id = ?`,
          [jual.id, jenis, k.kotaTujuanId],
        );

  const charge = pokok
    ? await semua(
        conn,
        `SELECT c.jenis, c.perhitungan_berat, c.biaya_outgoing,
                EXISTS (SELECT 1 FROM rate_maskapai_pokok_charge_kota ck
                         WHERE ck.charge_id = c.id AND ck.kota_id = ?) AS dikenakan
           FROM rate_maskapai_pokok_charge c WHERE c.rate_id = ?`,
        [k.kotaTujuanId, pokok.id],
      )
    : [];
  const ambilCharge = (kode: 'CHC' | 'THC' | 'MY', perluKota: boolean) => {
    const c = charge.find((x) => x.jenis === kode);
    if (!c || (perluKota && !Number(c.dikenakan))) return null;
    return { perhitungan: c.perhitungan_berat as PerhitunganBerat, tarif: c.biaya_outgoing };
  };

  const ra = await satu(conn, 'SELECT general_per_kg, heavy_batas_kg, heavy_per_kg FROM rate_ra_jual WHERE port_id = ?', [
    k.portId,
  ]);
  const raSpecific =
    jenis == null
      ? undefined
      : await satu(
          conn,
          'SELECT harga_jual_per_kg FROM rate_ra_jual_specific WHERE port_id = ? AND jenis_specific_cargo_id = ?',
          [k.portId, jenis],
        );

  const wh = await satu(
    conn,
    'SELECT pokok_biaya_admin, pokok_per_kg, pokok_pjkp2u_per_kg, jual_umum_per_kg FROM rate_outgoing_wh WHERE port_id = ?',
    [k.portId],
  );
  const whSurcharge =
    jenis == null
      ? undefined
      : await satu(
          conn,
          'SELECT surcharge_persen FROM rate_outgoing_wh_surcharge WHERE port_id = ? AND jenis_specific_cargo_id = ?',
          [k.portId, jenis],
        );
  const handlingJual = await satu(
    conn,
    `SELECT h.biaya_umum, hk.handling_per_kg AS per_kota
       FROM rate_outgoing_wh_handling_jual h
       LEFT JOIN rate_outgoing_wh_handling_jual_kota hk ON hk.handling_jual_id = h.id AND hk.kota_id = ?
      WHERE h.port_id = ? AND h.maskapai_id = ?`,
    [k.kotaTujuanId, k.portId, k.maskapaiId],
  );
  const handlingPokokMaskapai = await satu(
    conn,
    'SELECT handling_per_kg FROM rate_outgoing_wh_handling_pokok_maskapai WHERE port_id = ? AND maskapai_id = ?',
    [k.portId, k.maskapaiId],
  );
  const handlingPokok =
    handlingPokokMaskapai ??
    (await satu(
      conn,
      'SELECT handling_per_kg FROM rate_outgoing_wh_handling_pokok WHERE port_id = ? AND group_maskapai_id = ?',
      [k.portId, group],
    ));
  const khusus =
    k.konsumenId == null
      ? undefined
      : await satu(
          conn,
          `SELECT j.biaya_wh_per_kg, a.biaya_admin
             FROM rate_outgoing_wh_jual_khusus j
             LEFT JOIN rate_outgoing_wh_jual_khusus_admin a ON a.jual_khusus_id = j.id AND a.group_maskapai_id = ?
            WHERE j.port_id = ? AND j.konsumen_id = ?`,
          [group, k.portId, k.konsumenId],
        );

  return {
    tipeHitung: Number(m.tipe_hitung_smu_per_kg),
    divisorVolume: Number(m.divisor_berat_volume),
    pembulatan: m.pembulatan_berat_volume as Pembulatan | null,
    beratMinimKg: m.berat_minim_kg,
    kenaHargaMinim: konsumen ? Boolean(konsumen.kena_harga_minim_outgoing) : true,
    smu: smu.map((s) => ({
      ...(s.range_awal_kg == null ? {} : { awalKg: s.range_awal_kg, akhirKg: s.range_akhir_kg }),
      jual: s.harga_jual_allin,
      pokok: yangTerisi(vendor?.harga_pokok, s.harga_pokok, pokokKota?.harga_pokok),
      minimum: s.harga_minimum,
    })),
    dok: {
      jual: jual?.harga_jual_dok ?? '0',
      pokok: yangTerisi(vendor?.harga_pokok_dok, jual?.harga_pokok_dok, pokok?.harga_pokok_dok),
    },
    surchargePersen: surchargePersen?.surcharge_persen ?? '0',
    surchargeBiayaLainPerKg: surchargePersen?.biaya_lain ?? '0',
    diskonMaskapai: diskonMaskapai
      ? {
          persen: diskonMaskapai.diskon_persen,
          berlakuDari: diskonMaskapai.berlaku_dari ?? null,
          berlakuSampai: diskonMaskapai.berlaku_sampai ?? null,
          keteranganMou: diskonMaskapai.keterangan_mou ?? null,
        }
      : null,
    surchargeKota: surchargeKota
      ? {
          jualMinim: surchargeKota.harga_jual_minim,
          jualNormal: surchargeKota.harga_jual_normal,
          pokokMinim: surchargeKota.harga_pokok_minim,
          pokokNormal: surchargeKota.harga_pokok_normal,
        }
      : null,
    ohc: ambilCharge('CHC', true),
    thc: ambilCharge('THC', true),
    my: ambilCharge('MY', false),
    fs: {
      beratMinimKg: m.fs_berat_minim_kg,
      jualMinim: jual?.fs_jual_tarif_minim ?? '0',
      jualDiatas: jual?.fs_jual_tarif_diatas ?? '0',
      pokokMinim: jual?.fs_pokok_tarif_minim ?? '0',
      pokokDiatas: jual?.fs_pokok_tarif_diatas ?? '0',
    },
    ra: {
      general: ra?.general_per_kg ?? '0',
      heavyBatasKg: ra?.heavy_batas_kg ?? '0',
      heavy: ra?.heavy_per_kg ?? '0',
      specific: raSpecific?.harga_jual_per_kg ?? null,
    },
    handling: handlingJual
      ? { jual: handlingJual.per_kota ?? handlingJual.biaya_umum, pokok: handlingPokok?.handling_per_kg ?? '0' }
      : null,
    jasa: khusus
      ? {
          jualPerKg: khusus.biaya_wh_per_kg,
          jualAdmin: khusus.biaya_admin ?? '0',
          pokokPerKg: wh?.pokok_per_kg ?? '0',
          pokokAdmin: wh?.pokok_biaya_admin ?? '0',
        }
      : null,
    pjkp2uPokokPerKg: wh?.pokok_pjkp2u_per_kg ?? '0',
    jasterPokokPerKg: wh?.pokok_per_kg ?? '0',
    surchargeWh: { persen: whSurcharge?.surcharge_persen ?? '0', jualUmumPerKg: wh?.jual_umum_per_kg ?? '0' },
    ppnKategori: (konsumen?.ppn_kategori as KategoriPpn | undefined) ?? 'BESARAN_TERTENTU',
  };
}

export type KonteksIncoming = { portId: number; konsumenId: number | null; jenisSpecificCargoId: number | null };

export async function cariTarifIncoming(conn: Conn, k: KonteksIncoming): Promise<LembarIncoming> {
  const wh = await satu(
    conn,
    `SELECT jual_biaya_admin, jual_per_kg, jual_tarif_berat_minim, pokok_biaya_print_smu,
            pokok_biaya_admin, pokok_per_kg, pokok_pjkp2u_per_kg
       FROM rate_incoming_wh WHERE port_id = ?`,
    [k.portId],
  );
  if (!wh) throw new GalatTarif('TARIF_TIDAK_ADA', 'Tarif Incoming Warehouse port ini belum diisi');
  const surcharge =
    k.jenisSpecificCargoId == null
      ? undefined
      : await satu(
          conn,
          'SELECT surcharge_persen FROM rate_incoming_wh_surcharge WHERE port_id = ? AND jenis_specific_cargo_id = ?',
          [k.portId, k.jenisSpecificCargoId],
        );
  const handling = await semua(
    conn,
    'SELECT group_maskapai_id, handling_per_kg FROM rate_incoming_wh_handling WHERE port_id = ?',
    [k.portId],
  );
  const handlingMaskapai = await semua(
    conn,
    'SELECT maskapai_id, handling_per_kg FROM rate_incoming_wh_handling_maskapai WHERE port_id = ?',
    [k.portId],
  );
  const konsumen =
    k.konsumenId == null
      ? undefined
      : await satu(
          conn,
          'SELECT disk_admin_wh_incoming, disk_wh_per_kg_incoming, ppn_kategori FROM konsumen WHERE id = ?',
          [k.konsumenId],
        );

  return {
    jualAdmin: wh.jual_biaya_admin,
    jualPerKg: wh.jual_per_kg,
    jualTarifBeratMinim: wh.jual_tarif_berat_minim,
    pokokPrintSmu: wh.pokok_biaya_print_smu,
    surchargeWhPersen: surcharge?.surcharge_persen ?? '0',
    handlingPerKg: Object.fromEntries(handling.map((h) => [h.group_maskapai_id, h.handling_per_kg])),
    handlingMaskapaiPerKg: Object.fromEntries(handlingMaskapai.map((h) => [h.maskapai_id, h.handling_per_kg])),
    diskonAdmin: konsumen?.disk_admin_wh_incoming ?? '0',
    diskonPerKg: konsumen?.disk_wh_per_kg_incoming ?? '0',
    ppnKategori: (konsumen?.ppn_kategori as KategoriPpn | undefined) ?? 'BESARAN_TERTENTU',
    pokokAdmin: wh.pokok_biaya_admin,
    pokokPerKg: wh.pokok_per_kg,
    pokokPjkp2uPerKg: wh.pokok_pjkp2u_per_kg,
  };
}

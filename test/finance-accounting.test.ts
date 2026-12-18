import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, PoolConnection, ResultSetHeader } from 'mysql2/promise';
import { periksa as periksaAccounting } from '../src/services/aturanAccounting';
import { periksa as periksaFinance } from '../src/services/aturanFinance';
import { type Api, startApp } from './helpers';

// Aturan Finance & Accounting (aturanFinance.ts / aturanAccounting.ts).
//
// Kenapa diuji langsung, bukan lewat API: semua tabel transaksi Finance/
// Accounting (pembayaran_tunai, penagihan+anak, pembayaran+anak, deposit,
// checklist_*, periode_akuntansi, jurnal+detail, rekonsiliasi_bank+detail)
// berstatus readOnly:true di src/config/resources.js, dan
// src/routes/resources.js menjawab POST/PUT/PATCH/DELETE ke endpoint-nya
// dengan 405 METHOD_NOT_ALLOWED ("penulisannya lewat service khusus").
// Service khusus Finance/Accounting itu belum ada, jadi hook periksa di
// crudService.js saat ini TIDAK terjangkau lewat API untuk tabel-tabel
// readOnly tersebut — test lama yang POST ke /api/v1/penagihan,
// /pembayaran, /deposit, /jurnal mengharapkan 201/422 pasti gagal 405
// (itulah penyebab CI merah setelah commit aturan ini ter-push).
//
// Jadi di sini aturan diuji langsung sebagai library untuk service khusus
// yang akan dibangun: master data dibuat lewat API (port/konsumen/akun/
// default-akun-kas-bank/group-maskapai/maskapai memang writable), baris
// transaksi dimasukkan langsung via pool.query INSERT ke database _test,
// lalu periksa(conn, tabel, id) dipanggil dengan koneksi dari
// pool.getConnection() dan penolakan ApiError 422 per field-nya di-assert.
// Jurnal lewat layanan jurnal.ts tetap diuji di jurnal.test.ts.
//
// Catatan isolasi: baris hasil INSERT langsung tidak dibatalkan transaksi
// apa pun (beda dengan jalur CRUD yang rollback saat periksa melempar),
// jadi baris yang "ditolak" tetap tersimpan. Karena itu tiap skenario
// saldo deposit memakai konsumen terpisah agar sisa saldo antar-test
// tidak saling mengganggu.

let api: Api;
let pool: Pool;
let conn: PoolConnection;
let adminPortId: number;
let portLainId: number;
let konsumenId: number;
let konsumenLainId: number;
let maskapaiId: number;
let akunKasId: number;
let akunPendapatanId: number;

const TGL = '2026-12-18';

async function buat(url: string, body: object) {
  const res = await api.post(url).send(body);
  assert.equal(res.status, 201, `${url} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

async function sisip(sql: string, params: unknown[] = []) {
  const [r] = await pool.query<ResultSetHeader>(sql, params);
  return r.insertId;
}

// periksa harus melempar ApiError 422 VALIDATION_ERROR (bentuk tolak() di
// aturanMaster.ts) dengan details[0].field persis field yang diharapkan.
async function ditolak(periksa: () => Promise<void>, field: string) {
  await assert.rejects(periksa, (e: unknown) => {
    const err = e as { status: number; code: string; details: { field: string; message: string }[] };
    assert.equal(err.status, 422, JSON.stringify(err));
    assert.equal(err.code, 'VALIDATION_ERROR', JSON.stringify(err));
    assert.equal(err.details[0].field, field, JSON.stringify(err.details));
    return true;
  });
}

async function sah(periksa: () => Promise<void>) {
  await assert.doesNotReject(periksa);
}

type Pihak = { konsumenId?: number; maskapaiId?: number };

async function buatPenagihan(no: string, jenis: string, pihak: Pihak = {}, total = '100000') {
  return sisip(
    `INSERT INTO penagihan (no_penagihan, port_id, jenis, tgl_penagihan, konsumen_id, maskapai_id, total)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [no, adminPortId, jenis, TGL, pihak.konsumenId ?? null, pihak.maskapaiId ?? null, total]);
}

async function buatDeposit(
  no: string, jenis: string, tipe: string, jumlah: string, pihak: Pihak = {}, isPending = false,
) {
  return sisip(
    `INSERT INTO deposit (no_bukti, port_id, jenis, tipe, tgl_deposit, konsumen_id, maskapai_id, jumlah, is_pending)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [no, adminPortId, jenis, tipe, TGL, pihak.konsumenId ?? null, pihak.maskapaiId ?? null,
      jumlah, isPending ? 1 : 0]);
}

async function buatJurnal(
  no: string, tipe: string, debit: string, kredit: string,
  opsi: { akunKasBankId?: number; arah?: string; isVoid?: boolean } = {},
) {
  const id = await sisip(
    `INSERT INTO jurnal (no_jurnal, port_id, tipe, tgl_transaksi, akun_kas_bank_id, arah, is_void)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [no, adminPortId, tipe, TGL, opsi.akunKasBankId ?? null, opsi.arah ?? null, opsi.isVoid ? 1 : 0]);
  await sisip(
    `INSERT INTO jurnal_detail (jurnal_id, line_no, akun_id, port_id, tgl_transaksi, debit, kredit)
     VALUES (?, 1, ?, ?, ?, ?, 0), (?, 2, ?, ?, ?, 0, ?)`,
    [id, akunKasId, adminPortId, TGL, debit, id, akunPendapatanId, adminPortId, TGL, kredit]);
  return id;
}

before(async () => {
  ({ pool, api, adminPortId } = await startApp());
  conn = await pool.getConnection();
  portLainId = (await buat('/api/v1/port', {
    inisial: 'FN01', kategori: 'CENTER', nama: 'PORT FINANCE LAIN', head_office_id: adminPortId,
  })).id;
  konsumenId = (await buat('/api/v1/konsumen', { port_id: adminPortId, nama: 'KONSUMEN FINANCE' })).id;
  konsumenLainId = (await buat('/api/v1/konsumen', { port_id: portLainId, nama: 'KONSUMEN PORT LAIN' })).id;
  akunKasId = (await buat('/api/v1/akun', { no_akun: '1.81', nama: 'KAS FINANCE', tipe_akun: 1 })).id;
  akunPendapatanId = (await buat('/api/v1/akun', { no_akun: '4.81', nama: 'PENDAPATAN FINANCE', tipe_akun: 4 })).id;
  await buat('/api/v1/default-akun-kas-bank', { port_id: adminPortId, jenis: 'KAS', akun_id: akunKasId });
  const groupMaskapaiId = (await buat('/api/v1/group-maskapai', { kode: 'MG-F81', nama: 'GROUP FINANCE' })).id;
  maskapaiId = (await buat('/api/v1/maskapai', {
    kode: 'MP-F81', port_id: adminPortId, group_maskapai_id: groupMaskapaiId, nama: 'MASKAPAI FINANCE',
    ketentuan: [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }],
  })).id;
});

after(async () => {
  conn.release();
  await pool.end();
});

describe('aturan Finance', () => {
  test('penagihan piutang tanpa konsumen ditolak 422 per field', async () => {
    const id = await buatPenagihan('TG-TES-001', 'PIUTANG_OUTGOING');
    await ditolak(() => periksaFinance(conn, 'penagihan', id), 'konsumen_id');
  });

  test('penagihan dengan konsumen port lain ditolak 422', async () => {
    const id = await buatPenagihan('TG-TES-002', 'PIUTANG_OUTGOING', { konsumenId: konsumenLainId });
    await ditolak(() => periksaFinance(conn, 'penagihan', id), 'konsumen_id');
  });

  test('penagihan sah lolos periksa, pembayaran melebihi total ditolak', async () => {
    const penagihanId = await buatPenagihan('TG-TES-003', 'PIUTANG_OUTGOING', { konsumenId });
    await sah(() => periksaFinance(conn, 'penagihan', penagihanId));
    const pembayaranId = await sisip(
      `INSERT INTO pembayaran (no_pembayaran, port_id, jenis, tgl_pembayaran, konsumen_id, total, grand_total)
       VALUES (?, ?, 'PIUTANG', ?, ?, '150000', '150000')`,
      ['BY-TES-001', adminPortId, TGL, konsumenId]);
    await sisip(
      `INSERT INTO pembayaran_detail (pembayaran_id, penagihan_id, nilai_penagihan, nilai_pembayaran, penyesuaian)
       VALUES (?, ?, '100000', '150000', '0')`,
      [pembayaranId, penagihanId]);
    await ditolak(() => periksaFinance(conn, 'pembayaran', pembayaranId), 'detail');
  });

  test('pemakaian deposit melebihi saldo ditolak', async () => {
    // Konsumen terpisah: baris pemakaian yang ditolak tetap tersimpan dan
    // ikut mengurangi sisa saldo konsumen ini pada pemeriksaan berikutnya.
    const konsumenDepositId = (await buat('/api/v1/konsumen', {
      port_id: adminPortId, nama: 'KONSUMEN DEPOSIT',
    })).id;
    const masukId = await buatDeposit('DP-TES-001', 'KONSUMEN', 'DEPOSIT', '50000', { konsumenId: konsumenDepositId });
    await sah(() => periksaFinance(conn, 'deposit', masukId));
    const pakaiId = await buatDeposit(
      'DP-TES-002', 'KONSUMEN', 'PEMAKAIAN_OUTGOING', '60000', { konsumenId: konsumenDepositId });
    await ditolak(() => periksaFinance(conn, 'deposit', pakaiId), 'jumlah');
  });

  test('penagihan hutang loading tanpa maskapai ditolak, dengan maskapai lolos periksa', async () => {
    const tanpaId = await buatPenagihan('TG-TES-004', 'HUTANG_LOADING');
    await ditolak(() => periksaFinance(conn, 'penagihan', tanpaId), 'maskapai_id');
    const sahId = await buatPenagihan('TG-TES-005', 'HUTANG_LOADING', { maskapaiId });
    await sah(() => periksaFinance(conn, 'penagihan', sahId));
  });

  test('deposit warehouse berpihak ditolak per field, tanpa pihak lolos periksa', async () => {
    const resKonsumenId = await buatDeposit('DP-TES-010', 'WAREHOUSE', 'DEPOSIT', '50000', { konsumenId });
    await ditolak(() => periksaFinance(conn, 'deposit', resKonsumenId), 'konsumen_id');
    const resMaskapaiId = await buatDeposit('DP-TES-011', 'WAREHOUSE', 'DEPOSIT', '50000', { maskapaiId });
    await ditolak(() => periksaFinance(conn, 'deposit', resMaskapaiId), 'maskapai_id');
    const sahId = await buatDeposit('DP-TES-012', 'WAREHOUSE', 'DEPOSIT', '50000');
    await sah(() => periksaFinance(conn, 'deposit', sahId));
  });

  test('koreksi deposit negatif sah, koreksi membuat saldo negatif ditolak', async () => {
    const konsumenKoreksiId = (await buat('/api/v1/konsumen', {
      port_id: adminPortId, nama: 'KONSUMEN KOREKSI',
    })).id;
    const pihak = { konsumenId: konsumenKoreksiId };
    const masukId = await buatDeposit('DP-TES-020', 'KONSUMEN', 'DEPOSIT', '50000', pihak);
    await sah(() => periksaFinance(conn, 'deposit', masukId));
    const koreksiId = await buatDeposit('DP-TES-021', 'KONSUMEN', 'KOREKSI', '-20000', pihak);
    await sah(() => periksaFinance(conn, 'deposit', koreksiId));
    // Sisa saldo sekarang 30000; koreksi -40000 membuatnya negatif.
    // Baris ini tetap tersimpan setelah ditolak, tetapi pemeriksaan
    // koreksi nol di bawah menolak di cek jumlah === 0 sebelum cek saldo,
    // jadi urutan ini aman.
    const berlebihId = await buatDeposit('DP-TES-022', 'KONSUMEN', 'KOREKSI', '-40000', pihak);
    await ditolak(() => periksaFinance(conn, 'deposit', berlebihId), 'jumlah');
    const nolId = await buatDeposit('DP-TES-023', 'KONSUMEN', 'KOREKSI', '0', pihak);
    await ditolak(() => periksaFinance(conn, 'deposit', nolId), 'jumlah');
  });

  test('pemakaian deposit pending tidak diblokir dan tidak memblokir pemakaian sah berikutnya', async () => {
    const konsumenPendingId = (await buat('/api/v1/konsumen', {
      port_id: adminPortId, nama: 'KONSUMEN PENDING',
    })).id;
    const pihak = { konsumenId: konsumenPendingId };
    const masukId = await buatDeposit('DP-TES-030', 'KONSUMEN', 'DEPOSIT', '50000', pihak);
    await sah(() => periksaFinance(conn, 'deposit', masukId));
    const pendingId = await buatDeposit('DP-TES-031', 'KONSUMEN', 'PEMAKAIAN_OUTGOING', '60000', pihak, true);
    await sah(() => periksaFinance(conn, 'deposit', pendingId));
    const pakaiId = await buatDeposit('DP-TES-032', 'KONSUMEN', 'PEMAKAIAN_OUTGOING', '40000', pihak);
    await sah(() => periksaFinance(conn, 'deposit', pakaiId));
  });
});

describe('aturan Accounting', () => {
  test('jurnal manual tidak seimbang ditolak 422', async () => {
    const id = await buatJurnal('JR-TES-001', 'UMUM', '100000', '90000');
    await ditolak(() => periksaAccounting(conn, 'jurnal', id), 'detail');
  });

  test('jurnal kas seimbang dengan akun kas terdaftar lolos periksa', async () => {
    const id = await buatJurnal('JR-TES-002', 'KAS', '100000', '100000', { akunKasBankId: akunKasId, arah: 'D' });
    await sah(() => periksaAccounting(conn, 'jurnal', id));
  });

  test('jurnal void tidak seimbang ditolak, void seimbang lolos periksa', async () => {
    const voidId = await buatJurnal('JR-TES-004', 'UMUM', '100000', '90000', { isVoid: true });
    await ditolak(() => periksaAccounting(conn, 'jurnal', voidId), 'detail');
    const sahId = await buatJurnal('JR-TES-005', 'UMUM', '100000', '100000', { isVoid: true });
    await sah(() => periksaAccounting(conn, 'jurnal', sahId));
  });

  test('jurnal kas tanpa akun kas/bank ditolak 422', async () => {
    const id = await buatJurnal('JR-TES-003', 'KAS', '100000', '100000');
    await ditolak(() => periksaAccounting(conn, 'jurnal', id), 'akun_kas_bank_id');
  });
});

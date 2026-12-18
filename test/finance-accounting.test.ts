import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool } from 'mysql2/promise';
import { type Api, startApp } from './helpers';

// Aturan Finance & Accounting (aturanFinance.ts / aturanAccounting.ts) yang
// menjaga jalur CRUD generik. Jurnal lewat layanan jurnal.ts sudah diuji di
// jurnal.test.ts; di sini yang diuji penolakan 422 per field lewat API.

let api: Api;
let pool: Pool;
let adminPortId: number;
let portLainId: number;
let konsumenId: number;
let konsumenLainId: number;
let maskapaiId: number;
let akunKasId: number;
let akunPendapatanId: number;
let penagihanId: number;

async function buat(url: string, body: object) {
  const res = await api.post(url).send(body);
  assert.equal(res.status, 201, `${url} ${JSON.stringify(res.body)}`);
  return res.body.data;
}

before(async () => {
  ({ pool, api, adminPortId } = await startApp());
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
  await pool.end();
});

describe('aturan Finance', () => {
  test('penagihan piutang tanpa konsumen ditolak 422 per field', async () => {
    const res = await api.post('/api/v1/penagihan').send({
      no_penagihan: 'TG-TES-001', port_id: adminPortId, jenis: 'PIUTANG_OUTGOING',
      tgl_penagihan: '2026-12-18', total: '100000',
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'konsumen_id');
  });

  test('penagihan dengan konsumen port lain ditolak 422', async () => {
    const res = await api.post('/api/v1/penagihan').send({
      no_penagihan: 'TG-TES-002', port_id: adminPortId, jenis: 'PIUTANG_OUTGOING',
      tgl_penagihan: '2026-12-18', konsumen_id: konsumenLainId, total: '100000',
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'konsumen_id');
  });

  test('penagihan sah tersimpan, pembayaran melebihi total ditolak', async () => {
    penagihanId = (await buat('/api/v1/penagihan', {
      no_penagihan: 'TG-TES-003', port_id: adminPortId, jenis: 'PIUTANG_OUTGOING',
      tgl_penagihan: '2026-12-18', konsumen_id: konsumenId, total: '100000',
    })).id;
    const res = await api.post('/api/v1/pembayaran').send({
      no_pembayaran: 'BY-TES-001', port_id: adminPortId, jenis: 'PIUTANG',
      tgl_pembayaran: '2026-12-18', konsumen_id: konsumenId, total: '150000', grand_total: '150000',
      detail: [{ penagihan_id: penagihanId, nilai_penagihan: '100000', nilai_pembayaran: '150000', penyesuaian: '0' }],
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'detail');
  });

  test('pemakaian deposit melebihi saldo ditolak', async () => {
    await buat('/api/v1/deposit', {
      no_bukti: 'DP-TES-001', port_id: adminPortId, jenis: 'KONSUMEN', tipe: 'DEPOSIT',
      tgl_deposit: '2026-12-18', konsumen_id: konsumenId, jumlah: '50000',
    });
    const res = await api.post('/api/v1/deposit').send({
      no_bukti: 'DP-TES-002', port_id: adminPortId, jenis: 'KONSUMEN', tipe: 'PEMAKAIAN_OUTGOING',
      tgl_deposit: '2026-12-18', konsumen_id: konsumenId, jumlah: '60000',
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'jumlah');
  });

  test('penagihan hutang loading tanpa maskapai ditolak, dengan maskapai tersimpan', async () => {
    const res = await api.post('/api/v1/penagihan').send({
      no_penagihan: 'TG-TES-004', port_id: adminPortId, jenis: 'HUTANG_LOADING',
      tgl_penagihan: '2026-12-18', total: '100000',
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'maskapai_id');
    await buat('/api/v1/penagihan', {
      no_penagihan: 'TG-TES-005', port_id: adminPortId, jenis: 'HUTANG_LOADING',
      tgl_penagihan: '2026-12-18', maskapai_id: maskapaiId, total: '100000',
    });
  });

  test('deposit warehouse berpihak ditolak per field, tanpa pihak tersimpan', async () => {
    const dasar = {
      port_id: adminPortId, jenis: 'WAREHOUSE', tipe: 'DEPOSIT',
      tgl_deposit: '2026-12-18', jumlah: '50000',
    };
    const resKonsumen = await api.post('/api/v1/deposit')
      .send({ ...dasar, no_bukti: 'DP-TES-010', konsumen_id: konsumenId });
    assert.equal(resKonsumen.status, 422, JSON.stringify(resKonsumen.body));
    assert.equal(resKonsumen.body.error.details[0].field, 'konsumen_id');
    const resMaskapai = await api.post('/api/v1/deposit')
      .send({ ...dasar, no_bukti: 'DP-TES-011', maskapai_id: maskapaiId });
    assert.equal(resMaskapai.status, 422, JSON.stringify(resMaskapai.body));
    assert.equal(resMaskapai.body.error.details[0].field, 'maskapai_id');
    await buat('/api/v1/deposit', { ...dasar, no_bukti: 'DP-TES-012' });
  });

  test('koreksi deposit negatif sah, koreksi membuat saldo negatif ditolak', async () => {
    const konsumenKoreksiId = (await buat('/api/v1/konsumen', {
      port_id: adminPortId, nama: 'KONSUMEN KOREKSI',
    })).id;
    const dasar = {
      port_id: adminPortId, jenis: 'KONSUMEN', tgl_deposit: '2026-12-18',
      konsumen_id: konsumenKoreksiId,
    };
    await buat('/api/v1/deposit', { ...dasar, no_bukti: 'DP-TES-020', tipe: 'DEPOSIT', jumlah: '50000' });
    await buat('/api/v1/deposit', { ...dasar, no_bukti: 'DP-TES-021', tipe: 'KOREKSI', jumlah: '-20000' });
    const res = await api.post('/api/v1/deposit')
      .send({ ...dasar, no_bukti: 'DP-TES-022', tipe: 'KOREKSI', jumlah: '-40000' });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'jumlah');
    const resNol = await api.post('/api/v1/deposit')
      .send({ ...dasar, no_bukti: 'DP-TES-023', tipe: 'KOREKSI', jumlah: '0' });
    assert.equal(resNol.status, 422, JSON.stringify(resNol.body));
    assert.equal(resNol.body.error.details[0].field, 'jumlah');
  });

  test('pemakaian deposit pending tidak diblokir dan tidak memblokir pemakaian sah berikutnya', async () => {
    const konsumenPendingId = (await buat('/api/v1/konsumen', {
      port_id: adminPortId, nama: 'KONSUMEN PENDING',
    })).id;
    const dasar = {
      port_id: adminPortId, jenis: 'KONSUMEN', tgl_deposit: '2026-12-18',
      konsumen_id: konsumenPendingId,
    };
    await buat('/api/v1/deposit', { ...dasar, no_bukti: 'DP-TES-030', tipe: 'DEPOSIT', jumlah: '50000' });
    await buat('/api/v1/deposit', {
      ...dasar, no_bukti: 'DP-TES-031', tipe: 'PEMAKAIAN_OUTGOING', jumlah: '60000', is_pending: true,
    });
    await buat('/api/v1/deposit', {
      ...dasar, no_bukti: 'DP-TES-032', tipe: 'PEMAKAIAN_OUTGOING', jumlah: '40000',
    });
  });
});

describe('aturan Accounting', () => {
  const baris = (debit: string, kredit: string) => ([
    { line_no: 1, akun_id: akunKasId, port_id: adminPortId, tgl_transaksi: '2026-12-18', debit, kredit: '0' },
    { line_no: 2, akun_id: akunPendapatanId, port_id: adminPortId, tgl_transaksi: '2026-12-18', debit: '0', kredit },
  ]);

  test('jurnal manual tidak seimbang ditolak 422', async () => {
    const res = await api.post('/api/v1/jurnal').send({
      no_jurnal: 'JR-TES-001', port_id: adminPortId, tipe: 'UMUM', tgl_transaksi: '2026-12-18',
      detail: baris('100000', '90000'),
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'detail');
  });

  test('jurnal kas seimbang dengan akun kas terdaftar tersimpan', async () => {
    const res = await api.post('/api/v1/jurnal').send({
      no_jurnal: 'JR-TES-002', port_id: adminPortId, tipe: 'KAS', tgl_transaksi: '2026-12-18',
      akun_kas_bank_id: akunKasId, arah: 'D', detail: baris('100000', '100000'),
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
  });

  test('jurnal void tidak seimbang ditolak, void seimbang tersimpan', async () => {
    const res = await api.post('/api/v1/jurnal').send({
      no_jurnal: 'JR-TES-004', port_id: adminPortId, tipe: 'UMUM', tgl_transaksi: '2026-12-18',
      is_void: true, detail: baris('100000', '90000'),
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'detail');
    const sah = await api.post('/api/v1/jurnal').send({
      no_jurnal: 'JR-TES-005', port_id: adminPortId, tipe: 'UMUM', tgl_transaksi: '2026-12-18',
      is_void: true, detail: baris('100000', '100000'),
    });
    assert.equal(sah.status, 201, JSON.stringify(sah.body));
  });

  test('jurnal kas tanpa akun kas/bank ditolak 422', async () => {
    const res = await api.post('/api/v1/jurnal').send({
      no_jurnal: 'JR-TES-003', port_id: adminPortId, tipe: 'KAS', tgl_transaksi: '2026-12-18',
      detail: baris('100000', '100000'),
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.equal(res.body.error.details[0].field, 'akun_kas_bank_id');
  });
});

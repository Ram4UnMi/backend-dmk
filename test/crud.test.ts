import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import { type Api, isRecentUtc, startApp } from './helpers';

let api: Api;
let pool: Pool;
let portId: number;
let adminPortId: number;
let groupMaskapaiId: number;

async function waitForIdempotencyKey(key: string) {
  for (let i = 0; i < 50; i++) {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT 1 FROM idempotency_keys WHERE idempotency_key = ?', [key]);
    if (rows.length) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`Idempotency-Key ${key} tidak tersimpan`);
}

before(async () => {
  ({ pool, api, adminPortId } = await startApp());
  const port = await api.post('/api/v1/port')
    .send({ kode: 'PR-T01', inisial: 'TST01', kategori: 'CENTER', nama: 'PORT UJI', head_office_id: adminPortId });
  portId = port.body.data.id;
  const group = await api.post('/api/v1/group-maskapai').send({ kode: 'MG-T01', nama: 'MASKAPAI UJI' });
  groupMaskapaiId = group.body.data.id;
});

after(async () => {
  await pool.end();
});

describe('dasar', () => {
  test('health check melaporkan database up', async () => {
    const res = await api.get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.database, 'up');
  });

  test('route tak dikenal dijawab 404', async () => {
    const res = await api.get('/api/v1/tidak-ada');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  test('koneksi database memakai UTC', async () => {
    const [[row]] = await pool.query<RowDataPacket[]>('SELECT @@session.time_zone AS tz');
    assert.equal(row.tz, '+00:00');
  });
});

describe('CRUD kota', () => {
  test('tambah, baca, ubah, cari, hapus', async () => {
    const created = await api.post('/api/v1/kota').send({ kode: 'TST1', nama: 'KOTA UJI' });
    assert.equal(created.status, 201);
    const id = created.body.data.id;
    assert.equal(typeof id, 'number');
    assert.ok(isRecentUtc(created.body.data.created_at), 'created_at harus tersimpan dalam UTC');

    const read = await api.get(`/api/v1/kota/${id}`);
    assert.equal(read.body.data.kode, 'TST1');

    const patched = await api.patch(`/api/v1/kota/${id}`).send({ nama: 'KOTA UJI BARU' });
    assert.equal(patched.body.data.nama, 'KOTA UJI BARU');

    const found = await api.get('/api/v1/kota').query({ q: 'UJI BARU' });
    assert.equal(found.body.meta.total, 1);

    const filtered = await api.get('/api/v1/kota').query({ kode__like: 'TST' });
    assert.equal(filtered.body.meta.total, 1);

    const removed = await api.delete(`/api/v1/kota/${id}`);
    assert.equal(removed.body.data.deleted, true);

    const gone = await api.get(`/api/v1/kota/${id}`);
    assert.equal(gone.status, 404);
  });

  test('field wajib yang kosong ditolak 422', async () => {
    const res = await api.post('/api/v1/kota').send({ nama: 'TANPA KODE' });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(res.body.error.details, [{ field: 'kode', message: 'wajib diisi' }]);
  });

  test('kode ganda ditolak 409', async () => {
    await api.post('/api/v1/kota').send({ kode: 'DUP1', nama: 'PERTAMA' });
    const res = await api.post('/api/v1/kota').send({ kode: 'DUP1', nama: 'KEDUA' });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'DUPLICATE_ENTRY');
  });

  test('limit halaman dibatasi 100', async () => {
    const res = await api.get('/api/v1/kota').query({ limit: 500 });
    assert.equal(res.body.meta.limit, 100);
  });
});

describe('validasi & relasi', () => {
  test('nilai di luar ENUM ditolak 422', async () => {
    const res = await api.post('/api/v1/port')
      .send({ kode: 'PR-X', inisial: 'X01', kategori: 'PUSAT', nama: 'X', head_office_id: adminPortId });
    assert.equal(res.status, 422);
  });

  test('foreign key yang tidak ada ditolak 422', async () => {
    const res = await api.post('/api/v1/area').send({ kode: 'AR-X', nama: 'X', kota_id: 999999 });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.code, 'FK_NOT_FOUND');
  });

  test('id primary key komposit yang tidak lengkap ditolak 422', async () => {
    const res = await api.get('/api/v1/role-permission/1');
    assert.equal(res.status, 422);
  });
});

describe('dokumen header-detail', () => {
  test('header dan detail tersimpan bersama', async () => {
    const res = await api.post('/api/v1/maskapai').send({
      kode: 'MP-T1', port_id: portId, group_maskapai_id: groupMaskapaiId, nama: 'KONTRAK UJI',
      ketentuan: [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }],
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.ketentuan.length, 2);
    assert.ok(res.body.data.ketentuan.every((k: { maskapai_id: number }) => k.maskapai_id === res.body.data.id));

    const read = await api.get(`/api/v1/maskapai/${res.body.data.id}`).query({ include: 'children' });
    assert.equal(read.body.data.ketentuan.length, 2);
  });

  test('detail yang tidak valid membatalkan header', async () => {
    const res = await api.post('/api/v1/maskapai').send({
      kode: 'MP-T2', port_id: portId, group_maskapai_id: groupMaskapaiId, nama: 'KONTRAK GAGAL',
      ketentuan: [{ jenis: 'SALAH' }],
    });
    assert.equal(res.status, 422);
    const list = await api.get('/api/v1/maskapai').query({ nama: 'KONTRAK GAGAL' });
    assert.equal(list.body.meta.total, 0);
  });
});

describe('data sensitif', () => {
  test('password_hash tidak pernah dikembalikan', async () => {
    const created = await api.post('/api/v1/pengguna').send({ username: 'uji', port_id: portId });
    assert.equal(created.status, 201);
    assert.equal('password_hash' in created.body.data.pengguna, false);

    const list = await api.get('/api/v1/app-user');
    assert.ok(list.body.data.every((u: object) => !('password_hash' in u)));
  });
});

describe('idempotency', () => {
  test('request ulang diputar ulang, body berbeda ditolak', async () => {
    const key = 'uji-idem-1';
    const first = await api.post('/api/v1/kota').set('Idempotency-Key', key).send({ kode: 'IDM1', nama: 'IDEM' });
    assert.equal(first.status, 201);
    await waitForIdempotencyKey(key);

    const replay = await api.post('/api/v1/kota').set('Idempotency-Key', key).send({ kode: 'IDM1', nama: 'IDEM' });
    assert.equal(replay.headers['idempotent-replay'], 'true');
    assert.equal(replay.body.data.id, first.body.data.id);

    const reused = await api.post('/api/v1/kota').set('Idempotency-Key', key).send({ kode: 'IDM2', nama: 'LAIN' });
    assert.equal(reused.status, 409);
    assert.equal(reused.body.error.code, 'IDEMPOTENCY_KEY_REUSED');
  });
});

describe('nomor dokumen', () => {
  test('tertutup sampai service dokumen pertama dibangun', async () => {
    const res = await api.post('/api/v1/document-counter/next').send({ port_id: portId, doc_type: 'TT', periode_key: '2026' });
    assert.equal(res.status, 403);
  });
});

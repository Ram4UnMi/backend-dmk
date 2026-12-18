import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import { type Api, isRecentUtc, startApp } from './helpers';

let api: Api;
let pool: Pool;
let portId: number;
let adminPortId: number;
let groupMaskapaiId: number;
let kotaId: number;

async function buatMaskapai(kode: string, ketentuan: object[] = [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }]) {
  const res = await api.post('/api/v1/maskapai')
    .send({ kode, port_id: portId, group_maskapai_id: groupMaskapaiId, nama: kode, ketentuan });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.data;
}

before(async () => {
  ({ pool, api, adminPortId } = await startApp());
  portId = (await api.post('/api/v1/port')
    .send({ kode: 'PR-C01', inisial: 'CEL01', kategori: 'CENTER', nama: 'PORT CELAH', head_office_id: adminPortId })).body.data.id;
  groupMaskapaiId = (await api.post('/api/v1/group-maskapai')
    .send({ kode: 'MG-C01', nama: 'GROUP CELAH' })).body.data.id;
  kotaId = (await api.post('/api/v1/kota').send({ kode: 'KC1', nama: 'KOTA CELAH' })).body.data.id;
});

after(async () => {
  await pool.end();
});

describe('S2 kolom yang diisi server', () => {
  test('created_at dari klien diabaikan', async () => {
    const res = await api.post('/api/v1/kota')
      .send({ kode: 'S2A', nama: 'S2A', created_at: '2000-01-01 00:00:00' });
    assert.equal(res.status, 201);
    assert.ok(isRecentUtc(res.body.data.created_at));
  });

  test('updated_at diisi server saat data diubah, nilai kiriman hanya dipakai sebagai versi', async () => {
    const created = await api.post('/api/v1/kota').send({ kode: 'S2B', nama: 'S2B' });
    const res = await api.patch(`/api/v1/kota/${created.body.data.id}`)
      .send({ nama: 'S2B UBAH', updated_at: created.body.data.updated_at });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.ok(res.body.data.updated_at && isRecentUtc(res.body.data.updated_at));
  });

  test('kolom keamanan app_user tidak bisa diisi klien', async () => {
    const res = await api.post('/api/v1/pengguna').send({
      username: 'celah', password_hash: 'x', port_id: portId, must_change_password: 0,
      failed_login_count: 99, locked_until: '2099-01-01 00:00:00', last_login_at: '2099-01-01 00:00:00',
    });
    assert.equal(res.status, 201);
    const u = res.body.data.pengguna;
    assert.equal(u.failed_login_count, 0);
    assert.equal(u.locked_until, null);
    assert.equal(u.last_login_at, null);
    assert.equal(u.must_change_password, true);
  });
});

describe('D1 dokumen transaksi baca-saja', () => {
  test('tulis lewat CRUD generik dijawab 405', async () => {
    const tries = [
      api.post('/api/v1/jurnal').send({}),
      api.put('/api/v1/tt-outgoing/1').send({ grand_total: 1 }),
      api.delete('/api/v1/deposit/1'),
      api.post('/api/v1/approval-request').send({}),
      api.post('/api/v1/app-user').send({}),
    ];
    for (const [i, res] of (await Promise.all(tries)).entries()) {
      assert.equal(res.status, 405, `percobaan ke-${i + 1}`);
      assert.equal(res.body.error.code, 'METHOD_NOT_ALLOWED');
    }
  });

  test('baca tetap jalan', async () => {
    assert.equal((await api.get('/api/v1/jurnal')).status, 200);
    const one = await api.get('/api/v1/jurnal/999');
    assert.equal(one.status, 404);
    assert.match(one.body.error.message, /jurnal/);
  });
});

describe('S4 anak diperbarui per baris', () => {
  test('baris yang membawa id diubah di tempat, anak lain yang tidak dikirim tidak tersentuh', async () => {
    const m = await buatMaskapai('MP-S4A', [{ jenis: 'DIRECT', max_koli_per_smu: 10 }, { jenis: 'TRANSIT' }]);
    const [direct, transit] = m.ketentuan;
    const khusus = await api.patch(`/api/v1/maskapai/${m.id}`)
      .send({ berat_minim_khusus: [{ kota_id: kotaId, berat_minim_kg: '5' }] });
    assert.equal(khusus.status, 200, JSON.stringify(khusus.body));

    const res = await api.patch(`/api/v1/maskapai/${m.id}`).send({ ketentuan: [
      { id: direct.id, jenis: 'DIRECT', max_koli_per_smu: 20 }, { id: transit.id, jenis: 'TRANSIT' }] });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.deepEqual(res.body.data.ketentuan.map((k: { id: number }) => k.id), [direct.id, transit.id]);
    assert.equal(res.body.data.ketentuan[0].max_koli_per_smu, 20);

    const baca = await api.get(`/api/v1/maskapai/${m.id}`).query({ include: 'children' });
    assert.equal(baca.body.data.berat_minim_khusus.length, 1);
    assert.equal(Number(baca.body.data.berat_minim_khusus[0].berat_minim_kg), 5);
  });

  test('baris tanpa id ditambah, baris yang tidak dikirim dihapus', async () => {
    const kotaB = (await api.post('/api/v1/kota').send({ kode: 'KC2', nama: 'KOTA CELAH 2' })).body.data.id;
    const m = await buatMaskapai('MP-S4B');
    const awal = await api.patch(`/api/v1/maskapai/${m.id}`)
      .send({ berat_minim_khusus: [{ kota_id: kotaId, berat_minim_kg: '5' }] });
    const a = awal.body.data.berat_minim_khusus[0].id;

    const added = await api.patch(`/api/v1/maskapai/${m.id}`)
      .send({ berat_minim_khusus: [{ id: a, kota_id: kotaId }, { kota_id: kotaB, berat_minim_kg: '7' }] });
    assert.equal(added.body.data.berat_minim_khusus.length, 2);
    assert.ok(added.body.data.berat_minim_khusus.some((k: { id: number }) => k.id === a));
    const b = added.body.data.berat_minim_khusus.find((k: { kota_id: number }) => k.kota_id === kotaB).id;

    const removed = await api.patch(`/api/v1/maskapai/${m.id}`)
      .send({ berat_minim_khusus: [{ id: b, kota_id: kotaB }] });
    assert.deepEqual(removed.body.data.berat_minim_khusus.map((k: { id: number }) => k.id), [b]);
  });

  test('id anak milik dokumen lain ditolak', async () => {
    const a = await buatMaskapai('MP-S4C');
    const b = await buatMaskapai('MP-S4D');
    const res = await api.patch(`/api/v1/maskapai/${a.id}`)
      .send({ ketentuan: [{ id: b.ketentuan[0].id, jenis: 'TRANSIT' }] });
    assert.equal(res.status, 422);
    const milikB = await api.get(`/api/v1/maskapai/${b.id}`).query({ include: 'children' });
    assert.equal(milikB.body.data.ketentuan.find((k: { id: number }) => k.id === b.ketentuan[0].id).jenis, 'DIRECT');
  });

  test('anak ber-PK komposit diperbarui sesuai kuncinya', async () => {
    const g2 = (await api.post('/api/v1/group-maskapai').send({ kode: 'MG-C02', nama: 'GROUP KEDUA' })).body.data.id;
    const rate = await api.post('/api/v1/rate-incoming-wh')
      .send({ port_id: portId, handling: [{ group_maskapai_id: groupMaskapaiId, handling_per_kg: '100' }] });
    assert.equal(rate.status, 201, JSON.stringify(rate.body));

    const res = await api.patch(`/api/v1/rate-incoming-wh/${portId}`).send({
      handling: [
        { group_maskapai_id: groupMaskapaiId, handling_per_kg: '150' },
        { group_maskapai_id: g2, handling_per_kg: '200' },
      ],
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const tarif = Object.fromEntries(res.body.data.handling
      .map((x: { group_maskapai_id: number; handling_per_kg: string }) => [x.group_maskapai_id, Number(x.handling_per_kg)]));
    assert.deepEqual(tarif, { [groupMaskapaiId]: 150, [g2]: 200 });
  });
});

describe('S5 Idempotency-Key untuk request serentak', () => {
  test('dua request serentak dengan key sama hanya tersimpan sekali', async () => {
    const kirim = () => api.post('/api/v1/kota').set('Idempotency-Key', 'serentak-1').send({ kode: 'S5A', nama: 'SERENTAK' });
    const hasil = await Promise.all([kirim(), kirim()]);
    for (const res of hasil) {
      assert.ok([201, 409].includes(res.status), `status ${res.status}`);
      assert.notEqual(res.body.error?.code, 'DUPLICATE_ENTRY', 'request kedua tidak boleh ikut diproses');
    }
    const [rows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS n FROM kota WHERE kode = 'S5A'");
    assert.equal(Number(rows[0].n), 1);
  });
});

describe('S6 · S16 format error', () => {
  test('validasi dilaporkan per field', async () => {
    const res = await api.post('/api/v1/kota').send({});
    assert.deepEqual(res.body.error.details, [
      { field: 'kode', message: 'wajib diisi' },
      { field: 'nama', message: 'wajib diisi' },
    ]);
  });

  test('ENUM yang salah menyebut field-nya', async () => {
    const res = await api.post('/api/v1/port').send({ kode: 'PX', inisial: 'PX1', kategori: 'PUSAT', nama: 'X', head_office_id: adminPortId });
    assert.equal(res.body.error.details[0].field, 'kategori');
  });

  test('duplikat menyebut field tanpa membocorkan pesan SQL', async () => {
    await api.post('/api/v1/kota').send({ kode: 'DUPC', nama: 'A' });
    const res = await api.post('/api/v1/kota').send({ kode: 'DUPC', nama: 'B' });
    assert.equal(res.status, 409);
    assert.deepEqual(res.body.error.details, [{ field: 'kode', message: 'sudah dipakai' }]);
    assert.doesNotMatch(JSON.stringify(res.body), /Duplicate entry/i);
  });

  test('foreign key yang salah menyebut field tanpa membocorkan pesan SQL', async () => {
    const res = await api.post('/api/v1/area').send({ kode: 'ARC', nama: 'X', kota_id: 999999 });
    assert.equal(res.status, 422);
    assert.deepEqual(res.body.error.details, [{ field: 'kota_id', message: 'data yang dirujuk tidak ditemukan' }]);
    assert.doesNotMatch(JSON.stringify(res.body), /foreign key constraint/i);
  });
});

describe('S8 uang tanpa float', () => {
  test('nilai desimal besar tersimpan persis', async () => {
    const res = await api.post('/api/v1/konsumen')
      .send({ port_id: portId, nama: 'KONSUMEN S8', batas_max_piutang: '1234567890123456.7891' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.batas_max_piutang, '1234567890123456.7891');
  });

  test('format desimal yang salah ditolak per field', async () => {
    const res = await api.post('/api/v1/konsumen')
      .send({ port_id: portId, nama: 'X', batas_max_piutang: '12,5' });
    assert.equal(res.status, 422);
    assert.equal(res.body.error.details[0].field, 'batas_max_piutang');
  });

  test('saldo deposit dihitung persis', async () => {
    await pool.query(
      `INSERT INTO deposit (no_bukti, port_id, jenis, tipe, tgl_deposit, jumlah) VALUES
       ('S8-1', ?, 'KONSUMEN', 'DEPOSIT', '2026-12-10', 99999999999999.9999),
       ('S8-2', ?, 'KONSUMEN', 'PEMAKAIAN_OUTGOING', '2026-12-10', 0.0001)`, [portId, portId]);
    const res = await api.get('/api/v1/saldo/deposit').query({ port_id: portId });
    assert.equal(res.body.data.sisa_deposit, '99999999999999.9998');
  });
});

describe('S14 konfigurasi keamanan', () => {
  test('CORS hanya untuk origin yang diizinkan', async () => {
    const boleh = await api.get('/health').set('Origin', 'http://localhost:5173');
    assert.equal(boleh.headers['access-control-allow-origin'], 'http://localhost:5173');
    const asing = await api.get('/health').set('Origin', 'http://asing.example');
    assert.equal(asing.headers['access-control-allow-origin'], undefined);
  });
});

describe('G0 kolom sensitif bukan orakel', () => {
  test('filter, cari, dan urut password_hash diabaikan', async () => {
    const total = async (query: object) => {
      const res = await api.get('/api/v1/app-user').query(query);
      assert.equal(res.status, 200, JSON.stringify(res.body));
      return res.body.meta.total;
    };
    const semua = await total({});
    for (const kunci of ['password_hash__like', 'password_hash__gt', 'password_hash', 'q']) {
      assert.equal(await total({ [kunci]: 'scrypt$' }), await total({ [kunci]: 'zzzz' }), kunci);
    }
    assert.equal(await total({ password_hash__like: 'scrypt$' }), semua);

    const { default: resources } = await import('../src/config/resources.js');
    const { buildWhere, buildOrder } = await import('../src/utils/query.js');
    const appUser = resources.find((r) => r.table === 'app_user');
    const where = buildWhere(appUser, { password_hash: 'x', password_hash__like: 'x', password_hash__lt: 'x', q: 'x' });
    assert.doesNotMatch(where.where, /password_hash/);
    assert.doesNotMatch(buildOrder(appUser, { sort: 'password_hash' }), /password_hash/);
  });
});

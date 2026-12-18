import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import type { Express } from 'express';
import { SignJWT } from 'jose';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import { type Api, ADMIN, ORIGIN, authed, refreshCookie, startApp } from './helpers';

let app: Express;
let pool: Pool;
let api: Api;
let adminId: number;
let adminPortId: number;

const PASSWORD_KUAT = 'Kuat-Sekali-2026!';

async function hitung(sql: string, params: unknown[] = []) {
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return Number(rows[0].n);
}

function login(username: string, password: string) {
  return request(app).post('/api/v1/auth/login').send({ username, password });
}

function refresh(cookie: string | undefined, origin = ORIGIN) {
  const req = request(app).post('/api/v1/auth/refresh');
  if (cookie) req.set('Cookie', cookie);
  if (origin) req.set('Origin', origin);
  return req;
}

async function buatPengguna(username: string, roleId: number | null = null, extra: object = {}) {
  const dibuat = await api.post('/api/v1/pengguna').send({ username, port_id: adminPortId, role_id: roleId, ...extra });
  assert.equal(dibuat.status, 201, JSON.stringify(dibuat.body));
  const masuk = await login(username, dibuat.body.data.password_sementara);
  const sesi = authed(app, masuk.body.data.access_token);
  const ganti = await sesi.post('/api/v1/auth/ganti-password')
    .send({ password_lama: dibuat.body.data.password_sementara, password_baru: PASSWORD_KUAT });
  assert.equal(ganti.status, 200, JSON.stringify(ganti.body));
  return { id: dibuat.body.data.pengguna.id as number, sesi };
}

async function buatRole(kode: string, izin: Record<string, string[]> = {}) {
  const role = await api.post('/api/v1/app-role').send({ kode, nama: kode });
  assert.equal(role.status, 201, JSON.stringify(role.body));
  const atur = await api.put(`/api/v1/hak-akses/role/${role.body.data.id}`).send({ izin });
  assert.equal(atur.status, 200, JSON.stringify(atur.body));
  return role.body.data.id as number;
}

before(async () => {
  ({ app, pool, api, adminId, adminPortId } = await startApp());
});

after(async () => {
  await pool.end();
});

describe('3a data awal hak akses', () => {
  test('aksi dan menu termuat', async () => {
    assert.equal(await hitung('SELECT COUNT(*) AS n FROM aksi'), 17);
    assert.equal(await hitung('SELECT COUNT(*) AS n FROM menu'), 82);
    assert.equal(await hitung("SELECT COUNT(*) AS n FROM menu WHERE kode LIKE '%.%' AND parent_id IS NULL"), 0);
  });

  test('setiap menu daun punya aksi, grup tidak punya', async () => {
    const daunTanpaAksi = await hitung(`SELECT COUNT(*) AS n FROM menu m
      WHERE NOT EXISTS (SELECT 1 FROM menu c WHERE c.parent_id = m.id)
        AND NOT EXISTS (SELECT 1 FROM menu_aksi a WHERE a.menu_id = m.id)`);
    const grupDenganAksi = await hitung(`SELECT COUNT(*) AS n FROM menu m
      WHERE EXISTS (SELECT 1 FROM menu c WHERE c.parent_id = m.id)
        AND EXISTS (SELECT 1 FROM menu_aksi a WHERE a.menu_id = m.id)`);
    assert.equal(daunTanpaAksi, 0);
    assert.equal(grupDenganAksi, 0);
  });

  test('jurnal tidak punya aksi EDIT maupun DELETE', async () => {
    const n = await hitung(`SELECT COUNT(*) AS n FROM menu_aksi ma JOIN menu m ON m.id = ma.menu_id
      WHERE m.kode IN ('AC.KAS', 'AC.BANK', 'AC.JURNAL_UMUM') AND ma.aksi_kode IN ('EDIT', 'DELETE')`);
    assert.equal(n, 0);
  });

  test('role ADMIN memegang semua izin yang tersedia', async () => {
    const menuAksi = await hitung('SELECT COUNT(*) AS n FROM menu_aksi');
    const izinAdmin = await hitung(`SELECT COUNT(*) AS n FROM role_permission rp
      JOIN app_role r ON r.id = rp.role_id WHERE r.kode = 'ADMIN'`);
    assert.ok(menuAksi > 0);
    assert.equal(izinAdmin, menuAksi);
  });
});

describe('3a perubahan skema', () => {
  test('tabel internal tidak menjadi endpoint', async () => {
    assert.equal((await api.get('/api/v1/auth-refresh-token')).status, 404);
    assert.equal((await api.post('/api/v1/audit-log').send({})).status, 404);
  });

  test('port berzona waktu Asia/Jakarta secara bawaan dan menolak nilai lain', async () => {
    const res = await api.post('/api/v1/port').send({ kode: 'PR-Z1', inisial: 'ZON01', kategori: 'CENTER', nama: 'ZONA', head_office_id: adminPortId });
    assert.equal(res.body.data.zona_waktu, 'Asia/Jakarta');
    const wita = await api.patch(`/api/v1/port/${res.body.data.id}`).send({ zona_waktu: 'Asia/Makassar' });
    assert.equal(wita.body.data.zona_waktu, 'Asia/Makassar');
    const salah = await api.patch(`/api/v1/port/${res.body.data.id}`).send({ zona_waktu: 'WITA' });
    assert.equal(salah.status, 422);
    assert.equal(salah.body.error.details[0].field, 'zona_waktu');
  });

  test('kolom password_legacy sudah tidak ada', async () => {
    const n = await hitung(`SELECT COUNT(*) AS n FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'app_user' AND column_name = 'password_legacy'`);
    assert.equal(n, 0);
  });
});

describe('3b wajib login', () => {
  test('endpoint API tanpa token, dengan token rusak, atau token palsu ditolak 401', async () => {
    const tanpa = await request(app).get('/api/v1/kota');
    assert.equal(tanpa.status, 401);
    assert.equal(tanpa.body.error.code, 'UNAUTHENTICATED');
    assert.equal((await authed(app, 'bukan.token.jwt').get('/api/v1/kota')).status, 401);
    const palsu = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(String(adminId))
      .setIssuer('dmk-api').setExpirationTime('15m').sign(new TextEncoder().encode('kunci-lain-'.padEnd(48, 'z')));
    assert.equal((await authed(app, palsu).get('/api/v1/kota')).status, 401);
  });

  test('health check tidak butuh login', async () => {
    assert.equal((await request(app).get('/health')).status, 200);
  });
});

describe('3b login & sesi', () => {
  test('login berhasil memberi access token dan cookie refresh yang aman', async () => {
    const { id } = await buatPengguna('login.ok');
    const res = await login('login.ok', PASSWORD_KUAT);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.token_type, 'Bearer');
    assert.equal(res.body.data.expires_in, 900);
    assert.equal(res.body.data.user.username, 'login.ok');
    const raw = ([] as string[]).concat(res.headers['set-cookie']).find((c) => c.startsWith('dmk_refresh='))!;
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/api/v1/auth']) assert.match(raw, new RegExp(flag));
    const [rows] = await pool.query<RowDataPacket[]>('SELECT password_hash, last_login_at FROM app_user WHERE id = ?', [id]);
    assert.match(rows[0].password_hash, /^scrypt\$32768\$8\$3\$/);
    assert.ok(rows[0].last_login_at);
  });

  test('pesan gagal sama untuk password salah, username tak dikenal, dan akun nonaktif', async () => {
    const { id } = await buatPengguna('login.gagal');
    const salah = await login('login.gagal', 'Password-Salah-123');
    const asing = await login('tidak.ada', 'Password-Salah-123');
    await api.patch(`/api/v1/pengguna/${id}`).send({ is_aktif: false });
    const nonaktif = await login('login.gagal', PASSWORD_KUAT);
    for (const res of [salah, asing, nonaktif]) {
      assert.equal(res.status, 401);
      assert.deepEqual(res.body.error, salah.body.error);
    }
  });

  test('terkunci 15 menit setelah 5 kali gagal', async () => {
    const { id } = await buatPengguna('login.kunci');
    for (let i = 0; i < 5; i++) assert.equal((await login('login.kunci', 'Password-Salah-123')).status, 401);
    assert.equal((await login('login.kunci', PASSWORD_KUAT)).status, 401);
    assert.equal(await hitung('SELECT COUNT(*) AS n FROM app_user WHERE id = ? AND locked_until > NOW()', [id]), 1);

    await pool.query('UPDATE app_user SET locked_until = NOW() - INTERVAL 1 MINUTE WHERE id = ?', [id]);
    assert.equal((await login('login.kunci', PASSWORD_KUAT)).status, 200);
    assert.equal(await hitung('SELECT failed_login_count AS n FROM app_user WHERE id = ?', [id]), 0);
  });

  test('akun yang dinonaktifkan langsung kehilangan akses', async () => {
    const { id } = await buatPengguna('login.cabut');
    const masuk = await login('login.cabut', PASSWORD_KUAT);
    const user = authed(app, masuk.body.data.access_token);
    assert.equal((await user.get('/api/v1/auth/me')).status, 200);
    await api.patch(`/api/v1/pengguna/${id}`).send({ is_aktif: false });
    assert.equal((await user.get('/api/v1/auth/me')).status, 401);
    assert.equal((await refresh(refreshCookie(masuk))).status, 401);
  });

  test('refresh merotasi token; token lama yang dipakai ulang mencabut seluruh sesi', async () => {
    await buatPengguna('sesi.rotasi');
    const masuk = await login('sesi.rotasi', PASSWORD_KUAT);
    const c1 = refreshCookie(masuk);
    const r1 = await refresh(c1);
    assert.equal(r1.status, 200);
    const c2 = refreshCookie(r1);
    assert.ok(c2 && c2 !== c1);
    assert.ok(r1.body.data.access_token);

    const keluarga = `SELECT family_id FROM auth_refresh_token WHERE token_hash = SHA2(?, 256)`;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS token, COUNT(DISTINCT expires_at) AS batas FROM auth_refresh_token
        WHERE family_id = (${keluarga})`, [c1!.split('=')[1]]);
    assert.equal(Number(rows[0].token), 2);
    assert.equal(Number(rows[0].batas), 1, 'token hasil rotasi mewarisi batas 12 jam dari login');

    assert.equal((await refresh(c1)).status, 401);
    assert.equal((await refresh(c2)).status, 401);
  });

  test('refresh menolak origin asing atau tanpa origin', async () => {
    await buatPengguna('sesi.origin');
    const c = refreshCookie(await login('sesi.origin', PASSWORD_KUAT));
    assert.equal((await refresh(c, 'http://asing.example')).status, 403);
    assert.equal((await refresh(c, '')).status, 403);
    assert.equal((await refresh(c)).status, 200);
  });

  test('refresh ditolak setelah 60 menit tidak aktif atau 12 jam sejak login', async () => {
    const { id } = await buatPengguna('sesi.waktu');
    const idle = refreshCookie(await login('sesi.waktu', PASSWORD_KUAT));
    await pool.query('UPDATE auth_refresh_token SET created_at = NOW() - INTERVAL 61 MINUTE WHERE user_id = ?', [id]);
    assert.equal((await refresh(idle)).status, 401);

    const lama = refreshCookie(await login('sesi.waktu', PASSWORD_KUAT));
    await pool.query('UPDATE auth_refresh_token SET expires_at = NOW() - INTERVAL 1 SECOND WHERE user_id = ? AND revoked_at IS NULL', [id]);
    assert.equal((await refresh(lama)).status, 401);
  });

  test('logout mencabut sesi', async () => {
    await buatPengguna('sesi.logout');
    const c = refreshCookie(await login('sesi.logout', PASSWORD_KUAT));
    const keluar = await request(app).post('/api/v1/auth/logout').set('Cookie', c!).set('Origin', ORIGIN);
    assert.equal(keluar.status, 200);
    assert.match(([] as string[]).concat(keluar.headers['set-cookie']).join(';'), /dmk_refresh=;/);
    assert.equal((await refresh(c)).status, 401);
  });
});

describe('3b password & pengelolaan pengguna', () => {
  test('pengguna baru wajib mengganti password sementara', async () => {
    const dibuat = await api.post('/api/v1/pengguna').send({ username: 'baru.satu', port_id: adminPortId });
    assert.equal(dibuat.status, 201);
    assert.equal(dibuat.body.data.password_sementara.length, 16);
    assert.equal('password_hash' in dibuat.body.data.pengguna, false);

    const masuk = await login('baru.satu', dibuat.body.data.password_sementara);
    assert.equal(masuk.body.data.user.must_change_password, true);
    const user = authed(app, masuk.body.data.access_token);
    const ditahan = await user.get('/api/v1/kota');
    assert.equal(ditahan.status, 403);
    assert.equal(ditahan.body.error.code, 'PASSWORD_CHANGE_REQUIRED');
    assert.equal((await user.get('/api/v1/auth/me')).status, 200);
  });

  test('password baru harus memenuhi aturan', async () => {
    const dibuat = await api.post('/api/v1/pengguna').send({ username: 'aturan.pw', port_id: adminPortId });
    const sementara = dibuat.body.data.password_sementara;
    const user = authed(app, (await login('aturan.pw', sementara)).body.data.access_token);
    const ganti = (lama: string, baru: string) => user.post('/api/v1/auth/ganti-password').send({ password_lama: lama, password_baru: baru });

    const kasus: [string, string, string, string][] = [
      ['salah-lama-123456', PASSWORD_KUAT, 'password_lama', 'password lama salah'],
      [sementara, 'pendek1', 'password_baru', 'minimal 12 karakter'],
      [sementara, 'Bismillah123', 'password_baru', 'terlalu umum, mudah ditebak'],
      [sementara, 'aturan.pw-rahasia-99', 'password_baru', 'tidak boleh mengandung username'],
      [sementara, sementara, 'password_baru', 'tidak boleh sama dengan password lama'],
    ];
    for (const [lama, baru, field, message] of kasus) {
      const res = await ganti(lama, baru);
      assert.equal(res.status, 422, baru);
      assert.deepEqual(res.body.error.details, [{ field, message }]);
    }
    assert.equal((await ganti(sementara, PASSWORD_KUAT)).status, 200);
    assert.equal((await user.get('/api/v1/auth/me')).body.data.must_change_password, false);
  });

  test('reset password oleh admin mencabut sesi dan mewajibkan ganti password', async () => {
    const { id } = await buatPengguna('reset.pw');
    const c = refreshCookie(await login('reset.pw', PASSWORD_KUAT));
    const reset = await api.post(`/api/v1/pengguna/${id}/reset-password`);
    assert.equal(reset.status, 200);
    assert.equal((await login('reset.pw', PASSWORD_KUAT)).status, 401);
    assert.equal((await refresh(c)).status, 401);
    const masuk = await login('reset.pw', reset.body.data.password_sementara);
    assert.equal(masuk.body.data.user.must_change_password, true);
  });

  test('admin tidak bisa menonaktifkan atau mengganti role dirinya sendiri', async () => {
    const nonaktif = await api.patch(`/api/v1/pengguna/${adminId}`).send({ is_aktif: false });
    assert.equal(nonaktif.status, 422);
    assert.equal(nonaktif.body.error.details[0].field, 'is_aktif');
    const role = await api.patch(`/api/v1/pengguna/${adminId}`).send({ role_id: null });
    assert.equal(role.status, 422);
  });

  test('username ganda ditolak 409', async () => {
    const res = await api.post('/api/v1/pengguna').send({ username: ADMIN.username, port_id: adminPortId });
    assert.equal(res.status, 409);
    assert.deepEqual(res.body.error.details, [{ field: 'username', message: 'sudah dipakai' }]);
  });

  test('CRUD generik app_user hanya bisa dibaca', async () => {
    assert.equal((await api.post('/api/v1/app-user').send({})).status, 405);
    assert.equal((await api.get('/api/v1/app-user')).status, 200);
  });

  test('skrip admin pertama membuat admin dengan password sementara', async () => {
    const { buatAdmin } = await import('../src/auth/pengguna.js');
    const hasil = await buatAdmin('admin.kedua', 'ADM01');
    assert.equal(hasil.pengguna.must_change_password, true);
    assert.equal(hasil.pengguna.is_head_office, true);
    const masuk = await login('admin.kedua', hasil.password_sementara);
    assert.equal(masuk.body.data.user.role.kode, 'ADMIN');
    await assert.rejects(buatAdmin('admin.ketiga', 'TIDAKADA'), /tidak ditemukan/);
  });
});

describe('3c izin menu × aksi', () => {
  test('tanpa izin ditolak 403; izin dari matriks langsung berlaku tanpa login ulang', async () => {
    const roleId = await buatRole('UJI_KOTA');
    const { sesi } = await buatPengguna('izin.kota', roleId);
    const tolak = await sesi.get('/api/v1/kota');
    assert.equal(tolak.status, 403);
    assert.equal(tolak.body.error.code, 'FORBIDDEN');

    await api.put(`/api/v1/hak-akses/role/${roleId}`).send({ izin: { 'MD.KOTA': ['VIEW'] } });
    assert.equal((await sesi.get('/api/v1/kota')).status, 200);
    assert.equal((await sesi.post('/api/v1/kota').send({ kode: 'IZ1', nama: 'IZIN' })).status, 403);

    await api.put(`/api/v1/hak-akses/role/${roleId}`).send({ izin: { 'MD.KOTA': ['VIEW', 'ADD'] } });
    assert.equal((await sesi.post('/api/v1/kota').send({ kode: 'IZ1', nama: 'IZIN' })).status, 201);
    assert.equal((await sesi.get('/api/v1/area')).status, 403);
  });

  test('pembeda jenis menyaring daftar, detail, filter, dan saldo', async () => {
    const roleId = await buatRole('UJI_DEPOSIT_KONSUMEN', { 'FN.DEPOSIT.KONSUMEN': ['VIEW'] });
    const { sesi } = await buatPengguna('izin.deposit', roleId);
    await pool.query(
      `INSERT INTO deposit (no_bukti, port_id, jenis, tipe, tgl_deposit, jumlah) VALUES
       ('IZ-K1', ?, 'KONSUMEN', 'DEPOSIT', '2026-12-10', 100), ('IZ-M1', ?, 'MASKAPAI', 'DEPOSIT', '2026-12-10', 900)`,
      [adminPortId, adminPortId]);
    const [[maskapai]] = await pool.query<RowDataPacket[]>("SELECT id FROM deposit WHERE no_bukti = 'IZ-M1'");

    const daftar = await sesi.get('/api/v1/deposit');
    assert.equal(daftar.status, 200);
    assert.ok(daftar.body.data.length > 0);
    assert.ok(daftar.body.data.every((d: { jenis: string }) => d.jenis === 'KONSUMEN'));
    assert.equal((await sesi.get(`/api/v1/deposit/${maskapai.id}`)).status, 404);
    assert.equal((await sesi.get('/api/v1/deposit').query({ jenis: 'MASKAPAI' })).body.meta.total, 0);
    assert.equal((await sesi.get('/api/v1/saldo/deposit').query({ jenis: 'MASKAPAI' })).status, 403);
    const saldo = await sesi.get('/api/v1/saldo/deposit').query({ port_id: adminPortId });
    assert.equal(Number(saldo.body.data.total_deposit), 100);
  });

  test('pembayaran hutang cukup memegang salah satu menu pembayaran hutang', async () => {
    const roleId = await buatRole('UJI_BAYAR_VENDOR', { 'FN.BAYAR_HUTANG.VENDOR': ['VIEW'] });
    const { sesi } = await buatPengguna('izin.bayar', roleId);
    assert.equal((await sesi.get('/api/v1/pembayaran')).status, 200);
    assert.equal((await sesi.get('/api/v1/penagihan')).status, 403);
  });

  test('tabel tanpa menu tertutup, termasuk untuk admin', async () => {
    for (const url of ['/api/v1/laporan-grup', '/api/v1/biaya-komponen', '/api/v1/periode-akuntansi', '/api/v1/document-counter']) {
      assert.equal((await api.get(url)).status, 403, url);
    }
  });

  test('endpoint mandiri tabel anak ditutup, kecuali roster', async () => {
    for (const url of ['/api/v1/maskapai-ketentuan', '/api/v1/penagihan-detail', '/api/v1/menu-aksi', '/api/v1/rate-maskapai-pokok-charge-kota']) {
      assert.equal((await api.get(url)).status, 404, url);
    }
    assert.equal((await api.get('/api/v1/shift-roster')).status, 200);
  });

  test('anak dan cucu ikut terbaca lewat induknya', async () => {
    const group = (await api.post('/api/v1/group-maskapai').send({ kode: 'MG-CUCU', nama: 'CUCU' })).body.data.id;
    const kota = (await api.post('/api/v1/kota').send({ kode: 'CUCU1', nama: 'KOTA CUCU' })).body.data.id;
    const rate = await api.post('/api/v1/rate-maskapai-pokok').send({
      port_id: adminPortId, group_maskapai_id: group,
      charge: [{ jenis: 'CHC', kota: [{ kota_id: kota }] }],
    });
    assert.equal(rate.status, 201, JSON.stringify(rate.body));
    const baca = await api.get(`/api/v1/rate-maskapai-pokok/${rate.body.data.id}`).query({ include: 'children' });
    assert.equal(baca.body.data.charge.length, 1);
    assert.equal(baca.body.data.charge[0].kota.length, 1);
    assert.equal(baca.body.data.charge[0].kota[0].kota_id, kota);
  });

  test('matriks menolak aksi yang tidak tersedia, izin tanpa VIEW, menu asing, dan role sendiri', async () => {
    const roleId = await buatRole('UJI_MATRIKS');
    const atur = (izin: object) => api.put(`/api/v1/hak-akses/role/${roleId}`).send({ izin });
    const kasus: [object, string][] = [
      [{ 'MD.KOTA': ['VIEW', 'KOREKSI'] }, 'aksi KOREKSI tidak tersedia untuk menu ini'],
      [{ 'MD.KOTA': ['ADD'] }, 'harus menyertakan VIEW'],
      [{ 'TIDAK.ADA': ['VIEW'] }, 'menu tidak dikenal atau tidak punya aksi'],
      [{ MD: ['VIEW'] }, 'menu tidak dikenal atau tidak punya aksi'],
    ];
    for (const [izin, message] of kasus) {
      const res = await atur(izin);
      assert.equal(res.status, 422, JSON.stringify(izin));
      assert.equal(res.body.error.details[0].message, message);
    }
    const [[adminRole]] = await pool.query<RowDataPacket[]>("SELECT id FROM app_role WHERE kode = 'ADMIN'");
    const sendiri = await api.put(`/api/v1/hak-akses/role/${adminRole.id}`).send({ izin: {} });
    assert.equal(sendiri.status, 422);

    await atur({ 'MD.KOTA': ['VIEW', 'EDIT'] });
    const matriks = await api.get('/api/v1/hak-akses/matriks').query({ role_id: roleId });
    assert.equal(matriks.body.data.menu.length, 82);
    const kota = matriks.body.data.menu.find((m: { kode: string }) => m.kode === 'MD.KOTA');
    const diizinkan = kota.aksi.filter((a: { diizinkan: boolean }) => a.diizinkan).map((a: { kode: string }) => a.kode);
    assert.deepEqual(diizinkan.sort(), ['EDIT', 'VIEW']);
  });

  test('/auth/me berisi izin dan hanya menu yang boleh dilihat', async () => {
    const roleId = await buatRole('UJI_ME', { 'MD.KOTA': ['VIEW', 'ADD'] });
    const { sesi } = await buatPengguna('izin.me', roleId);
    const me = (await sesi.get('/api/v1/auth/me')).body.data;
    assert.deepEqual(me.izin, { 'MD.KOTA': ['VIEW', 'ADD'] });
    assert.deepEqual(me.menu.map((m: { kode: string }) => m.kode), ['MD', 'MD.KOTA']);
    assert.equal(me.menu[1].induk, 'MD');
  });

  test('pengelolaan pengguna butuh izin SYS.PENGGUNA', async () => {
    const roleId = await buatRole('UJI_TANPA_PENGGUNA', { 'MD.KOTA': ['VIEW'] });
    const { sesi } = await buatPengguna('izin.pengguna', roleId);
    assert.equal((await sesi.post('/api/v1/pengguna').send({ username: 'tak.boleh', port_id: adminPortId })).status, 403);
    assert.equal((await sesi.get('/api/v1/hak-akses/matriks').query({ role_id: roleId })).status, 403);
  });

  test('role yang dinonaktifkan kehilangan semua izin', async () => {
    const roleId = await buatRole('UJI_NONAKTIF', { 'MD.KOTA': ['VIEW'] });
    const { sesi } = await buatPengguna('izin.nonaktif', roleId);
    assert.equal((await sesi.get('/api/v1/kota')).status, 200);
    await api.patch(`/api/v1/app-role/${roleId}`).send({ is_aktif: false });
    assert.equal((await sesi.get('/api/v1/kota')).status, 403);
  });

  test('role sendiri tidak bisa dinonaktifkan maupun dihapus', async () => {
    const roleId = (await api.get('/api/v1/auth/me')).body.data.role.id;
    for (const [metode, nilai] of [['patch', false], ['patch', 0], ['patch', '0'], ['put', 'false']] as const) {
      const res = await api[metode](`/api/v1/app-role/${roleId}`).send({ kode: 'ADMIN', nama: 'Administrator', is_aktif: nilai });
      assert.equal(res.status, 422, `${metode} ${String(nilai)}: ${JSON.stringify(res.body)}`);
      assert.deepEqual(res.body.error.details, [{ field: 'is_aktif', message: 'tidak bisa menonaktifkan role sendiri' }]);
    }
    assert.equal((await api.patch(`/api/v1/app-role/${roleId}`).send({ is_aktif: true })).status, 200);
    assert.equal((await api.delete(`/api/v1/app-role/${roleId}`)).status, 409);
    assert.equal((await api.get('/api/v1/kota')).status, 200);
  });
});

describe('3d filter port', () => {
  let pusat: number;
  let cabang: number;
  let cucu: number;
  let lain: number;

  async function buatPort(inisial: string, induk: number) {
    const res = await api.post('/api/v1/port')
      .send({ kode: `PR-${inisial}`, inisial, kategori: 'CENTER', nama: inisial, head_office_id: induk });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body.data.id as number;
  }

  async function buatKonsumen(kode: string, portId: number) {
    const res = await api.post('/api/v1/konsumen').send({ kode, port_id: portId, nama: kode });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body.data.id as number;
  }

  before(async () => {
    pusat = await buatPort('DP01', adminPortId);
    cabang = await buatPort('DC01', pusat);
    cucu = await buatPort('DK01', cabang);
    lain = await buatPort('DL01', adminPortId);
  });

  test('user port hanya melihat dan mengubah data port sendiri', async () => {
    const roleId = await buatRole('UJI_PORT', { 'MD.KONSUMEN': ['VIEW', 'ADD', 'EDIT', 'DELETE'] });
    const { sesi } = await buatPengguna('port.kasir', roleId, { port_id: cabang });
    await buatKonsumen('KS-D-CABANG', cabang);
    const asing = await buatKonsumen('KS-D-LAIN', lain);

    const daftar = await sesi.get('/api/v1/konsumen').query({ nama__like: 'KS-D-' });
    assert.deepEqual(daftar.body.data.map((k: { nama: string }) => k.nama), ['KS-D-CABANG']);
    assert.equal((await sesi.get('/api/v1/konsumen').query({ port_id: lain })).body.meta.total, 0);
    assert.equal((await sesi.get(`/api/v1/konsumen/${asing}`)).status, 404);
    assert.equal((await sesi.patch(`/api/v1/konsumen/${asing}`).send({ nama: 'X' })).status, 404);
    assert.equal((await sesi.delete(`/api/v1/konsumen/${asing}`)).status, 404);

    const simpan = await sesi.post('/api/v1/konsumen').send({ kode: 'KS-D-X', port_id: lain, nama: 'X' });
    assert.equal(simpan.status, 403);
    assert.equal(simpan.body.error.details[0].field, 'port_id');
    const pindah = await sesi.patch(`/api/v1/konsumen/${await buatKonsumen('KS-D-PINDAH', cabang)}`).send({ port_id: lain });
    assert.equal(pindah.status, 403);
  });

  test('head office melihat port di bawahnya secara berantai, bukan port lain', async () => {
    const roleId = await buatRole('UJI_PORT_HO', { 'MD.KONSUMEN': ['VIEW'] });
    const { sesi } = await buatPengguna('port.ho', roleId, { port_id: pusat, is_head_office: true });
    const diCucu = await buatKonsumen('KS-D-CUCU', cucu);
    const diLain = await buatKonsumen('KS-D-LAIN2', lain);
    assert.equal((await sesi.get(`/api/v1/konsumen/${diCucu}`)).status, 200);
    assert.equal((await sesi.get(`/api/v1/konsumen/${diLain}`)).status, 404);
    const me = (await sesi.get('/api/v1/auth/me')).body.data;
    assert.deepEqual(me.port_akses.map((p: { inisial: string }) => p.inisial), ['DC01', 'DK01', 'DP01']);
  });

  test('port tambahan langsung berlaku tanpa login ulang', async () => {
    const roleId = await buatRole('UJI_PORT_TAMBAH', { 'MD.KONSUMEN': ['VIEW'] });
    const { id, sesi } = await buatPengguna('port.tambah', roleId, { port_id: cabang });
    const diLain = await buatKonsumen('KS-D-LAIN3', lain);
    assert.equal((await sesi.get(`/api/v1/konsumen/${diLain}`)).status, 404);
    const beri = await api.patch(`/api/v1/pengguna/${id}`).send({ port_akses: [lain] });
    assert.equal(beri.status, 200, JSON.stringify(beri.body));
    assert.deepEqual(beri.body.data.port_akses, [lain]);
    assert.equal((await sesi.get(`/api/v1/konsumen/${diLain}`)).status, 200);
    assert.equal((await api.post('/api/v1/user-port-access').send({ user_id: id, port_id: pusat })).status, 405);
  });

  test('rujukan ke data port lain dijawab seperti data tidak ada', async () => {
    const roleId = await buatRole('UJI_PORT_RUJUK', { 'MD.KONSUMEN': ['VIEW', 'ADD'] });
    const { sesi } = await buatPengguna('port.rujuk', roleId, { port_id: cabang });
    const grup = (await api.post('/api/v1/group-maskapai').send({ kode: 'MG-D01', nama: 'GROUP 3D' })).body.data.id;
    const maskapai = (await api.post('/api/v1/maskapai')
      .send({ kode: 'MP-D-LAIN', port_id: lain, group_maskapai_id: grup, nama: 'LAIN', ketentuan: [{ jenis: 'DIRECT' }, { jenis: 'TRANSIT' }] })).body.data.id;

    const res = await sesi.post('/api/v1/konsumen').send({
      kode: 'KS-D-RUJUK', port_id: cabang, nama: 'RUJUK',
      maskapai_diskon: [{ maskapai_id: maskapai, diskon_persen: '5' }],
    });
    assert.equal(res.status, 422, JSON.stringify(res.body));
    assert.deepEqual(res.body.error.details,
      [{ field: 'maskapai_diskon.0.maskapai_id', message: 'data yang dirujuk tidak ditemukan' }]);
    assert.equal((await sesi.get('/api/v1/konsumen').query({ nama: 'RUJUK' })).body.meta.total, 0);
  });

  test('pengelola pengguna tidak bisa memberi cakupan lebih luas dari dirinya', async () => {
    const roleId = await buatRole('UJI_PORT_ADMIN', { 'SYS.PENGGUNA': ['VIEW', 'ADD', 'EDIT'] });
    const { id, sesi } = await buatPengguna('port.admin', roleId, { port_id: cabang });
    const coba = (body: object) => sesi.post('/api/v1/pengguna').send({ username: 'port.calon', port_id: cabang, ...body });

    for (const [body, field] of [
      [{ port_id: lain }, 'port_id'],
      [{ is_head_office: true }, 'is_head_office'],
      [{ port_akses: [lain] }, 'port_akses'],
    ] as const) {
      const res = await coba(body);
      assert.equal(res.status, 403, JSON.stringify(body));
      assert.equal(res.body.error.details[0].field, field);
    }
    assert.equal((await coba({})).status, 201);
    assert.equal((await sesi.patch(`/api/v1/pengguna/${id}`).send({ port_akses: [cabang] })).status, 422);

    const hoCabang = await api.post('/api/v1/pengguna').send({ username: 'port.ho.cabang', port_id: cabang, is_head_office: true });
    const diPusat = await api.post('/api/v1/pengguna').send({ username: 'port.di.pusat', port_id: pusat });
    assert.equal((await sesi.post(`/api/v1/pengguna/${hoCabang.body.data.pengguna.id}/reset-password`)).status, 403);
    assert.equal((await sesi.post(`/api/v1/pengguna/${diPusat.body.data.pengguna.id}/reset-password`)).status, 404);
    assert.equal((await sesi.get('/api/v1/app-user').query({ port_id: pusat })).body.meta.total, 0);
  });

  test('hirarki port tidak bisa dibelokkan', async () => {
    const roleId = await buatRole('UJI_PORT_MD', { 'MD.PORT': ['VIEW', 'ADD', 'EDIT'] });
    const { sesi } = await buatPengguna('port.md', roleId, { port_id: pusat, is_head_office: true });
    const baru = (body: object) => sesi.post('/api/v1/port').send({ kode: 'PR-DX', inisial: 'DX01', kategori: 'AGENT', nama: 'X', ...body });

    const akar = await baru({});
    assert.equal(akar.status, 403);
    assert.equal(akar.body.error.details[0].field, 'head_office_id');
    assert.equal((await baru({ head_office_id: lain })).status, 403);
    assert.equal((await sesi.patch(`/api/v1/port/${lain}`).send({ head_office_id: pusat })).status, 404);
    const lingkar = await sesi.patch(`/api/v1/port/${pusat}`).send({ head_office_id: cucu });
    assert.equal(lingkar.status, 422);
    assert.equal(lingkar.body.error.details[0].field, 'head_office_id');
    assert.equal((await baru({ head_office_id: cabang })).status, 201);
    assert.ok((await sesi.get('/api/v1/port').query({ inisial: 'DL01' })).body.meta.total === 1);
  });

  test('saldo deposit port di luar cakupan ditolak', async () => {
    const roleId = await buatRole('UJI_PORT_SALDO', { 'FN.DEPOSIT.KONSUMEN': ['VIEW'] });
    const { sesi } = await buatPengguna('port.saldo', roleId, { port_id: cabang });
    await pool.query(
      `INSERT INTO deposit (no_bukti, port_id, jenis, tipe, tgl_deposit, jumlah) VALUES
       ('D3-1', ?, 'KONSUMEN', 'DEPOSIT', '2026-12-10', 100), ('D3-2', ?, 'KONSUMEN', 'DEPOSIT', '2026-12-10', 999)`,
      [cabang, lain]);
    assert.equal((await sesi.get('/api/v1/saldo/deposit').query({ port_id: lain })).status, 403);
    assert.equal(Number((await sesi.get('/api/v1/saldo/deposit')).body.data.sisa_deposit), 100);
  });
});

describe('3e audit log', () => {
  async function jejak(tabel: string, recordId: unknown) {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM audit_log WHERE tabel = ? AND record_id = ? ORDER BY id', [tabel, String(recordId)]);
    return rows;
  }

  test('tambah, ubah, hapus tercatat beserta pelaku, sebelum, dan sesudah', async () => {
    const id = (await api.post('/api/v1/kota').send({ kode: 'AU1', nama: 'AUDIT' })).body.data.id;
    await api.patch(`/api/v1/kota/${id}`).send({ nama: 'AUDIT 2' });
    await api.delete(`/api/v1/kota/${id}`);
    const rows = await jejak('kota', id);
    assert.deepEqual(rows.map((r) => r.aksi), ['TAMBAH', 'UBAH', 'HAPUS']);
    assert.ok(rows.every((r) => r.kategori === 'DATA' && r.user_id === adminId && r.username === ADMIN.username && r.request_id && r.ip));
    assert.equal(rows[0].sesudah.nama, 'AUDIT');
    assert.equal(rows[1].sebelum.nama, 'AUDIT');
    assert.equal(rows[1].sesudah.nama, 'AUDIT 2');
    assert.equal(rows[2].sebelum.nama, 'AUDIT 2');
    assert.equal(rows[2].sesudah, null);
  });

  test('audit yang gagal ditulis membatalkan perubahan datanya', async () => {
    await pool.query('RENAME TABLE audit_log TO audit_log_cadangan');
    try {
      assert.equal((await api.post('/api/v1/kota').send({ kode: 'AU2', nama: 'TANPA JEJAK' })).status, 500);
    } finally {
      await pool.query('RENAME TABLE audit_log_cadangan TO audit_log');
    }
    assert.equal(await hitung("SELECT COUNT(*) AS n FROM kota WHERE kode = 'AU2'"), 0);
  });

  test('created_by diisi dari user yang login', async () => {
    const karyawan = await api.post('/api/v1/employee').send({ nik: 'AU-001', nama: 'KARYAWAN AUDIT', port_id: adminPortId });
    assert.equal(karyawan.status, 201, JSON.stringify(karyawan.body));
    const roster = await api.post('/api/v1/shift-roster').send({ employee_id: karyawan.body.data.id, work_date: '2026-12-10', is_libur: true });
    assert.equal(roster.status, 201, JSON.stringify(roster.body));
    assert.equal(roster.body.data.created_by, adminId);
  });

  test('kejadian login tercatat tanpa password atau hash', async () => {
    const { id } = await buatPengguna('audit.user');
    await login('audit.user', 'Password-Salah-2026');
    await api.post(`/api/v1/pengguna/${id}/reset-password`);
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT aksi FROM audit_log WHERE kategori = 'AUTH' AND user_id = ? ORDER BY id", [id]);
    assert.deepEqual(rows.map((r) => r.aksi), ['LOGIN', 'GANTI_PASSWORD', 'LOGIN_GAGAL']);
    const reset = (await jejak('app_user', id)).find((r) => r.aksi === 'RESET_PASSWORD');
    assert.equal(reset?.user_id, adminId);
    const [semua] = await pool.query<RowDataPacket[]>('SELECT sebelum, sesudah, username FROM audit_log');
    assert.doesNotMatch(JSON.stringify(semua), /password_hash|scrypt\$|Kuat-Sekali|Password-Salah/);
  });

  test('logout dan refresh dipakai ulang tercatat beserta username dan port pelaku', async () => {
    const { id } = await buatPengguna('audit.sesi');
    const cookie = refreshCookie(await login('audit.sesi', PASSWORD_KUAT));
    assert.equal((await refresh(cookie)).status, 200);
    assert.equal((await refresh(cookie)).status, 401);
    const cookieBaru = refreshCookie(await login('audit.sesi', PASSWORD_KUAT));
    assert.equal((await request(app).post('/api/v1/auth/logout').set('Cookie', cookieBaru!).set('Origin', ORIGIN)).status, 200);
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT aksi, username, port_id FROM audit_log WHERE user_id = ? AND aksi IN ('REFRESH_DIPAKAI_ULANG', 'LOGOUT') ORDER BY id", [id]);
    assert.deepEqual(rows.map((r) => [r.aksi, r.username, r.port_id]), [
      ['REFRESH_DIPAKAI_ULANG', 'audit.sesi', adminPortId],
      ['LOGOUT', 'audit.sesi', adminPortId],
    ]);
  });

  test('audit log hanya dibaca pemegang menu dan disaring cakupan port', async () => {
    const tanpaMenu = await buatPengguna('audit.tanpa', await buatRole('UJI_AUDIT_TANPA', { 'MD.KOTA': ['VIEW'] }));
    assert.equal((await tanpaMenu.sesi.get('/api/v1/audit-log')).status, 403);

    const port = (await api.post('/api/v1/port')
      .send({ kode: 'PR-AU', inisial: 'AU01', kategori: 'CENTER', nama: 'AUDIT', head_office_id: adminPortId })).body.data.id;
    await api.post('/api/v1/konsumen').send({ kode: 'KS-AU-1', port_id: port, nama: 'A' });
    await api.post('/api/v1/konsumen').send({ kode: 'KS-AU-2', port_id: adminPortId, nama: 'B' });
    const { sesi } = await buatPengguna('audit.baca', await buatRole('UJI_AUDIT', { 'SYS.AUDIT_LOG': ['VIEW'] }), { port_id: port });
    const konsumen = (await sesi.get('/api/v1/audit-log').query({ tabel: 'konsumen' })).body.data;
    assert.ok(konsumen.length >= 1);
    assert.ok(konsumen.every((r: { port_id: number }) => r.port_id === port));
    assert.ok((await sesi.get('/api/v1/audit-log').query({ tabel: 'kota' })).body.meta.total >= 1);
  });
});

describe('kontrak Swagger /auth', () => {
  test('field login & /auth/me sama persis dengan skema Sesi & PenggunaLogin', async () => {
    const { buildSpec } = await import('../src/config/swagger.js');
    const { schemas } = buildSpec().components;
    const kunci = (o: object) => Object.keys(o).sort();
    const wajib = (s: { required: string[] }) => [...s.required].sort();

    const masuk = await login(ADMIN.username, ADMIN.password);
    assert.equal(masuk.status, 200, JSON.stringify(masuk.body));
    const { user } = masuk.body.data;
    assert.deepEqual(kunci(masuk.body.data), wajib(schemas.Sesi));
    assert.deepEqual(kunci(user), wajib(schemas.PenggunaLogin));
    assert.deepEqual(kunci(user.role), wajib(schemas.PenggunaLogin.properties.role));
    assert.deepEqual(kunci(user.port_akses[0]), wajib(schemas.PortAkses));
    assert.deepEqual(kunci(user.menu[0]), wajib(schemas.MenuRingkas));

    const me = await api.get('/api/v1/auth/me');
    assert.equal(me.status, 200, JSON.stringify(me.body));
    assert.deepEqual(kunci(me.body.data), wajib(schemas.PenggunaLogin));
  });
});

describe('kontrak Swagger resource generik', () => {
  test('field daftar & detail sama dengan skema, null hanya di kolom nullable, boolean asli', async () => {
    const { buildSpec } = await import('../src/config/swagger.js');
    type Skema = { required: string[]; properties: Record<string, { nullable?: boolean; type?: string }> };
    const schemas = buildSpec().components.schemas as unknown as Record<string, Skema>;
    const wajib = (tabel: string) => [...schemas[tabel].required].sort();

    for (const [slug, tabel] of [['port', 'port'], ['app-role', 'app_role'], ['app-user', 'app_user']]) {
      const daftar = await api.get(`/api/v1/${slug}`).query({ limit: 5 });
      assert.equal(daftar.status, 200, JSON.stringify(daftar.body));
      assert.deepEqual(Object.keys(daftar.body.meta).sort(), ['limit', 'page', 'total', 'totalPages']);
      const baris = daftar.body.data[0];
      assert.deepEqual(Object.keys(baris).sort(), wajib(tabel), tabel);
      for (const [kolom, skema] of Object.entries(schemas[tabel].properties)) {
        if (baris[kolom] === null) assert.ok(skema.nullable, `${tabel}.${kolom} bernilai null tapi tidak nullable`);
        if (skema.type === 'boolean') assert.equal(typeof baris[kolom], 'boolean', `${tabel}.${kolom}`);
      }
      const detail = await api.get(`/api/v1/${slug}/${baris.id}`);
      assert.equal(detail.status, 200, JSON.stringify(detail.body));
      assert.deepEqual(Object.keys(detail.body.data).sort(), wajib(tabel), tabel);
    }
    assert.ok(!schemas.app_user.required.includes('password_hash'));
  });
});

describe('kontrak Swagger /hak-akses, /pengguna, /audit-log', () => {
  type Skema = { required: string[]; properties: Record<string, { nullable?: boolean; type?: string }> };
  let schemas: Record<string, Skema>;
  function cocok(obj: Record<string, unknown>, nama: string) {
    const skema = schemas[nama];
    assert.deepEqual(Object.keys(obj).sort(), [...skema.required].sort(), nama);
    for (const [kolom, p] of Object.entries(skema.properties)) {
      if (obj[kolom] === null) assert.ok(p.nullable, `${nama}.${kolom} bernilai null tapi tidak nullable`);
      if (p.type === 'boolean') assert.equal(typeof obj[kolom], 'boolean', `${nama}.${kolom}`);
    }
  }

  test('field respons sama persis dengan skema, null hanya di kolom nullable, boolean asli', async () => {
    const { buildSpec } = await import('../src/config/swagger.js');
    schemas = buildSpec().components.schemas as unknown as Record<string, Skema>;

    const role = await api.post('/api/v1/app-role').send({ kode: 'UJI_KONTRAK', nama: 'UJI KONTRAK' });
    assert.equal(role.status, 201, JSON.stringify(role.body));
    const simpan = await api.put(`/api/v1/hak-akses/role/${role.body.data.id}`).send({ izin: { 'MD.KOTA': ['VIEW', 'ADD'] } });
    assert.equal(simpan.status, 200, JSON.stringify(simpan.body));
    cocok(simpan.body.data, 'HasilSimpanIzin');
    cocok(simpan.body.data.role, 'RoleRingkas');

    const matriks = await api.get('/api/v1/hak-akses/matriks').query({ role_id: role.body.data.id });
    assert.equal(matriks.status, 200, JSON.stringify(matriks.body));
    cocok(matriks.body.data, 'MatriksHakAkses');
    cocok(matriks.body.data.role, 'RoleRingkas');
    for (const menu of matriks.body.data.menu) {
      cocok(menu, 'MenuMatriks');
      for (const aksi of menu.aksi) cocok(aksi, 'AksiMatriks');
    }

    const dibuat = await api.post('/api/v1/pengguna').send({ username: 'kontrak.user', port_id: adminPortId, role_id: role.body.data.id });
    assert.equal(dibuat.status, 201, JSON.stringify(dibuat.body));
    cocok(dibuat.body.data, 'PenggunaBaru');
    cocok(dibuat.body.data.pengguna, 'Pengguna');
    const id = dibuat.body.data.pengguna.id;
    const ubah = await api.patch(`/api/v1/pengguna/${id}`).send({ is_aktif: false });
    assert.equal(ubah.status, 200, JSON.stringify(ubah.body));
    cocok(ubah.body.data, 'Pengguna');
    const reset = await api.post(`/api/v1/pengguna/${id}/reset-password`);
    assert.equal(reset.status, 200, JSON.stringify(reset.body));
    cocok(reset.body.data, 'PasswordSementara');

    const audit = await api.get('/api/v1/audit-log').query({ limit: 100 });
    assert.equal(audit.status, 200, JSON.stringify(audit.body));
    assert.deepEqual(Object.keys(audit.body.meta).sort(), ['limit', 'page', 'total', 'totalPages']);
    for (const baris of audit.body.data) cocok(baris, 'AuditLog');
    assert.match(audit.body.data[0].waktu, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}$/);
  });
});

# Backend DMK ERP — Express.js + MySQL (Laragon)

Backend untuk ERP **PT. Dian Mega Kurnia (DMK System)**. Sejak 26 Nov 2026 backend ini mengikuti **skema resmi dari atasan** (`database/dmk_schema.sql`, MySQL 8.0+, 99 tabel) — menggantikan skema rekonstruksi screenshot versi sebelumnya. Pola CRUD setiap modul tetap mengikuti keterangan pada screenshot di ZIP (Master Data, Rates, Cargo, Finance, dan sub-babnya seperti Konsumen, Port, Maskapai, dst.), ditambah modul baru dari skema resmi: Sistem (user/role/permission), Accounting, dan Absensi.

## Cara jalan (localhost, Laragon)

1. **Nyalakan MySQL** di Laragon (Start All). Skema menargetkan **MySQL 8.0+** (bawaan Laragon). Catatan: MariaDB **tidak** kompatibel penuh — 2 kolom generated `kelas_key` (di `rate_maskapai_pokok_kota` & `rate_maskapai_jual_kota`) memakai `IFNULL(...)` yang ditolak MariaDB; selain itu seluruh skema berjalan juga di MariaDB (terverifikasi saat pengujian backend dengan salinan uji yang disesuaikan khusus untuk 2 kolom itu).
2. **Impor database**: buka TablePlus / phpMyAdmin / HeidiSQL, jalankan file:
   - `database/dmk_erp_mysql.sql` — file gabungan siap impor: membuat database `dmk_erp`, berisi skema resmi apa adanya + tabel backend `idempotency_keys` + data awal hak akses (menu, aksi, role ADMIN) (wajib).
   - `database/seed_contoh.sql` — data contoh kecil untuk mencoba endpoint (opsional).
   - `database/dmk_schema.sql` & `database/data_awal.sql` — salinan persis skema & data awal sumber, untuk referensi (tidak perlu diimpor terpisah).
3. **Siapkan env**: salin `.env.example` menjadi `.env` (default sudah sesuai Laragon: `root`, tanpa password, port 3306). **Wajib isi `JWT_SECRET`** (minimal 32 karakter acak) — server menolak menyala tanpanya. Buat dengan: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
4. **Install & run** (Node.js 22+):
   ```bash
   npm install
   npm run dev                  # pengembangan, restart otomatis
   npm run build && npm start   # produksi: kompilasi ke dist/ lalu jalankan
   ```
5. Buka:
   - Swagger (dokumentasi untuk frontend): **http://localhost:3000/api-docs**
   - Spec mentah: http://localhost:3000/api-docs.json
   - Health check: http://localhost:3000/health

## Login & pengguna

- **Semua endpoint `/api/v1` wajib login** (header `Authorization: Bearer <access_token>`), kecuali `POST /api/v1/auth/login`, `/auth/refresh`, `/auth/logout`. `/health` tetap terbuka. Di Swagger, klik **Authorize** lalu tempel access token.
- **Admin pertama** dibuat lewat skrip (butuh minimal satu port, mis. dari `seed_contoh.sql`):
  ```bash
  npm run buat-admin -- admin SUB01            # pengembangan
  node dist/scripts/buat-admin.js admin SUB01  # produksi (setelah build)
  ```
  Password sementara acak ditampilkan **sekali** dan wajib diganti saat login pertama.
- **Alur sesi**: `POST /auth/login` → access token (JWT 15 menit) di body + cookie httpOnly `dmk_refresh` (12 jam sejak login, habis bila 60 menit tidak aktif). Saat access token habis, frontend memanggil `POST /auth/refresh` (dengan `credentials: 'include'`; header `Origin` harus termasuk `CORS_ORIGIN`) — refresh token dirotasi tiap dipakai, dan token lama yang dipakai ulang mencabut seluruh sesi. Frontend sebaiknya menjalankan satu refresh dalam satu waktu.
- **Aturan login**: pesan gagal sama untuk semua kasus; 5× gagal → terkunci 15 menit; password minimal 12 karakter, bukan password umum, tidak mengandung username; hash scrypt.
- **Pengelolaan pengguna** lewat `/api/v1/pengguna` (buat, ubah, nonaktifkan, reset password). CRUD generik `app_user` hanya bisa dibaca. Pengguna baru & hasil reset wajib ganti password sebelum bisa memakai endpoint lain (`403 PASSWORD_CHANGE_REQUIRED`).

## Hak akses (menu × aksi)

- Setiap request dipetakan ke **(menu, aksi)**: GET = `VIEW`, POST = `ADD`, PUT/PATCH = `EDIT`, DELETE = `DELETE`; tanpa izin → **403 `FORBIDDEN`**. Pemetaan resource → menu ada di `src/config/akses.ts`; resource tanpa pemetaan **tertutup untuk semua role, termasuk ADMIN** (saat ini `laporan_grup`, `biaya_komponen`, `periode_akuntansi`, `document_counter`).
- **Pembeda jenis**: `penagihan.jenis`, `pembayaran.jenis`, `deposit.jenis`, `checklist_do.jenis`, `jurnal.tipe` — daftar, detail, dan `/saldo/deposit` otomatis disaring ke jenis yang menunya diizinkan.
- **Endpoint mandiri tabel anak ditutup (404)** — detail dibaca/ditulis lewat induknya; `?include=children` kini membaca anak **dan cucu**. Pengecualian: `shift-roster`.
- Izin dibaca dari database setiap request, jadi perubahan langsung berlaku tanpa login ulang.
- `GET /api/v1/auth/me` mengembalikan `izin` (`{ "MD.KOTA": ["VIEW", "ADD"] }`) dan `menu` yang boleh dilihat (daftar datar dengan `induk`) untuk sidebar.
- Kelola hak akses role: `GET /api/v1/hak-akses/matriks?role_id=` dan `PUT /api/v1/hak-akses/role/:id` dengan body `{ "izin": { "MD.KOTA": ["VIEW", "ADD"] } }` — hanya aksi yang tersedia di `menu_aksi`, wajib menyertakan `VIEW`, role sendiri tidak bisa diubah. Role dibuat/dinonaktifkan lewat `/api/v1/app-role`.

## Cakupan port

- Data ber-`port_id` (master per port, rates, dokumen) otomatis disaring ke **cakupan port** user: port sendiri + semua port di bawahnya bila `is_head_office` (berantai lewat `port.head_office_id`) + port tambahan (`user_port_access`). Dihitung ulang tiap request.
- Di luar cakupan: buka/ubah/hapus per id → 404 · filter `?port_id=` lain → kosong · simpan dengan `port_id` lain → 403 (field `port_id`) · rujukan ke data port lain → 422 `FK_NOT_FOUND`.
- `shift_roster` & `approval_request` disaring lewat karyawannya. Master global (kota, area, company, port, group maskapai, akun, shift, role) tidak disaring; anak ber-port di bawah induk global (`akun_saldo_awal`) hanya yang dalam cakupan.
- Port baru wajib di bawah port dalam cakupan; port akar hanya lewat data awal; hirarki tidak boleh melingkar.
- Port tambahan dikelola lewat `/api/v1/pengguna` (`port_akses: [id]`); pengelola tidak bisa memberi cakupan lebih luas dari dirinya, mengubah akses port dirinya, atau me-reset password user bercakupan lebih luas. `/auth/me` membawa `port_akses` untuk pemilih port.

## Master Data (Tahap 4)

- **Kode otomatis** (`kode` diabaikan bila dikirim, tidak bisa diubah): konsumen `KS-`, vendor `VD-`, vendor RA `VR-` + huruf/angka pertama nama + 3 digit (`KS-A001`) · port `PR` & group maskapai `MG` + 5 digit · maskapai `MP-` & jenis specific cargo `SC-` + 3 digit. Angka = terbesar per awalan + 1; simpan serentak yang bentrok diulang otomatis. Kota, area, dan akun tetap diisi manual.
- **Kode akun**: `normal_balance`, `statement`, `level`, `is_postable` dihitung server — sub-akun mewarisi induk, akun teratas dari `tipe_akun` (1 Aset D/B · 2 Kewajiban K/B · 3 Ekuitas K/B · 4 Pendapatan K/I · 5 Beban D/I). `no_akun` wajib diawali nomor induk + titik (akun teratas: angka tipe + titik). `no_akun`, `parent_id`, `tipe_akun` hanya diisi saat tambah. Akun yang punya sub-akun tidak bisa diposting; akun yang sudah dipakai jurnal atau punya saldo awal tidak bisa diberi sub-akun.
- **Saldo awal** akun (`/akun-saldo-awal`), eliminasi (`/akun-eliminasi`), dan `konsumen.saldo_awal_deposit` tidak bisa ditulis lewat Master Data — kedua endpoint tertutup untuk semua role sampai tahap Accounting/Finance.
- **Optimistic locking**: kirim `updated_at` yang dibaca saat PUT/PATCH; bila data sudah diubah orang lain → 409 `UPDATE_CONFLICT`. Tanpa `updated_at` tidak dicek. Presisi per detik.
- **Validasi**: kolom `*_persen` 0–100 · maskapai wajib punya ketentuan Direct & Transit · rentang surcharge heavy & range kg: awal < akhir, boleh bersentuhan, tidak tumpang tindih · range kg hanya untuk Tipe 2 · diskon maskapai konsumen hanya maskapai port yang sama · pembagi berat volume > 0 · Port Agent wajib di bawah Port Center dan tidak membawahi port lain · format SMU maskapai kosong diisi dari group. Aturan yang melibatkan beberapa baris dicek pada keadaan akhir data sebelum transaksi disimpan.
- Data awal: 13 port (SUB01 akar, 6 Center, 7 Agent; DPS01 WITA) — nama & alamat sebenarnya menyusul lewat template impor.

## Rates (Tahap 5)

- **Satu layar = satu simpan**: induk tarif dikirim bersama rinciannya dalam satu POST/PUT (satu transaksi). `rate_ra_pokok` & `rate_loading` membawa `specific[]`; `rate_outgoing_wh` membawa `handling_jual[]` (dengan `kota[]`) dan `jual_khusus[]` (dengan `admin[]`). Tabel rincian tidak punya endpoint sendiri.
- Tarif per port (`rate_incoming_wh`, `rate_outgoing_wh`, `rate_ra_jual`) ber-id `port_id`: belum ada → `GET` 404, simpan pertama lewat `POST`.
- **Validasi**: semua angka desimal di Rates ≥ 0 · maskapai, konsumen, vendor, dan vendor RA yang dirujuk harus dari port yang sama dengan tarif · Maskapai Vendor hanya maskapai yang group-nya Beli dari Vendor · rentang premi awal < akhir, boleh bersentuhan, tidak tumpang tindih · SMU per kg: Maskapai Pokok hanya Tipe 1 (`range_kg_id` & `kelas` kosong); Maskapai Jual memakai `range_kg_id` hanya untuk maskapai Tipe 2 (range milik maskapai itu) dan `kelas` hanya untuk Tipe 3. Galat multi-baris → 422 dengan `field` = nama array (`kota`, `premi`, `handling_jual`, `jual_khusus`).
- **Promo** (`/promo-maskapai`) baca-saja (405) sampai dibangun bersama nomor dokumennya.
- Menu Rates tidak punya aksi Cetak.

## Cargo (Tahap 5)

- **TT Outgoing / TT Incoming** ditulis lewat service, bukan CRUD generik: `POST /tt-outgoing/hitung` (pratinjau, F8 Set Rate / Ref. Rate) · `POST /tt-outgoing` · `PATCH /tt-outgoing/:id` · `POST /tt-outgoing/:id/void` — sama untuk `/tt-incoming`. `GET` tetap generik (`?include=children`).
- **Simpan = satu transaksi**: nomor dokumen (`{port}/{tahun}/2…` Outgoing, `…/1…` Incoming, urut per tahun tanggal TT) → cari tarif → hitung → snapshot → jurnal otomatis → audit. Klien hanya mengirim isian; semua angka dihitung server. Gagal di mana pun = tidak ada yang tersimpan dan nomor tidak terpakai.
- **Ubah** hanya isian non-uang (pengirim/penerima, catatan, flight, area, `no_smu`), wajib `updated_at`; field lain → 422 (void lalu buat TT baru). **Void** butuh `alasan`, membuat jurnal pembalik; TT yang sudah ditagih/void → 409.
- Satu SMU hanya untuk satu TT Outgoing aktif (409 `no_smu`). SMU TT Incoming diambil dari Checklist Incoming yang belum ber-TT; semua SMU satu TT harus sama konsumen & jenis cargonya.
- **Checklist Incoming** = CRUD generik (tidak bisa diubah/dihapus setelah ber-TT). **Checklist Outgoing / Warehouse**: `GET` + `PUT /checklist-outgoing`, `/checklist-warehouse` (simpan grid, versi per baris `tgl_update`). `GET /monitoring-outgoing`, `GET /list-rates-outgoing`.
- **Stok SMU**: `POST /stok-smu` (batch Range/Jumlah, maks. 1.000) · `DELETE /stok-smu/:id` (hanya yang Tersedia) · `GET /daftar-stok-smu`.
- Galat mesin tarif & jurnal → 422 dengan kodenya (`TARIF_TIDAK_ADA`, `DEFAULT_AKUN_BELUM_DIATUR`, `PERIODE_TERTUTUP`, …). Default Akun wajib diisi sebelum TT bisa disimpan.

## Audit log

- Setiap tambah/ubah/hapus lewat CRUD generik, `/pengguna`, dan `/hak-akses` dicatat ke `audit_log` **dalam transaksi yang sama** (audit gagal → perubahan dibatalkan): satu baris per dokumen induk, `sebelum`/`sesudah` = baris utuh beserta anaknya, tanpa kolom sensitif.
- Kejadian login (`kategori = AUTH`): `LOGIN`, `LOGIN_GAGAL`, `LOGIN_TERKUNCI`, `LOGIN_NONAKTIF`, `LOGOUT`, `REFRESH_DIPAKAI_ULANG`, `GANTI_PASSWORD`, `RESET_PASSWORD`. Password & token tidak pernah dicatat. `user_id` = pelaku; target ada di `record_id`.
- `created_by`/`updated_by` diisi dari user login.
- Baca: `GET /api/v1/audit-log` (menu `SYS.AUDIT_LOG`), filter `kategori`, `aksi`, `tabel`, `record_id`, `user_id`, `dari`, `sampai`; disaring cakupan port. Tidak ada endpoint tulis. **Produksi:** user database aplikasi jangan diberi `UPDATE`/`DELETE` pada `audit_log`. Belum ada penghapusan otomatis (retensi belum diputuskan).

## Tes, typecheck & lint

```bash
npm test           # tes integrasi ke database dmk_erp_test (dibuat ulang otomatis setiap kali tes jalan)
npm run typecheck  # pemeriksaan tipe TypeScript
npm run lint       # ESLint
```

Tes memakai kredensial MySQL dari `.env`, tetapi selalu ke database `dmk_erp_test` (atau `TEST_DB_NAME`, wajib berakhiran `_test`) — database itu dihapus dan dibuat ulang setiap tes jalan, jadi jangan dipakai untuk data lain. CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan typecheck, lint, tes, dan build di setiap push/PR dengan MySQL 8.4.

Kode baru ditulis dalam **TypeScript** (`.ts`); berkas `.js` yang sudah ada tetap berjalan berdampingan (`allowJs`).

## Pola endpoint

Base: `/api/v1`. Setiap tabel menjadi satu resource (slug = nama tabel, `_` diganti `-`):

| Aksi di aplikasi | Method & endpoint |
|---|---|
| List / Search | `GET /api/v1/konsumen?page=1&limit=20&q=budi&sort=nama&order=asc` |
| Detail | `GET /api/v1/konsumen/12` (+ `?include=children` untuk dokumen header-detail) |
| Add | `POST /api/v1/konsumen` |
| Edit (ganti semua) | `PUT /api/v1/konsumen/12` |
| Edit (sebagian) | `PATCH /api/v1/konsumen/12` |
| Delete | `DELETE /api/v1/konsumen/12` |

- **Primary key komposit** (21 tabel, mis. `role_permission`, `rate_incoming_wh_surcharge`, `default_akun`): id pada URL adalah gabungan nilai PK dipisah koma sesuai urutan kolom PK — contoh `GET /api/v1/role-permission/1,2,VIEW`. Urutan kolomnya tertulis di Swagger tiap endpoint.
- **Filter list**: query param nama kolom apa pun = filter exact (`?kota_id=1`), suffix operator `__gte __lte __gt __lt __ne __like` (`?grand_total__gte=1000000`, `?tgl_outgoing__gte=2026-01-01`).
- **Dokumen header-detail** (Maskapai, Konsumen, Akun, Rates, Promo, Laporan Grup, Shift): kirim array detail dalam body yang sama — disimpan dalam **satu transaksi** (gagal satu, batal semua). Nama array sesuai Swagger, contoh Maskapai: `ketentuan`, `berat_minim_khusus`, `range_kg`, `surcharge_heavy`, `surcharge_specific`. Pada PUT/PATCH, array yang dikirim diproses **per baris**: baris yang membawa primary key anak (mis. `id`) diubah di tempat, baris tanpa primary key ditambah, baris lama yang tidak dikirim dihapus. Primary key anak milik data lain ditolak 422. Array yang tidak dikirim tidak menyentuh detail.
- **Dokumen transaksi baca-saja**: TT, SMU, checklist, penagihan, pembayaran, deposit, jurnal, periode akuntansi, rekonsiliasi bank, absensi, approval, dan `document_counter` hanya bisa di-GET lewat CRUD generik; POST/PUT/PATCH/DELETE dijawab **405 `METHOD_NOT_ALLOWED`**. Penulisannya dibangun sebagai service khusus per modul (total, status, nomor dokumen, dan jurnal dihitung server).
- **Kolom diisi server**: `created_at`, `updated_at`, `created_by`, `updated_by` (dan kolom keamanan `app_user`) diabaikan bila dikirim klien; `updated_at` diisi server saat data diubah.
- **Saldo deposit** (sekarang satu tabel ledger `deposit`): `GET /api/v1/saldo/deposit?jenis=MASKAPAI&maskapai_id=1&port_id=1` — mengembalikan total deposit, total pemakaian, koreksi, pending, dan sisa.
- **Nomor dokumen otomatis**: `POST /api/v1/document-counter/next` dengan body `{ port_id, doc_type, periode_key }` — mengambil nomor urut berikutnya dari `document_counter` secara atomik (aman balapan), sesuai desain skema.
- **Field sensitif**: `password_hash` pada `app_user` tidak pernah dikembalikan API dan tidak bisa diisi klien — password hanya diatur lewat `/api/v1/pengguna` & `/api/v1/auth/ganti-password`.
- **Tabel internal** `auth_refresh_token` & `audit_log` tidak menjadi endpoint CRUD (dikecualikan di `tools/generate.py`).

Kelompok resource mengikuti seksi skema: **sistem** (employee, company, menu, aksi, app_role, role_permission, app_user, user_port_access, document_counter, …), **master-data** (kota, area, port, jenis_specific_cargo, group_maskapai, maskapai + anaknya, konsumen + diskon, vendor, vendor_ra, akun + saldo_awal), **rates** (32 resource: incoming/outgoing warehouse, RA, loading, maskapai pokok/jual/vendor, promo, door), **cargo** (stok_smu_batch, stok_smu, biaya_komponen, tt_outgoing + 4 anak, tt_incoming + smu, checklist_incoming), **finance** (pembayaran_tunai, penagihan + detail/biaya/koreksi, pembayaran + detail/rincian, deposit, checklist_maskapai, checklist_do), **accounting** (periode_akuntansi, jurnal + detail, rekonsiliasi_bank, default_akun, laporan_grup, akun_eliminasi), **absensi** (shift + roster, attendance, approval_request). Daftar lengkap ada di Swagger.

## Perubahan dari versi skema lama (penting untuk frontend)

- `kota` sekarang PK `id` (kode tetap unik) — semua FK kota memakai id angka.
- `maskapai_penerbangan` → `maskapai`; `kode_akun` → `akun` (PK `id`, `no_akun` unik).
- Penagihan 4 tabel → satu `penagihan` + `penagihan_detail` + `penagihan_detail_biaya` + koreksi; Pembayaran serupa (`pembayaran`, `pembayaran_detail`, `pembayaran_rincian`).
- Deposit 4 tabel → satu tabel `deposit` dengan kolom `jenis` + `tipe`.
- Biaya TT Outgoing sekarang baris per komponen (`tt_outgoing_biaya` + master `biaya_komponen`), bukan kolom lebar.
- Status memakai ENUM uppercase (`BELUM/DITAGIH/LUNAS/SEBAGIAN`, `PENDING/SUDAH_PROSES`, dst.) — divalidasi API (422 bila di luar daftar).
- Kolom generated (`kelas_key` di rate kota) bersifat read-only dari API.

## Standar yang diterapkan

- **Envelope respons seragam**: `{ success, data, meta, requestId }`; error `{ success:false, error:{ code, message, details }, requestId }`. `details` berupa daftar `{ field, message }` — untuk detail anak, `field` memakai path seperti `ketentuan.0.jenis` (cocok dengan React Hook Form). Pesan SQL mentah tidak pernah dikirim ke klien. Setiap respons membawa header `X-Request-Id`.
- **Pagination** untuk semua list: `page`/`limit` (maks 100, diatur di `.env`), meta berisi `total` & `totalPages`, urutan stabil (tiebreaker primary key).
- **Rate limit** (`express-rate-limit`): global 1000 req/15 menit/IP dan khusus tulis 300 req/15 menit/IP (atur di `.env`). Respons 429 berkode `RATE_LIMITED`; header `RateLimit-*` selalu dikirim.
- **Idempotency**: kirim header `Idempotency-Key: <uuid>` pada POST/PUT/PATCH/DELETE. Request ulang dengan key + body sama mengembalikan respons pertama (header `Idempotent-Replay: true`) tanpa membuat data dobel; key sama dengan body berbeda ditolak 409. Kunci dicatat **sebelum** request diproses, jadi request serentak dengan key yang sama hanya diproses sekali (yang lain mendapat 409 `IDEMPOTENCY_IN_PROGRESS`). Kunci disimpan 24 jam di tabel `idempotency_keys`; respons 5xx melepas kuncinya agar bisa dicoba ulang.
- **Transaksi database** untuk semua dokumen header-detail dan pengambilan nomor dokumen.
- **Validasi & whitelist field**: field tak dikenal diabaikan, tipe dikonversi & divalidasi (termasuk anggota ENUM), field wajib sesuai skema (422 bila salah). Error FK/duplikat/CHECK dipetakan ke kode yang jelas (409/422).
- **Keamanan & performa**: Helmet, CORS hanya untuk origin di `CORS_ORIGIN` (dipisah koma, bawaan `http://localhost:5173`, dengan credentials), `TRUST_PROXY` (jumlah proxy di depan server, bawaan 0), Swagger mati saat `NODE_ENV=production` kecuali `SWAGGER_ENABLED=true`, compression, batas body 2 MB, connection pool MySQL (atur `DB_POOL_LIMIT`), graceful shutdown, field password tidak pernah tampil di respons.
- Uang DECIMAL dikembalikan **dan sebaiknya dikirim** sebagai **string** (`"1500000.50"`) — angka JSON di atas ±15 digit sudah kehilangan presisi sebelum sampai server. Saldo dihitung di SQL, bukan dengan float.
- **Zona waktu**: koneksi database memakai UTC; semua `DATETIME` yang dikembalikan API adalah waktu UTC.

## Struktur proyek

```
database/
  dmk_schema.sql        skema resmi dari atasan (referensi, apa adanya)
  data_awal.sql         data awal hak akses: 17 aksi, 82 menu, menu × aksi, role ADMIN + izinnya
  dmk_erp_mysql.sql     file impor gabungan (CREATE DATABASE + skema + idempotency_keys + data awal) [GENERATED]
  seed_contoh.sql       data contoh kecil
src/
  app.js  server.js
  config/  db.js (pool mysql2) · resources.js (GENERATED: definisi 97 resource) · swagger.js
  config/  origins.ts (daftar origin CORS)
  config/  akses.ts (pemetaan resource → menu, pembeda jenis, tabel anak yang tetap terbuka)
  auth/    password.ts (scrypt & aturan password) · token.ts (JWT & cookie refresh) · middleware.ts (wajib login) · routes.ts (/auth) · pengguna.ts (/pengguna) · izin.ts (cek menu × aksi) · port.ts (cakupan port) · audit.ts (audit log) · hak-akses.ts (/hak-akses)
  scripts/ buat-admin.ts
  middleware/ rateLimit.js · idempotency.js · errorHandler.js
  routes/  resources.js (router CRUD generik) · saldo.js · counter.js
  services/ crudService.js (list/get/create/update/delete + transaksi anak rekursif)
  utils/   http.js (envelope & pemetaan error) · query.js (filter/pagination/validasi/ENUM)
test/
  helpers.ts      — reset database dmk_erp_test & muat app
  crud.test.ts    — tes perilaku inti CRUD generik (node:test + Supertest)
  celah.test.ts   — tes celah yang ditutup (kolom server, baca-saja, anak per baris, idempotency, format error, desimal, CORS)
  sistem.test.ts  — tes modul Sistem & Hak Akses
tools/
  generate.py  — regenerasi resources.js + file impor dari database/dmk_schema.sql + database/data_awal.sql
```

Catatan: `src/config/resources.js` dan `database/dmk_erp_mysql.sql` di-generate dari `database/dmk_schema.sql` + `database/data_awal.sql`. Bila skema atau data awal diperbarui: timpa kedua berkas itu dengan versi terbaru, lalu jalankan `python tools/generate.py` (Python 3; di Laragon tersedia di `D:\laragon\bin\python\`).

## Yang belum ada (tahap berikutnya)

- **Cetak TT & SMU** — ditunda (cara cetak belum diputuskan).

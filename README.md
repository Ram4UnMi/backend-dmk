# Backend DMK ERP — Express.js + MySQL (Laragon)

Backend untuk ERP **PT. Dian Mega Kurnia (DMK System)**. Sejak 26 Nov 2026 backend ini mengikuti **skema resmi dari atasan** (`database/dmk_schema.sql`, MySQL 8.0+, 96 tabel) — menggantikan skema rekonstruksi screenshot versi sebelumnya. Pola CRUD setiap modul tetap mengikuti keterangan pada screenshot di ZIP (Master Data, Rates, Cargo, Finance, dan sub-babnya seperti Konsumen, Port, Maskapai, dst.), ditambah modul baru dari skema resmi: Sistem (user/role/permission), Accounting, dan Absensi.

## Cara jalan (localhost, Laragon)

1. **Nyalakan MySQL** di Laragon (Start All). Skema menargetkan **MySQL 8.0+** (bawaan Laragon). Catatan: MariaDB **tidak** kompatibel penuh — 2 kolom generated `kelas_key` (di `rate_maskapai_pokok_kota` & `rate_maskapai_jual_kota`) memakai `IFNULL(...)` yang ditolak MariaDB; selain itu seluruh skema berjalan juga di MariaDB (terverifikasi saat pengujian backend dengan salinan uji yang disesuaikan khusus untuk 2 kolom itu).
2. **Impor database**: buka TablePlus / phpMyAdmin / HeidiSQL, jalankan file:
   - `database/dmk_erp_mysql.sql` — file gabungan siap impor: membuat database `dmk_erp`, berisi skema resmi apa adanya + tabel backend `idempotency_keys` (wajib).
   - `database/seed_contoh.sql` — data contoh kecil untuk mencoba endpoint (opsional).
   - `database/dmk_schema.sql` — salinan persis file skema dari atasan, untuk referensi (tidak perlu diimpor terpisah).
3. **Siapkan env**: salin `.env.example` menjadi `.env` (default sudah sesuai Laragon: `root`, tanpa password, port 3306).
4. **Install & run**:
   ```bash
   npm install
   npm run dev        # atau: npm start
   ```
5. Buka:
   - Swagger (dokumentasi untuk frontend): **http://localhost:3000/api-docs**
   - Spec mentah: http://localhost:3000/api-docs.json
   - Health check: http://localhost:3000/health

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

- **Primary key komposit** (24 tabel, mis. `role_permission`, `rate_incoming_wh_surcharge`, `default_akun`): id pada URL adalah gabungan nilai PK dipisah koma sesuai urutan kolom PK — contoh `GET /api/v1/role-permission/1,2,VIEW`. Urutan kolomnya tertulis di Swagger tiap endpoint.
- **Filter list**: query param nama kolom apa pun = filter exact (`?kota_id=1`), suffix operator `__gte __lte __gt __lt __ne __like` (`?grand_total__gte=1000000`, `?tgl_outgoing__gte=2026-01-01`).
- **Dokumen header-detail** (TT Outgoing/Incoming, Penagihan, Pembayaran, Jurnal, Maskapai, Konsumen, Akun, Rates, Promo, Shift): kirim array detail dalam body yang sama — disimpan dalam **satu transaksi** (gagal satu, batal semua). Nama array sesuai Swagger, contoh TT Outgoing: `barang`, `biaya`, `checklist`, `warehouse`; Penagihan: `detail`, `koreksi`; cucu ikut rekursif (mis. `detail[].biaya` untuk `penagihan_detail_biaya`). Pada PUT/PATCH, array yang dikirim **menggantikan** detail lama.
- **Saldo deposit** (sekarang satu tabel ledger `deposit`): `GET /api/v1/saldo/deposit?jenis=MASKAPAI&maskapai_id=1&port_id=1` — mengembalikan total deposit, total pemakaian, koreksi, pending, dan sisa.
- **Nomor dokumen otomatis**: `POST /api/v1/document-counter/next` dengan body `{ port_id, doc_type, periode_key }` — mengambil nomor urut berikutnya dari `document_counter` secara atomik (aman balapan), sesuai desain skema.
- **Field sensitif**: `password_hash` & `password_legacy` pada `app_user` tidak pernah dikembalikan API (tetap bisa diisi lewat POST/PUT).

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

- **Envelope respons seragam**: `{ success, data, meta, requestId }`; error `{ success:false, error:{ code, message, details }, requestId }`. Setiap respons membawa header `X-Request-Id`.
- **Pagination** untuk semua list: `page`/`limit` (maks 100, diatur di `.env`), meta berisi `total` & `totalPages`, urutan stabil (tiebreaker primary key).
- **Rate limit** (`express-rate-limit`): global 1000 req/15 menit/IP dan khusus tulis 300 req/15 menit/IP (atur di `.env`). Respons 429 berkode `RATE_LIMITED`; header `RateLimit-*` selalu dikirim.
- **Idempotency**: kirim header `Idempotency-Key: <uuid>` pada POST/PUT/PATCH/DELETE. Request ulang dengan key + body sama mengembalikan respons pertama (header `Idempotent-Replay: true`) tanpa membuat data dobel; key sama dengan body berbeda ditolak 409. Kunci disimpan 24 jam di tabel `idempotency_keys`.
- **Transaksi database** untuk semua dokumen header-detail dan pengambilan nomor dokumen.
- **Validasi & whitelist field**: field tak dikenal diabaikan, tipe dikonversi & divalidasi (termasuk anggota ENUM), field wajib sesuai skema (422 bila salah). Error FK/duplikat/CHECK dipetakan ke kode yang jelas (409/422).
- **Keamanan & performa**: Helmet, CORS (atur `CORS_ORIGIN`), compression, batas body 2 MB, connection pool MySQL (atur `DB_POOL_LIMIT`), graceful shutdown, field password tidak pernah tampil di respons.
- Uang DECIMAL dikembalikan sebagai **string** dari API (presisi aman, tidak dibulatkan float).

## Struktur proyek

```
database/
  dmk_schema.sql        skema resmi dari atasan (referensi, apa adanya)
  dmk_erp_mysql.sql     file impor gabungan (CREATE DATABASE + skema + idempotency_keys) [GENERATED]
  seed_contoh.sql       data contoh kecil
src/
  app.js  server.js
  config/  db.js (pool mysql2) · resources.js (GENERATED: definisi 96 resource) · swagger.js
  middleware/ rateLimit.js · idempotency.js · errorHandler.js
  routes/  resources.js (router CRUD generik) · saldo.js · counter.js
  services/ crudService.js (list/get/create/update/delete + transaksi anak rekursif)
  utils/   http.js (envelope & pemetaan error) · query.js (filter/pagination/validasi/ENUM)
tools/
  generate.py  — regenerasi resources.js + file impor dari dmk_schema.sql atasan
```

Catatan: `src/config/resources.js` dan `database/dmk_erp_mysql.sql` di-generate dari satu sumber kebenaran (file skema atasan di `~/workspace/user/files/dmk_schema.sql`; salin file terbaru ke `database/dmk_schema.sql` lalu sesuaikan path di `tools/generate.py` bila skema diperbarui, lalu jalankan `python3 tools/generate.py`).

## Yang belum ada (tahap berikutnya)

- **Login & otorisasi**: tabelnya sudah ada di skema (`app_user`, `app_role`, `role_permission`, `user_port_access`) dan CRUD-nya tersedia, tetapi endpoint login JWT + penegakan permission per menu/aksi belum dibuat.
- **Mesin hitung tarif otomatis** dari tabel Rates saat membuat TT — endpoint CRUD Rates-nya sudah ada; mesin hitungnya belum.
- `maskapai_berat_minim_khusus` menempel ke `maskapai_ketentuan` (bukan langsung ke `maskapai`), jadi ia resource mandiri: `GET/POST /api/v1/maskapai-berat-minim-khusus`.

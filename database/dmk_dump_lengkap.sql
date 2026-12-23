-- =====================================================================
-- DMK ERP - SQL DUMP LENGKAP (komputer kosong, sekali impor)
-- =====================================================================
-- Skenario: komputer supervisor yang masih kosong. Database-nya SUDAH
-- dibuat di TablePlus, jadi file ini TIDAK berisi CREATE DATABASE dan
-- TIDAK berisi USE: pilih dulu database tujuan di TablePlus sampai
-- terpilih, baru impor file ini SEKALI.
--
-- Isi file ini, berurutan:
--   1. Skema 100 tabel + relasi (termasuk idempotency_keys).
--   2. Migrasi PJKP2U/CIS (kolom tt_outgoing.pjkp2u_cis_kg +
--      komponen biaya PJKP2U).
--   3. Migrasi 5 item backend (diskon berperiode, port.maps_url,
--      2 tabel handling per maskapai, biaya_lain surcharge).
--   4. Data awal (13 port, head office SUB01, komponen biaya).
--   5. Role & hak akses (aksi, menu, role ADMIN, izin) + izin
--      EXPORT menu Maskapai Jual untuk ekspor Excel.
--   6. Data dummy 3 cabang: SUB01 (Surabaya 1), KLT01 (Klaten),
--      BTU01 (Batu), berpenanda DUMMY/[DUMMY].
-- Hasil akhir: 102 tabel terisi data awal + dummy, siap dicek.
--
-- SESUDAH IMPOR, buat akun admin lewat script backend (dump ini
-- TIDAK memuat akun/password/hash apa pun):
--   npm run buat-admin -- admin SUB01
-- Password sementara ditampilkan sekali oleh script itu dan wajib
-- diganti saat login pertama; simpan sendiri, jangan lewat chat.
--
-- PERINGATAN:
-- - File ini MENIMPA tabel-tabel DMK di database terpilih beserta
--   datanya. Pakai hanya untuk database kosong/pengembangan yang
--   memang mau diisi dari nol. Backup dulu bila ada data penting.
-- - Data dummy hanya untuk cek tampilan/data. JANGAN dipakai
--   production; bersihkan dengan impor ulang skema ke database
--   pengembangan bila sudah tidak perlu.
-- - Catatan untuk supervisor: dump ini mencerminkan skema resmi
--   DITAMBAH migrasi PJKP2U/CIS dan migrasi 5 item yang belum tentu
--   sudah masuk skema utama (folder database/ dipegang supervisor).
--   Agar database baru/test berikutnya konsisten, perubahan migrasi
--   itu perlu dimasukkan ke skema utama.
-- - Target MySQL 8.0+ (Laragon). File ini tidak membuat/memilih
--   database.
-- =====================================================================

SET NAMES utf8mb4;

-- Tabel handling per maskapai dari migrasi 5 item tidak termasuk 100
-- tabel skema asal; dihapus dulu di sini agar impor ulang dump ini ke
-- database pengembangan yang sama tidak menyisakan data lama.
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS rate_outgoing_wh_handling_pokok_maskapai;
DROP TABLE IF EXISTS rate_incoming_wh_handling_maskapai;
SET FOREIGN_KEY_CHECKS = 1;


-- =====================================================================
-- BAGIAN 1: SKEMA 100 TABEL + RELASI
-- (sumber: dmk_schema_timpa.sql)
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Hapus tabel lama (urutan aman karena FOREIGN_KEY_CHECKS mati)
DROP TABLE IF EXISTS `kota`;
DROP TABLE IF EXISTS `area`;
DROP TABLE IF EXISTS `company`;
DROP TABLE IF EXISTS `port`;
DROP TABLE IF EXISTS `employee`;
DROP TABLE IF EXISTS `menu`;
DROP TABLE IF EXISTS `aksi`;
DROP TABLE IF EXISTS `menu_aksi`;
DROP TABLE IF EXISTS `app_role`;
DROP TABLE IF EXISTS `role_permission`;
DROP TABLE IF EXISTS `app_user`;
DROP TABLE IF EXISTS `user_port_access`;
DROP TABLE IF EXISTS `auth_refresh_token`;
DROP TABLE IF EXISTS `document_counter`;
DROP TABLE IF EXISTS `audit_log`;
DROP TABLE IF EXISTS `jenis_specific_cargo`;
DROP TABLE IF EXISTS `group_maskapai`;
DROP TABLE IF EXISTS `maskapai`;
DROP TABLE IF EXISTS `maskapai_ketentuan`;
DROP TABLE IF EXISTS `maskapai_berat_minim_khusus`;
DROP TABLE IF EXISTS `maskapai_range_kg`;
DROP TABLE IF EXISTS `maskapai_surcharge_specific`;
DROP TABLE IF EXISTS `maskapai_surcharge_heavy`;
DROP TABLE IF EXISTS `konsumen`;
DROP TABLE IF EXISTS `konsumen_maskapai_diskon`;
DROP TABLE IF EXISTS `vendor`;
DROP TABLE IF EXISTS `vendor_ra`;
DROP TABLE IF EXISTS `akun`;
DROP TABLE IF EXISTS `akun_saldo_awal`;
DROP TABLE IF EXISTS `rate_incoming_wh`;
DROP TABLE IF EXISTS `rate_incoming_wh_surcharge`;
DROP TABLE IF EXISTS `rate_incoming_wh_handling`;
DROP TABLE IF EXISTS `rate_outgoing_wh`;
DROP TABLE IF EXISTS `rate_outgoing_wh_surcharge`;
DROP TABLE IF EXISTS `rate_outgoing_wh_handling_pokok`;
DROP TABLE IF EXISTS `rate_outgoing_wh_handling_jual`;
DROP TABLE IF EXISTS `rate_outgoing_wh_handling_jual_kota`;
DROP TABLE IF EXISTS `rate_outgoing_wh_jual_khusus`;
DROP TABLE IF EXISTS `rate_outgoing_wh_jual_khusus_admin`;
DROP TABLE IF EXISTS `rate_ra_pokok`;
DROP TABLE IF EXISTS `rate_ra_pokok_specific`;
DROP TABLE IF EXISTS `rate_ra_jual`;
DROP TABLE IF EXISTS `rate_ra_jual_specific`;
DROP TABLE IF EXISTS `rate_loading`;
DROP TABLE IF EXISTS `rate_loading_specific`;
DROP TABLE IF EXISTS `rate_maskapai_pokok`;
DROP TABLE IF EXISTS `rate_maskapai_pokok_kota`;
DROP TABLE IF EXISTS `rate_maskapai_pokok_premi`;
DROP TABLE IF EXISTS `rate_maskapai_pokok_charge`;
DROP TABLE IF EXISTS `rate_maskapai_pokok_charge_kota`;
DROP TABLE IF EXISTS `rate_maskapai_pokok_surcharge`;
DROP TABLE IF EXISTS `rate_maskapai_pokok_surcharge_kota`;
DROP TABLE IF EXISTS `rate_maskapai_jual`;
DROP TABLE IF EXISTS `rate_maskapai_jual_kota`;
DROP TABLE IF EXISTS `rate_maskapai_jual_surcharge`;
DROP TABLE IF EXISTS `rate_maskapai_vendor`;
DROP TABLE IF EXISTS `rate_maskapai_vendor_kota`;
DROP TABLE IF EXISTS `promo_maskapai`;
DROP TABLE IF EXISTS `promo_maskapai_kota`;
DROP TABLE IF EXISTS `rate_door_ambil`;
DROP TABLE IF EXISTS `rate_door_kirim`;
DROP TABLE IF EXISTS `stok_smu_batch`;
DROP TABLE IF EXISTS `stok_smu`;
DROP TABLE IF EXISTS `biaya_komponen`;
DROP TABLE IF EXISTS `tt_outgoing`;
DROP TABLE IF EXISTS `tt_outgoing_barang`;
DROP TABLE IF EXISTS `tt_outgoing_biaya`;
DROP TABLE IF EXISTS `tt_outgoing_checklist`;
DROP TABLE IF EXISTS `tt_outgoing_warehouse`;
DROP TABLE IF EXISTS `tt_incoming`;
DROP TABLE IF EXISTS `tt_incoming_smu`;
DROP TABLE IF EXISTS `checklist_incoming`;
DROP TABLE IF EXISTS `pembayaran_tunai`;
DROP TABLE IF EXISTS `pembayaran_tunai_detail`;
DROP TABLE IF EXISTS `penagihan`;
DROP TABLE IF EXISTS `penagihan_detail`;
DROP TABLE IF EXISTS `penagihan_detail_biaya`;
DROP TABLE IF EXISTS `penagihan_koreksi`;
DROP TABLE IF EXISTS `penagihan_koreksi_detail`;
DROP TABLE IF EXISTS `pembayaran`;
DROP TABLE IF EXISTS `pembayaran_rincian`;
DROP TABLE IF EXISTS `pembayaran_detail`;
DROP TABLE IF EXISTS `deposit`;
DROP TABLE IF EXISTS `checklist_maskapai`;
DROP TABLE IF EXISTS `checklist_do`;
DROP TABLE IF EXISTS `periode_akuntansi`;
DROP TABLE IF EXISTS `jurnal`;
DROP TABLE IF EXISTS `jurnal_detail`;
DROP TABLE IF EXISTS `rekonsiliasi_bank`;
DROP TABLE IF EXISTS `rekonsiliasi_bank_detail`;
DROP TABLE IF EXISTS `default_akun`;
DROP TABLE IF EXISTS `default_akun_kas_bank`;
DROP TABLE IF EXISTS `laporan_grup`;
DROP TABLE IF EXISTS `laporan_grup_akun`;
DROP TABLE IF EXISTS `akun_eliminasi`;
DROP TABLE IF EXISTS `shift`;
DROP TABLE IF EXISTS `shift_roster`;
DROP TABLE IF EXISTS `attendance`;
DROP TABLE IF EXISTS `approval_request`;
DROP TABLE IF EXISTS `idempotency_keys`;

-- ============================================================
-- DMK SYSTEM - KERANGKA DATABASE (MySQL 8.0+)
-- Disusun dari screenshot DMK System v2.2.22.0
-- Status: rekonstruksi, belum diadu dengan DB lama
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- 1. SISTEM, LOKASI, PENGGUNA
-- ============================================================

CREATE TABLE kota (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode            VARCHAR(10)  NOT NULL UNIQUE,
    nama            VARCHAR(150) NOT NULL,
    mail_to         TEXT,
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE area (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kota_id         BIGINT UNSIGNED,
    kode            VARCHAR(20)  NOT NULL UNIQUE,
    nama            VARCHAR(150) NOT NULL,
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME,
    FOREIGN KEY (kota_id) REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE company (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode            VARCHAR(20)  NOT NULL UNIQUE,
    nama            VARCHAR(150) NOT NULL,
    npwp            VARCHAR(30),
    alamat          TEXT,
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    updated_at      DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE port (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode            VARCHAR(20)  NOT NULL UNIQUE,
    inisial         VARCHAR(10)  NOT NULL UNIQUE,
    kategori        ENUM('CENTER','AGENT') NOT NULL,
    head_office_id  BIGINT UNSIGNED,
    company_id      BIGINT UNSIGNED,
    nama            VARCHAR(150) NOT NULL,
    alamat          TEXT,
    kota            VARCHAR(100),
    telp            VARCHAR(50),
    fax             VARCHAR(50),
    kontak_person   VARCHAR(100),
    email           VARCHAR(100),
    no_hp1          VARCHAR(30),
    no_hp2          VARCHAR(30),
    lat             DECIMAL(10,7),
    lng             DECIMAL(10,7),
    radius_m        INT          NOT NULL DEFAULT 100,
    zona_waktu      ENUM('Asia/Jakarta','Asia/Makassar','Asia/Jayapura') NOT NULL DEFAULT 'Asia/Jakarta',
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME,
    FOREIGN KEY (head_office_id) REFERENCES port(id),
    FOREIGN KEY (company_id)     REFERENCES company(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE employee (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nik             VARCHAR(30)  NOT NULL UNIQUE,
    nama            VARCHAR(150) NOT NULL,
    port_id         BIGINT UNSIGNED NOT NULL,
    supervisor_id   BIGINT UNSIGNED,
    jabatan         VARCHAR(100),
    no_hp           VARCHAR(30),
    email           VARCHAR(100),
    tgl_masuk       DATE,
    tgl_keluar      DATE,
    foto_path       VARCHAR(255),
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME,
    KEY idx_employee_supervisor (supervisor_id),
    KEY idx_employee_port (port_id),
    FOREIGN KEY (port_id)       REFERENCES port(id),
    FOREIGN KEY (supervisor_id) REFERENCES employee(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE menu (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode        VARCHAR(50)  NOT NULL UNIQUE,
    nama        VARCHAR(100) NOT NULL,
    parent_id   BIGINT UNSIGNED,
    modul       VARCHAR(30)  NOT NULL,
    urutan      SMALLINT     NOT NULL DEFAULT 0,
    is_aktif    TINYINT(1)   NOT NULL DEFAULT 1,
    KEY idx_menu_parent (parent_id),
    FOREIGN KEY (parent_id) REFERENCES menu(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE aksi (
    kode        VARCHAR(20)  PRIMARY KEY,
    nama        VARCHAR(50)  NOT NULL,
    urutan      SMALLINT     NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE menu_aksi (
    menu_id     BIGINT UNSIGNED NOT NULL,
    aksi_kode   VARCHAR(20)     NOT NULL,
    PRIMARY KEY (menu_id, aksi_kode),
    FOREIGN KEY (menu_id)   REFERENCES menu(id) ON DELETE CASCADE,
    FOREIGN KEY (aksi_kode) REFERENCES aksi(kode)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE app_role (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode        VARCHAR(30)  NOT NULL UNIQUE,
    nama        VARCHAR(100) NOT NULL,
    keterangan  TEXT,
    is_aktif    TINYINT(1)   NOT NULL DEFAULT 1,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE role_permission (
    role_id     BIGINT UNSIGNED NOT NULL,
    menu_id     BIGINT UNSIGNED NOT NULL,
    aksi_kode   VARCHAR(20)     NOT NULL,
    PRIMARY KEY (role_id, menu_id, aksi_kode),
    FOREIGN KEY (role_id)   REFERENCES app_role(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_id)   REFERENCES menu(id) ON DELETE CASCADE,
    FOREIGN KEY (aksi_kode) REFERENCES aksi(kode)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE app_user (
    id                   BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    employee_id          BIGINT UNSIGNED,
    role_id              BIGINT UNSIGNED,
    username             VARCHAR(50)  NOT NULL UNIQUE,
    password_hash        VARCHAR(255) NOT NULL,
    password_changed_at  DATETIME,
    must_change_password TINYINT(1)   NOT NULL DEFAULT 0,
    failed_login_count   SMALLINT     NOT NULL DEFAULT 0,
    locked_until         DATETIME,
    port_id              BIGINT UNSIGNED NOT NULL,
    is_head_office       TINYINT(1)   NOT NULL DEFAULT 0,
    is_aktif             TINYINT(1)   NOT NULL DEFAULT 1,
    last_login_at        DATETIME,
    created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME,
    FOREIGN KEY (employee_id) REFERENCES employee(id),
    FOREIGN KEY (role_id)     REFERENCES app_role(id),
    FOREIGN KEY (port_id)     REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE user_port_access (
    user_id         BIGINT UNSIGNED NOT NULL,
    port_id         BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (user_id, port_id),
    FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE,
    FOREIGN KEY (port_id) REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE auth_refresh_token (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT UNSIGNED NOT NULL,
    family_id   CHAR(36)     NOT NULL,
    token_hash  CHAR(64)     NOT NULL UNIQUE,
    klien       ENUM('WEB','MOBILE') NOT NULL,
    ip          VARCHAR(45),
    user_agent  VARCHAR(255),
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at  DATETIME     NOT NULL,
    used_at     DATETIME,
    revoked_at  DATETIME,
    KEY idx_rt_user (user_id),
    KEY idx_rt_family (family_id),
    FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE document_counter (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id         BIGINT UNSIGNED NOT NULL,
    doc_type        VARCHAR(20)  NOT NULL,
    periode_key     VARCHAR(10)  NOT NULL,
    last_number     BIGINT       NOT NULL DEFAULT 0,
    updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_doc_counter (port_id, doc_type, periode_key),
    FOREIGN KEY (port_id) REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE audit_log (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    waktu       DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    kategori    ENUM('DATA','AUTH') NOT NULL,
    aksi        VARCHAR(30)  NOT NULL,
    user_id     BIGINT UNSIGNED,
    username    VARCHAR(50),
    port_id     BIGINT UNSIGNED,
    tabel       VARCHAR(64),
    record_id   VARCHAR(100),
    sebelum     JSON,
    sesudah     JSON,
    request_id  VARCHAR(64),
    ip          VARCHAR(45),
    KEY idx_audit_record (tabel, record_id),
    KEY idx_audit_user_waktu (user_id, waktu),
    KEY idx_audit_waktu (waktu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 2. MASTER DATA
-- ============================================================

CREATE TABLE jenis_specific_cargo (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode            VARCHAR(20)  NOT NULL UNIQUE,
    nama            VARCHAR(255) NOT NULL,
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    updated_at      DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE group_maskapai (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode                    VARCHAR(20)  NOT NULL UNIQUE,
    nama                    VARCHAR(150) NOT NULL,
    format_smu              VARCHAR(50),
    tipe_deposit            ENUM('TANPA_DEPOSIT','DEPOSIT_PENAGIHAN','DEPOSIT_CHECKLIST'),
    beli_dari_vendor        TINYINT(1)   NOT NULL DEFAULT 0,
    ada_biaya_loading       TINYINT(1)   NOT NULL DEFAULT 0,
    divisor_berat_volume    INT          NOT NULL DEFAULT 6000,
    is_aktif                TINYINT(1)   NOT NULL DEFAULT 1,
    created_at              DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE maskapai (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode                VARCHAR(20)  NOT NULL UNIQUE,
    port_id             BIGINT UNSIGNED NOT NULL,
    group_maskapai_id   BIGINT UNSIGNED NOT NULL,
    nama                VARCHAR(150) NOT NULL,
    tampilan_report     VARCHAR(150),
    format_smu          VARCHAR(50),
    fs_berat_minim_kg   DECIMAL(12,3) NOT NULL DEFAULT 0,
    pembulatan_berat_volume ENUM('ROUND_UP','ROUND_DOWN','ROUND_HALF'),
    penghitungan_surcharge  VARCHAR(40),
    berat_minim_kg          DECIMAL(12,3) NOT NULL DEFAULT 0,
    tipe_hitung_smu_per_kg  TINYINT       NOT NULL DEFAULT 1,
    is_aktif            TINYINT(1)   NOT NULL DEFAULT 1,
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME,
    KEY idx_maskapai_group (group_maskapai_id),
    KEY idx_maskapai_port (port_id),
    CHECK (tipe_hitung_smu_per_kg IN (1,2,3)),
    FOREIGN KEY (port_id)           REFERENCES port(id),
    FOREIGN KEY (group_maskapai_id) REFERENCES group_maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE maskapai_ketentuan (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    maskapai_id             BIGINT UNSIGNED NOT NULL,
    jenis                   ENUM('DIRECT','TRANSIT') NOT NULL,
    max_koli_per_smu        INT           NOT NULL DEFAULT 0,
    berat_max_per_smu_kg    DECIMAL(12,3) NOT NULL DEFAULT 0,
    berat_max_per_koli_kg   DECIMAL(12,3) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_mk (maskapai_id, jenis),
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE maskapai_berat_minim_khusus (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    kota_id         BIGINT UNSIGNED NOT NULL,
    berat_minim_kg  DECIMAL(12,3) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_mbmk (maskapai_id, kota_id),
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id)     REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE maskapai_range_kg (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    kode            VARCHAR(20) NOT NULL,
    range_awal_kg   DECIMAL(12,3) NOT NULL,
    range_akhir_kg  DECIMAL(12,3) NOT NULL,
    UNIQUE KEY uq_mrk (maskapai_id, kode),
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE maskapai_surcharge_specific (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    maskapai_id             BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    surcharge_persen        DECIMAL(7,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_mss (maskapai_id, jenis_specific_cargo_id),
    FOREIGN KEY (maskapai_id)             REFERENCES maskapai(id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE maskapai_surcharge_heavy (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    maskapai_id         BIGINT UNSIGNED NOT NULL,
    berat_min_kg        DECIMAL(12,3) NOT NULL DEFAULT 0,
    berat_max_kg        DECIMAL(12,3) NOT NULL DEFAULT 0,
    surcharge_persen    DECIMAL(7,4)  NOT NULL DEFAULT 0,
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE konsumen (
    id                          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode                        VARCHAR(20)  NOT NULL UNIQUE,
    port_id                     BIGINT UNSIGNED NOT NULL,
    nama                        VARCHAR(150) NOT NULL,
    nama_tagihan                VARCHAR(150),
    alamat                      TEXT,
    kota                        VARCHAR(100),
    telp                        VARCHAR(50),
    fax                         VARCHAR(50),
    kontak_person               VARCHAR(100),
    email                       VARCHAR(100),
    no_hp1                      VARCHAR(30),
    no_hp2                      VARCHAR(30),
    tipe_konsumen               VARCHAR(40),

    kena_harga_minim_outgoing   TINYINT(1)   NOT NULL DEFAULT 1,
    tampilan_tt_outgoing        VARCHAR(30),
    tampilan_biaya_dok_wh       VARCHAR(30),
    cetak_tt_incoming           TINYINT(1)   NOT NULL DEFAULT 0,
    cetak_tt_outgoing           TINYINT(1)   NOT NULL DEFAULT 0,
    pisah_tt_oug_smu_wh         TINYINT(1)   NOT NULL DEFAULT 0,
    input_berat                 ENUM('RINCI','GLOBAL'),
    batas_max_piutang           DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn_kategori                ENUM('TIDAK_ADA','BESARAN_TERTENTU','UMUM') NOT NULL DEFAULT 'BESARAN_TERTENTU',
    perhitungan_ppn_outgoing    VARCHAR(30),
    pph_handling_mode           ENUM('TIDAK_ADA','PERSEN_2','MANUAL') NOT NULL DEFAULT 'TIDAK_ADA',
    perhitungan_pph_outgoing    VARCHAR(30),
    update_ra_sesuai_vendor     TINYINT(1)   NOT NULL DEFAULT 0,
    tampilkan_biaya_ra          TINYINT(1)   NOT NULL DEFAULT 1,
    perhitungan_ppn_incoming    VARCHAR(30),
    potong_pph_incoming         TINYINT(1)   NOT NULL DEFAULT 0,
    tampilkan_handling_incoming TINYINT(1)   NOT NULL DEFAULT 1,

    disk_admin_wh_incoming      DECIMAL(20,4) NOT NULL DEFAULT 0,
    disk_wh_per_kg_incoming     DECIMAL(20,4) NOT NULL DEFAULT 0,
    disk_smu_per_kg_persen      DECIMAL(7,4)  NOT NULL DEFAULT 0,
    disk_allin_per_kg           DECIMAL(20,4) NOT NULL DEFAULT 0,
    disk_khusus_smu_persen      DECIMAL(7,4)  NOT NULL DEFAULT 0,

    pakai_deposit               TINYINT(1)    NOT NULL DEFAULT 0,
    saldo_awal_deposit          DECIMAL(20,4) NOT NULL DEFAULT 0,
    handling_outgoing_persen    DECIMAL(7,4)  NOT NULL DEFAULT 0,
    handling_outgoing_tampil    TINYINT(1)    NOT NULL DEFAULT 0,

    pajak_id_tipe               ENUM('NPWP','KTP'),
    pajak_id_nomor              VARCHAR(40),
    pajak_nama                  VARCHAR(150),
    pajak_alamat                TEXT,

    is_aktif                    TINYINT(1)    NOT NULL DEFAULT 1,
    created_at                  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                  DATETIME,
    KEY idx_konsumen_port (port_id),
    KEY idx_konsumen_nama (nama),
    FOREIGN KEY (port_id) REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE konsumen_maskapai_diskon (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    konsumen_id     BIGINT UNSIGNED NOT NULL,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    diskon_persen   DECIMAL(7,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_kmd (konsumen_id, maskapai_id),
    FOREIGN KEY (konsumen_id) REFERENCES konsumen(id) ON DELETE CASCADE,
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vendor (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode            VARCHAR(20)  NOT NULL UNIQUE,
    port_id         BIGINT UNSIGNED NOT NULL,
    nama            VARCHAR(150) NOT NULL,
    alamat          TEXT,
    kota            VARCHAR(100),
    telp            VARCHAR(50),
    fax             VARCHAR(50),
    kontak_person   VARCHAR(100),
    email           VARCHAR(100),
    no_hp1          VARCHAR(30),
    no_hp2          VARCHAR(30),
    ppn_kategori    ENUM('TIDAK_ADA','BESARAN_TERTENTU','UMUM') NOT NULL DEFAULT 'TIDAK_ADA',
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME,
    FOREIGN KEY (port_id) REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vendor_ra (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode            VARCHAR(20)  NOT NULL UNIQUE,
    port_id         BIGINT UNSIGNED NOT NULL,
    nama            VARCHAR(150) NOT NULL,
    alamat          TEXT,
    kota            VARCHAR(100),
    telp            VARCHAR(50),
    fax             VARCHAR(50),
    kontak_person   VARCHAR(100),
    email           VARCHAR(100),
    no_hp1          VARCHAR(30),
    no_hp2          VARCHAR(30),
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME,
    FOREIGN KEY (port_id) REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE akun (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_akun         VARCHAR(30)  NOT NULL UNIQUE,
    nama            VARCHAR(150) NOT NULL,
    parent_id       BIGINT UNSIGNED,
    tipe_akun       TINYINT      NOT NULL,
    normal_balance  CHAR(1)      NOT NULL,
    statement       CHAR(1)      NOT NULL,
    level           TINYINT      NOT NULL DEFAULT 1,
    is_postable     TINYINT(1)   NOT NULL DEFAULT 0,
    is_aktif        TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME,
    KEY idx_akun_parent (parent_id),
    CHECK (tipe_akun BETWEEN 1 AND 5),
    CHECK (normal_balance IN ('D','K')),
    CHECK (statement IN ('B','I')),
    FOREIGN KEY (parent_id) REFERENCES akun(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE akun_saldo_awal (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    akun_id         BIGINT UNSIGNED NOT NULL,
    port_id         BIGINT UNSIGNED NOT NULL,
    tahun           SMALLINT NOT NULL,
    tanggal         DATE     NOT NULL,
    debit           DECIMAL(20,4) NOT NULL DEFAULT 0,
    kredit          DECIMAL(20,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_asa (akun_id, port_id, tahun),
    FOREIGN KEY (akun_id) REFERENCES akun(id),
    FOREIGN KEY (port_id) REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 3. RATES - INCOMING
-- ============================================================

CREATE TABLE rate_incoming_wh (
    port_id                 BIGINT UNSIGNED PRIMARY KEY,
    pokok_biaya_admin       DECIMAL(20,4) NOT NULL DEFAULT 0,
    pokok_per_kg            DECIMAL(20,4) NOT NULL DEFAULT 0,
    pakai_deposit           TINYINT(1)    NOT NULL DEFAULT 0,
    pokok_biaya_print_smu   DECIMAL(20,4) NOT NULL DEFAULT 0,
    pokok_pjkp2u_per_kg     DECIMAL(20,4) NOT NULL DEFAULT 0,
    jual_biaya_admin        DECIMAL(20,4) NOT NULL DEFAULT 0,
    jual_per_kg             DECIMAL(20,4) NOT NULL DEFAULT 0,
    jual_tarif_berat_minim  DECIMAL(20,4) NOT NULL DEFAULT 0,
    updated_at              DATETIME,
    updated_by              BIGINT UNSIGNED,
    FOREIGN KEY (port_id)    REFERENCES port(id),
    FOREIGN KEY (updated_by) REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_incoming_wh_surcharge (
    port_id                 BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    surcharge_persen        DECIMAL(7,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, jenis_specific_cargo_id),
    FOREIGN KEY (port_id) REFERENCES rate_incoming_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_incoming_wh_handling (
    port_id             BIGINT UNSIGNED NOT NULL,
    group_maskapai_id   BIGINT UNSIGNED NOT NULL,
    handling_per_kg     DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, group_maskapai_id),
    FOREIGN KEY (port_id) REFERENCES rate_incoming_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (group_maskapai_id) REFERENCES group_maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 4. RATES - OUTGOING WAREHOUSE
-- ============================================================

CREATE TABLE rate_outgoing_wh (
    port_id                 BIGINT UNSIGNED PRIMARY KEY,
    pokok_biaya_admin       DECIMAL(20,4) NOT NULL DEFAULT 0,
    pokok_per_kg            DECIMAL(20,4) NOT NULL DEFAULT 0,
    pokok_void_dokumen      DECIMAL(20,4) NOT NULL DEFAULT 0,
    pokok_void_per_kg       DECIMAL(20,4) NOT NULL DEFAULT 0,
    pokok_pjkp2u_per_kg     DECIMAL(20,4) NOT NULL DEFAULT 0,
    jual_umum_per_kg        DECIMAL(20,4) NOT NULL DEFAULT 0,
    updated_at              DATETIME,
    updated_by              BIGINT UNSIGNED,
    FOREIGN KEY (port_id)    REFERENCES port(id),
    FOREIGN KEY (updated_by) REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_outgoing_wh_surcharge (
    port_id                 BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    surcharge_persen        DECIMAL(7,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, jenis_specific_cargo_id),
    FOREIGN KEY (port_id) REFERENCES rate_outgoing_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_outgoing_wh_handling_pokok (
    port_id             BIGINT UNSIGNED NOT NULL,
    group_maskapai_id   BIGINT UNSIGNED NOT NULL,
    handling_per_kg     DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, group_maskapai_id),
    FOREIGN KEY (port_id) REFERENCES rate_outgoing_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (group_maskapai_id) REFERENCES group_maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_outgoing_wh_handling_jual (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id         BIGINT UNSIGNED NOT NULL,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    biaya_umum      DECIMAL(20,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_rowhj (port_id, maskapai_id),
    FOREIGN KEY (port_id)     REFERENCES rate_outgoing_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_outgoing_wh_handling_jual_kota (
    handling_jual_id BIGINT UNSIGNED NOT NULL,
    kota_id          BIGINT UNSIGNED NOT NULL,
    handling_per_kg  DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (handling_jual_id, kota_id),
    FOREIGN KEY (handling_jual_id)
        REFERENCES rate_outgoing_wh_handling_jual(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id) REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_outgoing_wh_jual_khusus (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id         BIGINT UNSIGNED NOT NULL,
    konsumen_id     BIGINT UNSIGNED NOT NULL,
    biaya_wh_per_kg DECIMAL(20,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_rowjk (port_id, konsumen_id),
    FOREIGN KEY (port_id)     REFERENCES rate_outgoing_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (konsumen_id) REFERENCES konsumen(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_outgoing_wh_jual_khusus_admin (
    jual_khusus_id      BIGINT UNSIGNED NOT NULL,
    group_maskapai_id   BIGINT UNSIGNED NOT NULL,
    biaya_admin         DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (jual_khusus_id, group_maskapai_id),
    FOREIGN KEY (jual_khusus_id)
        REFERENCES rate_outgoing_wh_jual_khusus(id) ON DELETE CASCADE,
    FOREIGN KEY (group_maskapai_id) REFERENCES group_maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 5. RATES - RA (REGULATED AGENT) & LOADING
-- ============================================================

CREATE TABLE rate_ra_pokok (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id         BIGINT UNSIGNED NOT NULL,
    vendor_ra_id    BIGINT UNSIGNED NOT NULL,
    general_per_kg  DECIMAL(20,4) NOT NULL DEFAULT 0,
    heavy_per_kg    DECIMAL(20,4) NOT NULL DEFAULT 0,
    updated_at      DATETIME,
    UNIQUE KEY uq_rrp (port_id, vendor_ra_id),
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (vendor_ra_id) REFERENCES vendor_ra(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_ra_pokok_specific (
    rate_id                 BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    harga_pokok_per_kg      DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (rate_id, jenis_specific_cargo_id),
    FOREIGN KEY (rate_id) REFERENCES rate_ra_pokok(id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_ra_jual (
    port_id             BIGINT UNSIGNED PRIMARY KEY,
    general_per_kg      DECIMAL(20,4) NOT NULL DEFAULT 0,
    heavy_batas_kg      DECIMAL(12,3) NOT NULL DEFAULT 0,
    heavy_per_kg        DECIMAL(20,4) NOT NULL DEFAULT 0,
    updated_at          DATETIME,
    FOREIGN KEY (port_id) REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_ra_jual_specific (
    port_id                 BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    harga_jual_per_kg       DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, jenis_specific_cargo_id),
    FOREIGN KEY (port_id) REFERENCES rate_ra_jual(port_id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_loading (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id             BIGINT UNSIGNED NOT NULL,
    group_maskapai_id   BIGINT UNSIGNED NOT NULL,
    general_per_kg      DECIMAL(20,4) NOT NULL DEFAULT 0,
    general_per_koli    DECIMAL(20,4) NOT NULL DEFAULT 0,
    heavy_per_kg        DECIMAL(20,4) NOT NULL DEFAULT 0,
    heavy_per_koli      DECIMAL(20,4) NOT NULL DEFAULT 0,
    updated_at          DATETIME,
    UNIQUE KEY uq_rl (port_id, group_maskapai_id),
    FOREIGN KEY (port_id)           REFERENCES port(id),
    FOREIGN KEY (group_maskapai_id) REFERENCES group_maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_loading_specific (
    rate_id                 BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    harga_pokok_per_kg      DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_pokok_per_koli    DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (rate_id, jenis_specific_cargo_id),
    FOREIGN KEY (rate_id) REFERENCES rate_loading(id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 6. RATES - MASKAPAI POKOK (per GROUP MASKAPAI)
-- ============================================================

CREATE TABLE rate_maskapai_pokok (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id             BIGINT UNSIGNED NOT NULL,
    group_maskapai_id   BIGINT UNSIGNED NOT NULL,

    harga_pokok_dok     DECIMAL(20,4) NOT NULL DEFAULT 0,
    potongan_persen     DECIMAL(7,4)  NOT NULL DEFAULT 0,
    ppn_smu_persen      DECIMAL(7,4)  NOT NULL DEFAULT 0,
    ppn_komisi_persen   DECIMAL(7,4)  NOT NULL DEFAULT 0,
    pph_komisi_persen   DECIMAL(7,4)  NOT NULL DEFAULT 0,
    harga_pokok_void    DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn_smu_mode        ENUM('TANPA_PPN','TANPA_BIAYA_DOKUMEN','TERMASUK_BIAYA_DOKUMEN'),

    fs_berat_minim_kg       DECIMAL(12,3) NOT NULL DEFAULT 0,
    fs_tarif_berat_minim    DECIMAL(20,4) NOT NULL DEFAULT 0,
    fs_tarif_diatas_per_kg  DECIMAL(20,4) NOT NULL DEFAULT 0,
    dg_tarif_per_smu        DECIMAL(20,4) NOT NULL DEFAULT 0,

    updated_at          DATETIME,
    updated_by          BIGINT UNSIGNED,
    UNIQUE KEY uq_rmp (port_id, group_maskapai_id),
    FOREIGN KEY (port_id)           REFERENCES port(id),
    FOREIGN KEY (group_maskapai_id) REFERENCES group_maskapai(id),
    FOREIGN KEY (updated_by)        REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_pokok_kota (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rate_id         BIGINT UNSIGNED NOT NULL,
    kota_id         BIGINT UNSIGNED NOT NULL,
    range_kg_id     BIGINT UNSIGNED,
    kelas           CHAR(1),
    harga_pokok     DECIMAL(20,4) NOT NULL DEFAULT 0,
    range_kg_key    BIGINT UNSIGNED AS (IFNULL(range_kg_id,0)) STORED,
    kelas_key       CHAR(1)         AS (IFNULL(kelas,'-'))     STORED,
    UNIQUE KEY uq_rmpk (rate_id, kota_id, range_kg_key, kelas_key),
    CHECK (kelas IS NULL OR kelas IN ('A','B')),
    FOREIGN KEY (rate_id)     REFERENCES rate_maskapai_pokok(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id)     REFERENCES kota(id),
    FOREIGN KEY (range_kg_id) REFERENCES maskapai_range_kg(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_pokok_premi (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rate_id         BIGINT UNSIGNED NOT NULL,
    range_min       DECIMAL(20,4) NOT NULL DEFAULT 0,
    range_max       DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya           DECIMAL(20,4) NOT NULL DEFAULT 0,
    FOREIGN KEY (rate_id) REFERENCES rate_maskapai_pokok(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_pokok_charge (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rate_id             BIGINT UNSIGNED NOT NULL,
    jenis               ENUM('CHC','THC','MY') NOT NULL,
    perhitungan_berat   ENUM('TIDAK_ADA','BERAT_VOLUME','BERAT_ACTUAL') NOT NULL DEFAULT 'TIDAK_ADA',
    biaya_outgoing      DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_incoming      DECIMAL(20,4) NOT NULL DEFAULT 0,
    ada_ppn_smu         TINYINT(1) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_rmpc (rate_id, jenis),
    FOREIGN KEY (rate_id) REFERENCES rate_maskapai_pokok(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_pokok_charge_kota (
    charge_id   BIGINT UNSIGNED NOT NULL,
    kota_id     BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (charge_id, kota_id),
    FOREIGN KEY (charge_id) REFERENCES rate_maskapai_pokok_charge(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id)   REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_pokok_surcharge (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rate_id                 BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    surcharge_persen        DECIMAL(7,4)  NOT NULL DEFAULT 0,
    harga_pokok_per_kg      DECIMAL(20,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_rmps (rate_id, jenis_specific_cargo_id),
    FOREIGN KEY (rate_id) REFERENCES rate_maskapai_pokok(id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_pokok_surcharge_kota (
    surcharge_id        BIGINT UNSIGNED NOT NULL,
    kota_id             BIGINT UNSIGNED NOT NULL,
    harga_minim         DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_normal        DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (surcharge_id, kota_id),
    FOREIGN KEY (surcharge_id) REFERENCES rate_maskapai_pokok_surcharge(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id)      REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 7. RATES - MASKAPAI JUAL (per MASKAPAI) & VENDOR
-- ============================================================

CREATE TABLE rate_maskapai_jual (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id             BIGINT UNSIGNED NOT NULL,
    kota_asal_id        BIGINT UNSIGNED NOT NULL,
    maskapai_id         BIGINT UNSIGNED NOT NULL,

    harga_pokok_dok     DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_jual_dok      DECIMAL(20,4) NOT NULL DEFAULT 0,
    potongan_persen     DECIMAL(7,4)  NOT NULL DEFAULT 0,
    ppn_smu_persen      DECIMAL(7,4)  NOT NULL DEFAULT 0,
    ppn_komisi_persen   DECIMAL(7,4)  NOT NULL DEFAULT 0,
    pph_komisi_persen   DECIMAL(7,4)  NOT NULL DEFAULT 0,
    harga_pokok_void    DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_jual_void     DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn_smu_mode        ENUM('TANPA_PPN','TANPA_BIAYA_DOKUMEN','TERMASUK_BIAYA_DOKUMEN'),

    fs_pokok_tarif_minim    DECIMAL(20,4) NOT NULL DEFAULT 0,
    fs_pokok_tarif_diatas   DECIMAL(20,4) NOT NULL DEFAULT 0,
    fs_jual_tarif_minim     DECIMAL(20,4) NOT NULL DEFAULT 0,
    fs_jual_tarif_diatas    DECIMAL(20,4) NOT NULL DEFAULT 0,

    updated_at          DATETIME,
    updated_by          BIGINT UNSIGNED,
    UNIQUE KEY uq_rmj (port_id, kota_asal_id, maskapai_id),
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (kota_asal_id) REFERENCES kota(id),
    FOREIGN KEY (maskapai_id)  REFERENCES maskapai(id),
    FOREIGN KEY (updated_by)   REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_jual_kota (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rate_id         BIGINT UNSIGNED NOT NULL,
    kota_id         BIGINT UNSIGNED NOT NULL,
    range_kg_id     BIGINT UNSIGNED,
    kelas           CHAR(1),
    harga_pokok     DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_jual_allin DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_minimum   DECIMAL(20,4) NOT NULL DEFAULT 0,
    range_kg_key    BIGINT UNSIGNED AS (IFNULL(range_kg_id,0)) STORED,
    kelas_key       CHAR(1)         AS (IFNULL(kelas,'-'))     STORED,
    UNIQUE KEY uq_rmjk (rate_id, kota_id, range_kg_key, kelas_key),
    KEY idx_rmjk_kota (kota_id),
    CHECK (kelas IS NULL OR kelas IN ('A','B')),
    FOREIGN KEY (rate_id)     REFERENCES rate_maskapai_jual(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id)     REFERENCES kota(id),
    FOREIGN KEY (range_kg_id) REFERENCES maskapai_range_kg(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_jual_surcharge (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rate_id                 BIGINT UNSIGNED NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED NOT NULL,
    kota_id                 BIGINT UNSIGNED NOT NULL,
    harga_pokok_minim       DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_pokok_normal      DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_jual_minim        DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_jual_normal       DECIMAL(20,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_rmjs (rate_id, jenis_specific_cargo_id, kota_id),
    FOREIGN KEY (rate_id) REFERENCES rate_maskapai_jual(id) ON DELETE CASCADE,
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id),
    FOREIGN KEY (kota_id) REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_vendor (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id             BIGINT UNSIGNED NOT NULL,
    kota_asal_id        BIGINT UNSIGNED NOT NULL,
    vendor_id           BIGINT UNSIGNED NOT NULL,
    maskapai_id         BIGINT UNSIGNED NOT NULL,
    harga_pokok_dok     DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_pokok_void    DECIMAL(20,4) NOT NULL DEFAULT 0,
    updated_at          DATETIME,
    UNIQUE KEY uq_rmv (port_id, kota_asal_id, vendor_id, maskapai_id),
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (kota_asal_id) REFERENCES kota(id),
    FOREIGN KEY (vendor_id)    REFERENCES vendor(id),
    FOREIGN KEY (maskapai_id)  REFERENCES maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_maskapai_vendor_kota (
    rate_id     BIGINT UNSIGNED NOT NULL,
    kota_id     BIGINT UNSIGNED NOT NULL,
    harga_pokok DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (rate_id, kota_id),
    FOREIGN KEY (rate_id) REFERENCES rate_maskapai_vendor(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id) REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 8. RATES - PROMO & DOOR
-- ============================================================

CREATE TABLE promo_maskapai (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_promo                VARCHAR(40) NOT NULL UNIQUE,
    port_id                 BIGINT UNSIGNED NOT NULL,
    kota_asal_id            BIGINT UNSIGNED NOT NULL,
    maskapai_id             BIGINT UNSIGNED NOT NULL,
    tgl_pembuatan           DATE NOT NULL,
    periode_awal            DATE NOT NULL,
    periode_akhir           DATE NOT NULL,
    jenis_cargo             ENUM('GENERAL','SPECIFIC') NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED,
    nama_promo              VARCHAR(150),
    no_flight               VARCHAR(50),
    is_aktif                TINYINT(1) NOT NULL DEFAULT 1,
    created_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              BIGINT UNSIGNED,
    KEY idx_promo_periode (maskapai_id, periode_awal, periode_akhir),
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (kota_asal_id) REFERENCES kota(id),
    FOREIGN KEY (maskapai_id)  REFERENCES maskapai(id),
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id),
    FOREIGN KEY (created_by)   REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE promo_maskapai_kota (
    promo_id        BIGINT UNSIGNED NOT NULL,
    kota_id         BIGINT UNSIGNED NOT NULL,
    harga_pokok     DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_minimum   DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (promo_id, kota_id),
    FOREIGN KEY (promo_id) REFERENCES promo_maskapai(id) ON DELETE CASCADE,
    FOREIGN KEY (kota_id)  REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_door_ambil (
    port_id     BIGINT UNSIGNED NOT NULL,
    area_id     BIGINT UNSIGNED NOT NULL,
    harga_pokok DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_jual  DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, area_id),
    FOREIGN KEY (port_id) REFERENCES port(id),
    FOREIGN KEY (area_id) REFERENCES area(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rate_door_kirim (
    port_id     BIGINT UNSIGNED NOT NULL,
    kota_id     BIGINT UNSIGNED NOT NULL,
    area_id     BIGINT UNSIGNED NOT NULL,
    harga_pokok DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_jual  DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, kota_id, area_id),
    FOREIGN KEY (port_id) REFERENCES port(id),
    FOREIGN KEY (kota_id) REFERENCES kota(id),
    FOREIGN KEY (area_id) REFERENCES area(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 9. CARGO - STOK SMU
-- ============================================================

CREATE TABLE stok_smu_batch (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id         BIGINT UNSIGNED NOT NULL,
    tanggal         DATE   NOT NULL,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    format_database VARCHAR(50),
    format_input    VARCHAR(50),
    maks_poin       SMALLINT,
    nilai_awal      VARCHAR(30),
    nilai_akhir     VARCHAR(30),
    jumlah          INT NOT NULL DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      BIGINT UNSIGNED,
    FOREIGN KEY (port_id)     REFERENCES port(id),
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id),
    FOREIGN KEY (created_by)  REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE stok_smu (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    batch_id        BIGINT UNSIGNED NOT NULL,
    port_id         BIGINT UNSIGNED NOT NULL,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    no_smu          VARCHAR(30) NOT NULL UNIQUE,
    status          ENUM('TERSEDIA','TERPAKAI','VOID') NOT NULL DEFAULT 'TERSEDIA',
    tt_outgoing_id  BIGINT UNSIGNED,
    KEY idx_stok_smu_status (maskapai_id, status),
    FOREIGN KEY (batch_id)    REFERENCES stok_smu_batch(id) ON DELETE CASCADE,
    FOREIGN KEY (port_id)     REFERENCES port(id),
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 10. CARGO - TANDA TERIMA OUTGOING
-- ============================================================

CREATE TABLE biaya_komponen (
    kode        VARCHAR(30) PRIMARY KEY,
    nama        VARCHAR(100) NOT NULL,
    grup        VARCHAR(30)  NOT NULL,
    arah        ENUM('OUTGOING','INCOMING','KEDUANYA') NOT NULL,
    urutan      SMALLINT     NOT NULL DEFAULT 0,
    is_aktif    TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tt_outgoing (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_tt                   VARCHAR(40) NOT NULL UNIQUE,
    port_id                 BIGINT UNSIGNED NOT NULL,
    company_id              BIGINT UNSIGNED,
    tgl_outgoing            DATE   NOT NULL,

    konsumen_id             BIGINT UNSIGNED,
    is_umum                 TINYINT(1) NOT NULL DEFAULT 1,

    maskapai_id             BIGINT UNSIGNED NOT NULL,
    no_smu                  VARCHAR(30) NOT NULL,
    no_smu_aktif            VARCHAR(30) GENERATED ALWAYS AS (IF(is_void = 0, no_smu, NULL)) STORED,
    stok_smu_id             BIGINT UNSIGNED,
    flight                  VARCHAR(50),
    beli_dari_vendor        TINYINT(1) NOT NULL DEFAULT 0,
    vendor_id               BIGINT UNSIGNED,

    jenis_cargo             ENUM('GENERAL','SPECIFIC') NOT NULL,
    jenis_specific_cargo_id BIGINT UNSIGNED,
    layanan_pengiriman      VARCHAR(30) NOT NULL DEFAULT 'PORT_TO_PORT',

    kota_asal_id            BIGINT UNSIGNED NOT NULL,
    area_asal_id            BIGINT UNSIGNED,
    pengirim_nama           VARCHAR(150),
    pengirim_alamat         TEXT,
    pengirim_telp           VARCHAR(50),
    pengirim_hp             VARCHAR(30),
    pengirim_email          VARCHAR(100),

    kota_tujuan_id          BIGINT UNSIGNED NOT NULL,
    area_tujuan_id          BIGINT UNSIGNED,
    is_transit              TINYINT(1) NOT NULL DEFAULT 0,
    penerima_nama           VARCHAR(150),
    penerima_alamat         TEXT,
    penerima_telp           VARCHAR(50),
    penerima_hp             VARCHAR(30),
    penerima_email          VARCHAR(100),

    total_koli              INT           NOT NULL DEFAULT 0,
    total_berat_kg          DECIMAL(12,3) NOT NULL DEFAULT 0,
    berat_dikenakan_kg      DECIMAL(12,3) NOT NULL DEFAULT 0,
    tarif_per_kg            DECIMAL(20,4) NOT NULL DEFAULT 0,
    surcharge_persen        DECIMAL(7,4)  NOT NULL DEFAULT 0,
    surcharge_wh_persen     DECIMAL(7,4)  NOT NULL DEFAULT 0,

    sub_total               DECIMAL(20,4) NOT NULL DEFAULT 0,
    diskon                  DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn_persen              DECIMAL(7,4)  NOT NULL DEFAULT 0,
    ppn                     DECIMAL(20,4) NOT NULL DEFAULT 0,
    is_pph_dipotong         TINYINT(1) NOT NULL DEFAULT 0,
    pph_jasa                DECIMAL(20,4) NOT NULL DEFAULT 0,
    grand_total             DECIMAL(20,4) NOT NULL DEFAULT 0,

    catatan                 TEXT,
    sts_pembayaran          ENUM('BELUM','DITAGIH','LUNAS','SEBAGIAN') NOT NULL DEFAULT 'BELUM',
    is_void                 TINYINT(1) NOT NULL DEFAULT 0,
    tgl_void                DATE,
    void_by                 BIGINT UNSIGNED,
    void_alasan             TEXT,

    created_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              BIGINT UNSIGNED,
    updated_at              DATETIME,
    updated_by              BIGINT UNSIGNED,

    KEY idx_tto_port_tgl (port_id, tgl_outgoing),
    KEY idx_tto_konsumen (konsumen_id),
    KEY idx_tto_smu (no_smu),
    UNIQUE KEY uq_tto_smu_aktif (no_smu_aktif),
    KEY idx_tto_bayar (sts_pembayaran, is_void),
    FOREIGN KEY (port_id)        REFERENCES port(id),
    FOREIGN KEY (company_id)     REFERENCES company(id),
    FOREIGN KEY (konsumen_id)    REFERENCES konsumen(id),
    FOREIGN KEY (maskapai_id)    REFERENCES maskapai(id),
    FOREIGN KEY (stok_smu_id)    REFERENCES stok_smu(id),
    FOREIGN KEY (vendor_id)      REFERENCES vendor(id),
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id),
    FOREIGN KEY (kota_asal_id)   REFERENCES kota(id),
    FOREIGN KEY (area_asal_id)   REFERENCES area(id),
    FOREIGN KEY (kota_tujuan_id) REFERENCES kota(id),
    FOREIGN KEY (area_tujuan_id) REFERENCES area(id),
    FOREIGN KEY (void_by)        REFERENCES app_user(id),
    FOREIGN KEY (created_by)     REFERENCES app_user(id),
    FOREIGN KEY (updated_by)     REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE stok_smu
    ADD CONSTRAINT fk_stok_smu_tt FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id);

CREATE TABLE tt_outgoing_barang (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tt_outgoing_id      BIGINT UNSIGNED NOT NULL,
    line_no             SMALLINT NOT NULL,
    jumlah_koli         INT NOT NULL DEFAULT 0,
    jenis_barang        VARCHAR(150),
    panjang_cm          DECIMAL(10,2) NOT NULL DEFAULT 0,
    lebar_cm            DECIMAL(10,2) NOT NULL DEFAULT 0,
    tinggi_cm           DECIMAL(10,2) NOT NULL DEFAULT 0,
    berat_kg            DECIMAL(12,3) NOT NULL DEFAULT 0,
    jumlah_kg           DECIMAL(12,3) NOT NULL DEFAULT 0,
    sc_heavy_persen     DECIMAL(7,4)  NOT NULL DEFAULT 0,
    keterangan          TEXT,
    UNIQUE KEY uq_ttob (tt_outgoing_id, line_no),
    FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tt_outgoing_biaya (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tt_outgoing_id  BIGINT UNSIGNED NOT NULL,
    komponen        VARCHAR(30) NOT NULL,
    qty             DECIMAL(12,3) NOT NULL DEFAULT 0,
    tarif           DECIMAL(20,4) NOT NULL DEFAULT 0,
    nilai_pokok     DECIMAL(20,4) NOT NULL DEFAULT 0,
    nilai_jual      DECIMAL(20,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_ttobi (tt_outgoing_id, komponen),
    FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id) ON DELETE CASCADE,
    FOREIGN KEY (komponen)       REFERENCES biaya_komponen(kode)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tt_outgoing_checklist (
    tt_outgoing_id  BIGINT UNSIGNED PRIMARY KEY,
    status          ENUM('IN_PROGRESS','COMPLETE') GENERATED ALWAYS AS (IF(is_complete = 1, 'COMPLETE', 'IN_PROGRESS')) STORED,
    is_complete     TINYINT(1) NOT NULL DEFAULT 0,
    tgl_checklist   DATE,
    tgl_update      DATETIME,
    keterangan      TEXT,
    checked_by      BIGINT UNSIGNED,
    checked_at      DATETIME,
    FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id) ON DELETE CASCADE,
    FOREIGN KEY (checked_by)     REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tt_outgoing_warehouse (
    tt_outgoing_id  BIGINT UNSIGNED PRIMARY KEY,
    status          ENUM('IN_PROGRESS','BERANGKAT','TUNDA','GAGAL_BERANGKAT') NOT NULL DEFAULT 'IN_PROGRESS',
    is_complete     TINYINT(1) NOT NULL DEFAULT 0,
    tgl_update      DATETIME,
    keterangan      TEXT,
    updated_by      BIGINT UNSIGNED,
    FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by)     REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 11. CARGO - TANDA TERIMA INCOMING
-- ============================================================

CREATE TABLE tt_incoming (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_tt                   VARCHAR(40) NOT NULL UNIQUE,
    port_id                 BIGINT UNSIGNED NOT NULL,
    company_id              BIGINT UNSIGNED,
    tgl_incoming            DATE   NOT NULL,

    konsumen_id             BIGINT UNSIGNED,
    is_umum                 TINYINT(1) NOT NULL DEFAULT 1,
    penerima_nama           VARCHAR(150),
    penerima_alamat         TEXT,
    penerima_telp           VARCHAR(50),
    penerima_hp             VARCHAR(30),
    penerima_email          VARCHAR(100),

    jenis_cargo             ENUM('GENERAL','SPECIFIC'),
    jenis_specific_cargo_id BIGINT UNSIGNED,

    jml_smu                 INT           NOT NULL DEFAULT 0,
    total_koli              INT           NOT NULL DEFAULT 0,
    total_berat_kg          DECIMAL(12,3) NOT NULL DEFAULT 0,

    biaya_admin_qty_smu     INT           NOT NULL DEFAULT 0,
    biaya_admin_tarif       DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_admin             DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_qty_koli          INT           NOT NULL DEFAULT 0,
    biaya_qty_kg            DECIMAL(12,3) NOT NULL DEFAULT 0,
    biaya_tarif_per_kg      DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_dikenakan         DECIMAL(20,4) NOT NULL DEFAULT 0,
    surcharge_wh_persen     DECIMAL(7,4)  NOT NULL DEFAULT 0,
    surcharge_wh            DECIMAL(20,4) NOT NULL DEFAULT 0,
    handling_charge         DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_biaya_print_smu   DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_jasa_door         DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_jasa_tampung      DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_jasa_lain         DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn_persen              DECIMAL(7,4)  NOT NULL DEFAULT 0,
    ppn                     DECIMAL(20,4) NOT NULL DEFAULT 0,
    is_pph_dipotong         TINYINT(1) NOT NULL DEFAULT 0,
    pph                     DECIMAL(20,4) NOT NULL DEFAULT 0,
    grand_total             DECIMAL(20,4) NOT NULL DEFAULT 0,
    pokok_warehouse         DECIMAL(20,4) NOT NULL DEFAULT 0,

    catatan                 TEXT,
    sts_pembayaran          ENUM('BELUM','DITAGIH','LUNAS','SEBAGIAN') NOT NULL DEFAULT 'BELUM',
    is_void                 TINYINT(1) NOT NULL DEFAULT 0,
    tgl_void                DATE,
    void_by                 BIGINT UNSIGNED,
    void_alasan             TEXT,

    created_at             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              BIGINT UNSIGNED,
    updated_at              DATETIME,
    updated_by              BIGINT UNSIGNED,

    KEY idx_tti_port_tgl (port_id, tgl_incoming),
    KEY idx_tti_konsumen (konsumen_id),
    FOREIGN KEY (port_id)     REFERENCES port(id),
    FOREIGN KEY (company_id)  REFERENCES company(id),
    FOREIGN KEY (konsumen_id) REFERENCES konsumen(id),
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id),
    FOREIGN KEY (void_by)     REFERENCES app_user(id),
    FOREIGN KEY (created_by)  REFERENCES app_user(id),
    FOREIGN KEY (updated_by)  REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tt_incoming_smu (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tt_incoming_id      BIGINT UNSIGNED NOT NULL,
    no_smu              VARCHAR(30) NOT NULL,
    maskapai_id         BIGINT UNSIGNED NOT NULL,
    flight              VARCHAR(50),
    pengirim_nama       VARCHAR(150),
    pengirim_alamat     TEXT,
    konsumen_id         BIGINT UNSIGNED,
    jenis_cargo             ENUM('GENERAL','SPECIFIC'),
    jenis_specific_cargo_id BIGINT UNSIGNED,
    jumlah_koli         INT NOT NULL DEFAULT 0,
    jumlah_kg           DECIMAL(12,3) NOT NULL DEFAULT 0,
    print_smu           TINYINT(1) NOT NULL DEFAULT 0,
    biaya_print_smu     DECIMAL(20,4) NOT NULL DEFAULT 0,
    jasa_door_qty       DECIMAL(12,3) NOT NULL DEFAULT 0,
    jasa_door_tarif     DECIMAL(20,4) NOT NULL DEFAULT 0,
    jasa_tampung_qty    DECIMAL(12,3) NOT NULL DEFAULT 0,
    jasa_tampung_tarif  DECIMAL(20,4) NOT NULL DEFAULT 0,
    jasa_lain_qty       DECIMAL(12,3) NOT NULL DEFAULT 0,
    jasa_lain_tarif     DECIMAL(20,4) NOT NULL DEFAULT 0,
    KEY idx_ttis_smu (no_smu),
    FOREIGN KEY (tt_incoming_id) REFERENCES tt_incoming(id) ON DELETE CASCADE,
    FOREIGN KEY (maskapai_id)    REFERENCES maskapai(id),
    FOREIGN KEY (konsumen_id)    REFERENCES konsumen(id),
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE checklist_incoming (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id             BIGINT UNSIGNED NOT NULL,
    tanggal             DATE   NOT NULL,
    no_smu              VARCHAR(30) NOT NULL,
    maskapai_id         BIGINT UNSIGNED NOT NULL,
    flight              VARCHAR(50),
    konsumen_id         BIGINT UNSIGNED,
    kota_asal_id        BIGINT UNSIGNED,
    penerima_nama       VARCHAR(150),
    jenis_cargo             ENUM('GENERAL','SPECIFIC'),
    jenis_specific_cargo_id BIGINT UNSIGNED,
    jml_koli_manifest   INT NOT NULL DEFAULT 0,
    jml_koli_fisik      INT NOT NULL DEFAULT 0,
    jml_kg_manifest     DECIMAL(12,3) NOT NULL DEFAULT 0,
    jml_kg_fisik        DECIMAL(12,3) NOT NULL DEFAULT 0,
    tt_incoming_id      BIGINT UNSIGNED,
    sts_tt              VARCHAR(20) GENERATED ALWAYS AS (IF(tt_incoming_id IS NULL, 'IN_PROGRESS', 'COMPLETE')) STORED,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          BIGINT UNSIGNED,
    updated_at          DATETIME,
    updated_by          BIGINT UNSIGNED,
    KEY idx_cki_tgl (port_id, tanggal),
    KEY idx_cki_smu (no_smu),
    FOREIGN KEY (port_id)        REFERENCES port(id),
    FOREIGN KEY (maskapai_id)    REFERENCES maskapai(id),
    FOREIGN KEY (konsumen_id)    REFERENCES konsumen(id),
    FOREIGN KEY (kota_asal_id)   REFERENCES kota(id),
    FOREIGN KEY (tt_incoming_id) REFERENCES tt_incoming(id),
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id),
    FOREIGN KEY (created_by)     REFERENCES app_user(id),
    FOREIGN KEY (updated_by)     REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 12. FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN
-- ============================================================

CREATE TABLE pembayaran_tunai (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_nota         VARCHAR(40) NOT NULL UNIQUE,
    port_id         BIGINT UNSIGNED NOT NULL,
    tgl_nota        DATE   NOT NULL,
    konsumen_id     BIGINT UNSIGNED,
    cara_pembayaran ENUM('TUNAI','DEBIT','TRANSFER','CEK_GIRO') NOT NULL DEFAULT 'TUNAI',
    penerima_pengirim VARCHAR(150),
    akun_id         BIGINT UNSIGNED,
    total           DECIMAL(20,4) NOT NULL DEFAULT 0,
    is_void         TINYINT(1) NOT NULL DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      BIGINT UNSIGNED,
    FOREIGN KEY (port_id)     REFERENCES port(id),
    FOREIGN KEY (konsumen_id) REFERENCES konsumen(id),
    FOREIGN KEY (akun_id)     REFERENCES akun(id),
    FOREIGN KEY (created_by)  REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pembayaran_tunai_detail (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pembayaran_tunai_id BIGINT UNSIGNED NOT NULL,
    arah                ENUM('IN','OUT') NOT NULL,
    tt_outgoing_id      BIGINT UNSIGNED,
    tt_incoming_id      BIGINT UNSIGNED,
    jml_koli            INT NOT NULL DEFAULT 0,
    jml_kg              DECIMAL(12,3) NOT NULL DEFAULT 0,
    jml_biaya           DECIMAL(20,4) NOT NULL DEFAULT 0,
    CHECK (tt_outgoing_id IS NOT NULL OR tt_incoming_id IS NOT NULL),
    FOREIGN KEY (pembayaran_tunai_id) REFERENCES pembayaran_tunai(id) ON DELETE CASCADE,
    FOREIGN KEY (tt_outgoing_id)      REFERENCES tt_outgoing(id),
    FOREIGN KEY (tt_incoming_id)      REFERENCES tt_incoming(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE penagihan (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_penagihan    VARCHAR(40) NOT NULL UNIQUE,
    port_id         BIGINT UNSIGNED NOT NULL,
    company_id      BIGINT UNSIGNED,
    jenis           ENUM('PIUTANG_OUTGOING','PIUTANG_SMU','PIUTANG_WH_INCOMING','PIUTANG_WH_OUTGOING',
                         'HUTANG_MASKAPAI','HUTANG_VENDOR','HUTANG_LOADING') NOT NULL,
    tgl_penagihan   DATE   NOT NULL,
    periode_dari    DATE,
    periode_sampai  DATE,
    week            SMALLINT,

    konsumen_id     BIGINT UNSIGNED,
    maskapai_id     BIGINT UNSIGNED,
    vendor_id       BIGINT UNSIGNED,
    vendor_ra_id    BIGINT UNSIGNED,

    no_invoice      VARCHAR(40),
    sub_total       DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn             DECIMAL(20,4) NOT NULL DEFAULT 0,
    pph             DECIMAL(20,4) NOT NULL DEFAULT 0,
    total           DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_terbayar  DECIMAL(20,4) NOT NULL DEFAULT 0,
    lebih_tagih     DECIMAL(20,4) NOT NULL DEFAULT 0,
    is_void         TINYINT(1) NOT NULL DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      BIGINT UNSIGNED,

    KEY idx_penagihan_jenis (port_id, jenis, tgl_penagihan),
    KEY idx_penagihan_pihak (konsumen_id, maskapai_id, vendor_id),
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (company_id)   REFERENCES company(id),
    FOREIGN KEY (konsumen_id)  REFERENCES konsumen(id),
    FOREIGN KEY (maskapai_id)  REFERENCES maskapai(id),
    FOREIGN KEY (vendor_id)    REFERENCES vendor(id),
    FOREIGN KEY (vendor_ra_id) REFERENCES vendor_ra(id),
    FOREIGN KEY (created_by)   REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE penagihan_detail (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    penagihan_id    BIGINT UNSIGNED NOT NULL,
    tt_outgoing_id  BIGINT UNSIGNED,
    tt_incoming_id  BIGINT UNSIGNED,
    no_smu          VARCHAR(30),
    tgl_smu         DATE,
    maskapai_id     BIGINT UNSIGNED,
    kota_asal_id    BIGINT UNSIGNED,
    kota_tujuan_id  BIGINT UNSIGNED,

    jml_koli        INT NOT NULL DEFAULT 0,
    jml_kg          DECIMAL(12,3) NOT NULL DEFAULT 0,
    harga_per_kg    DECIMAL(20,4) NOT NULL DEFAULT 0,
    harga_per_koli  DECIMAL(20,4) NOT NULL DEFAULT 0,
    sub_total       DECIMAL(20,4) NOT NULL DEFAULT 0,
    diskon          DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_jasa      DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn             DECIMAL(20,4) NOT NULL DEFAULT 0,
    nilai           DECIMAL(20,4) NOT NULL DEFAULT 0,

    is_ditagih       TINYINT(1) NOT NULL DEFAULT 1,
    is_tidak_ditagih TINYINT(1) NOT NULL DEFAULT 0,
    checklist_ra     ENUM('BELUM','SUDAH'),

    KEY idx_penagihan_dtl_tto (tt_outgoing_id),
    FOREIGN KEY (penagihan_id)   REFERENCES penagihan(id) ON DELETE CASCADE,
    FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id),
    FOREIGN KEY (tt_incoming_id) REFERENCES tt_incoming(id),
    FOREIGN KEY (maskapai_id)    REFERENCES maskapai(id),
    FOREIGN KEY (kota_asal_id)   REFERENCES kota(id),
    FOREIGN KEY (kota_tujuan_id) REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE penagihan_detail_biaya (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    penagihan_detail_id BIGINT UNSIGNED NOT NULL,
    komponen            VARCHAR(30) NOT NULL,
    qty                 DECIMAL(12,3) NOT NULL DEFAULT 0,
    tarif               DECIMAL(20,4) NOT NULL DEFAULT 0,
    persen              DECIMAL(7,4)  NOT NULL DEFAULT 0,
    nilai               DECIMAL(20,4) NOT NULL DEFAULT 0,
    UNIQUE KEY uq_pdb (penagihan_detail_id, komponen),
    FOREIGN KEY (penagihan_detail_id) REFERENCES penagihan_detail(id) ON DELETE CASCADE,
    FOREIGN KEY (komponen)            REFERENCES biaya_komponen(kode)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE penagihan_koreksi (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_koreksi      VARCHAR(40) NOT NULL UNIQUE,
    penagihan_id    BIGINT UNSIGNED NOT NULL,
    port_id         BIGINT UNSIGNED NOT NULL,
    tgl_koreksi     DATE   NOT NULL,
    nilai_semula    DECIMAL(20,4) NOT NULL DEFAULT 0,
    nilai_koreksi   DECIMAL(20,4) NOT NULL DEFAULT 0,
    selisih         DECIMAL(20,4) NOT NULL DEFAULT 0,
    alasan          TEXT,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      BIGINT UNSIGNED,
    FOREIGN KEY (penagihan_id) REFERENCES penagihan(id),
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (created_by)   REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE penagihan_koreksi_detail (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    koreksi_id          BIGINT UNSIGNED NOT NULL,
    penagihan_detail_id BIGINT UNSIGNED,
    no_smu              VARCHAR(30),
    nilai_semula        DECIMAL(20,4) NOT NULL DEFAULT 0,
    nilai_koreksi       DECIMAL(20,4) NOT NULL DEFAULT 0,
    keterangan          TEXT,
    FOREIGN KEY (koreksi_id)          REFERENCES penagihan_koreksi(id) ON DELETE CASCADE,
    FOREIGN KEY (penagihan_detail_id) REFERENCES penagihan_detail(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pembayaran (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_pembayaran   VARCHAR(40) NOT NULL UNIQUE,
    port_id         BIGINT UNSIGNED NOT NULL,
    jenis           ENUM('PIUTANG','HUTANG') NOT NULL,
    tgl_pembayaran  DATE   NOT NULL,

    konsumen_id     BIGINT UNSIGNED,
    maskapai_id     BIGINT UNSIGNED,
    vendor_id       BIGINT UNSIGNED,
    vendor_ra_id    BIGINT UNSIGNED,

    cara_pembayaran ENUM('TUNAI','DEBIT','TRANSFER','CEK_GIRO') NOT NULL DEFAULT 'TUNAI',
    akun_id         BIGINT UNSIGNED,
    total           DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_penyesuaian DECIMAL(20,4) NOT NULL DEFAULT 0,
    diskon          DECIMAL(20,4) NOT NULL DEFAULT 0,
    grand_total     DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_sisa      DECIMAL(20,4) NOT NULL DEFAULT 0,
    is_void         TINYINT(1) NOT NULL DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      BIGINT UNSIGNED,
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (konsumen_id)  REFERENCES konsumen(id),
    FOREIGN KEY (maskapai_id)  REFERENCES maskapai(id),
    FOREIGN KEY (vendor_id)    REFERENCES vendor(id),
    FOREIGN KEY (vendor_ra_id) REFERENCES vendor_ra(id),
    FOREIGN KEY (akun_id)      REFERENCES akun(id),
    FOREIGN KEY (created_by)   REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pembayaran_rincian (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pembayaran_id   BIGINT UNSIGNED NOT NULL,
    cara_pembayaran ENUM('TUNAI','DEBIT','TRANSFER','CEK_GIRO') NOT NULL,
    akun_id         BIGINT UNSIGNED,
    no_cek_giro     VARCHAR(40),
    tgl_jatuh_tempo DATE,
    nilai           DECIMAL(20,4) NOT NULL DEFAULT 0,
    keterangan      TEXT,
    FOREIGN KEY (pembayaran_id) REFERENCES pembayaran(id) ON DELETE CASCADE,
    FOREIGN KEY (akun_id)       REFERENCES akun(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pembayaran_detail (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pembayaran_id       BIGINT UNSIGNED NOT NULL,
    penagihan_id        BIGINT UNSIGNED NOT NULL,
    penagihan_detail_id BIGINT UNSIGNED,
    nilai_penagihan     DECIMAL(20,4) NOT NULL DEFAULT 0,
    nilai_pembayaran    DECIMAL(20,4) NOT NULL DEFAULT 0,
    penyesuaian         DECIMAL(20,4) NOT NULL DEFAULT 0,
    terbayar            DECIMAL(20,4) NOT NULL DEFAULT 0,
    sisa                DECIMAL(20,4) NOT NULL DEFAULT 0,
    KEY idx_pembayaran_dtl_png (penagihan_id),
    FOREIGN KEY (pembayaran_id)       REFERENCES pembayaran(id) ON DELETE CASCADE,
    FOREIGN KEY (penagihan_id)        REFERENCES penagihan(id),
    FOREIGN KEY (penagihan_detail_id) REFERENCES penagihan_detail(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 13. FINANCE - DEPOSIT & CHECKLIST
-- ============================================================

CREATE TABLE deposit (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_bukti            VARCHAR(40) NOT NULL,
    port_id             BIGINT UNSIGNED NOT NULL,
    jenis               ENUM('KONSUMEN','MASKAPAI','WAREHOUSE','RA') NOT NULL,
    tipe                ENUM('DEPOSIT','PEMAKAIAN_INCOMING','PEMAKAIAN_OUTGOING','KOREKSI') NOT NULL,
    tgl_deposit         DATE   NOT NULL,

    konsumen_id         BIGINT UNSIGNED,
    maskapai_id         BIGINT UNSIGNED,
    vendor_ra_id        BIGINT UNSIGNED,

    jumlah              DECIMAL(20,4) NOT NULL DEFAULT 0,
    akun_id             BIGINT UNSIGNED,
    akun_insentif_id    BIGINT UNSIGNED,
    ref_no_smu          VARCHAR(30),
    tt_outgoing_id      BIGINT UNSIGNED,
    tt_incoming_id      BIGINT UNSIGNED,
    is_pending          TINYINT(1) NOT NULL DEFAULT 0,
    keterangan          TEXT,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          BIGINT UNSIGNED,

    UNIQUE KEY uq_deposit (jenis, no_bukti),
    KEY idx_deposit_saldo (port_id, jenis, maskapai_id, konsumen_id, tgl_deposit),
    FOREIGN KEY (port_id)          REFERENCES port(id),
    FOREIGN KEY (konsumen_id)      REFERENCES konsumen(id),
    FOREIGN KEY (maskapai_id)      REFERENCES maskapai(id),
    FOREIGN KEY (vendor_ra_id)     REFERENCES vendor_ra(id),
    FOREIGN KEY (akun_id)          REFERENCES akun(id),
    FOREIGN KEY (akun_insentif_id) REFERENCES akun(id),
    FOREIGN KEY (tt_outgoing_id)   REFERENCES tt_outgoing(id),
    FOREIGN KEY (tt_incoming_id)   REFERENCES tt_incoming(id),
    FOREIGN KEY (created_by)       REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE checklist_maskapai (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id         BIGINT UNSIGNED NOT NULL,
    tgl_checklist   DATE,
    no_smu          VARCHAR(30) NOT NULL,
    tt_outgoing_id  BIGINT UNSIGNED,
    tgl_tt          DATE,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    flight          VARCHAR(50),
    konsumen_id     BIGINT UNSIGNED,
    kota_tujuan_id  BIGINT UNSIGNED,
    penerima_nama   VARCHAR(150),

    jml_koli        INT NOT NULL DEFAULT 0,
    jml_kg          DECIMAL(12,3) NOT NULL DEFAULT 0,
    harga_per_kg    DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_kg        DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_dok_smu   DECIMAL(20,4) NOT NULL DEFAULT 0,
    surcharge       DECIMAL(20,4) NOT NULL DEFAULT 0,
    ins_premi       DECIMAL(20,4) NOT NULL DEFAULT 0,
    ohc             DECIMAL(20,4) NOT NULL DEFAULT 0,
    ihc             DECIMAL(20,4) NOT NULL DEFAULT 0,
    thc             DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_my        DECIMAL(20,4) NOT NULL DEFAULT 0,
    fuel_surcharge  DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn             DECIMAL(20,4) NOT NULL DEFAULT 0,
    komisi          DECIMAL(20,4) NOT NULL DEFAULT 0,
    ppn_komisi      DECIMAL(20,4) NOT NULL DEFAULT 0,
    pph_komisi      DECIMAL(20,4) NOT NULL DEFAULT 0,
    nta             DECIMAL(20,4) NOT NULL DEFAULT 0,
    total           DECIMAL(20,4) NOT NULL DEFAULT 0,

    status          ENUM('PENDING','SUDAH_PROSES') NOT NULL DEFAULT 'PENDING',
    tgl_proses      DATE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_clm_status (port_id, status),
    FOREIGN KEY (port_id)        REFERENCES port(id),
    FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id),
    FOREIGN KEY (maskapai_id)    REFERENCES maskapai(id),
    FOREIGN KEY (konsumen_id)    REFERENCES konsumen(id),
    FOREIGN KEY (kota_tujuan_id) REFERENCES kota(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE checklist_do (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id             BIGINT UNSIGNED NOT NULL,
    jenis               ENUM('INCOMING','OUTGOING','RA') NOT NULL,
    tgl_checklist       DATE   NOT NULL,
    no_smu              VARCHAR(30) NOT NULL,
    tgl_smu             DATE,
    tt_outgoing_id      BIGINT UNSIGNED,
    tt_incoming_id      BIGINT UNSIGNED,
    tgl_tt              DATE,
    maskapai_id         BIGINT UNSIGNED,
    flight              VARCHAR(50),
    konsumen_id         BIGINT UNSIGNED,
    vendor_ra_id        BIGINT UNSIGNED,
    kota_asal_id        BIGINT UNSIGNED,
    kota_tujuan_id      BIGINT UNSIGNED,
    penerima_nama       VARCHAR(150),
    jenis_specific_cargo_id BIGINT UNSIGNED,

    berat_kg            DECIMAL(12,3) NOT NULL DEFAULT 0,
    berat_tt_kg         DECIMAL(12,3) NOT NULL DEFAULT 0,
    tarif_per_kg        DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya               DECIMAL(20,4) NOT NULL DEFAULT 0,
    jml_koli            INT NOT NULL DEFAULT 0,
    biaya_admin         DECIMAL(20,4) NOT NULL DEFAULT 0,
    surcharge_wh_persen DECIMAL(7,4)  NOT NULL DEFAULT 0,
    surcharge_wh        DECIMAL(20,4) NOT NULL DEFAULT 0,
    handling_kg         DECIMAL(12,3) NOT NULL DEFAULT 0,
    handling_tarif      DECIMAL(20,4) NOT NULL DEFAULT 0,
    handling_charge     DECIMAL(20,4) NOT NULL DEFAULT 0,
    biaya_print_smu     DECIMAL(20,4) NOT NULL DEFAULT 0,
    jasa_timbun_hari    INT NOT NULL DEFAULT 0,
    jasa_timbun_biaya   DECIMAL(20,4) NOT NULL DEFAULT 0,
    pjkp2u_qty          DECIMAL(12,3) NOT NULL DEFAULT 0,
    pjkp2u_tarif        DECIMAL(20,4) NOT NULL DEFAULT 0,
    pjkp2u_biaya        DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_biaya         DECIMAL(20,4) NOT NULL DEFAULT 0,

    is_pending          TINYINT(1) NOT NULL DEFAULT 1,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          BIGINT UNSIGNED,
    KEY idx_cldo (port_id, jenis, tgl_checklist),
    FOREIGN KEY (port_id)        REFERENCES port(id),
    FOREIGN KEY (tt_outgoing_id) REFERENCES tt_outgoing(id),
    FOREIGN KEY (tt_incoming_id) REFERENCES tt_incoming(id),
    FOREIGN KEY (maskapai_id)    REFERENCES maskapai(id),
    FOREIGN KEY (konsumen_id)    REFERENCES konsumen(id),
    FOREIGN KEY (vendor_ra_id)   REFERENCES vendor_ra(id),
    FOREIGN KEY (kota_asal_id)   REFERENCES kota(id),
    FOREIGN KEY (kota_tujuan_id) REFERENCES kota(id),
    FOREIGN KEY (jenis_specific_cargo_id) REFERENCES jenis_specific_cargo(id),
    FOREIGN KEY (created_by)     REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 14. ACCOUNTING
-- ============================================================

CREATE TABLE periode_akuntansi (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id     BIGINT UNSIGNED NOT NULL,
    tahun       SMALLINT NOT NULL,
    bulan       TINYINT  NOT NULL,
    status      ENUM('OPEN','CLOSED') NOT NULL DEFAULT 'OPEN',
    closed_at   DATETIME,
    closed_by   BIGINT UNSIGNED,
    UNIQUE KEY uq_periode (port_id, tahun, bulan),
    CHECK (bulan BETWEEN 1 AND 12),
    FOREIGN KEY (port_id)   REFERENCES port(id),
    FOREIGN KEY (closed_by) REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE jurnal (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    no_jurnal           VARCHAR(40) NOT NULL UNIQUE,
    port_id             BIGINT UNSIGNED NOT NULL,
    company_id          BIGINT UNSIGNED,
    tipe                ENUM('KAS','BANK','UMUM','OTOMATIS') NOT NULL,
    tgl_transaksi       DATE   NOT NULL,
    akun_kas_bank_id    BIGINT UNSIGNED,
    arah                CHAR(1),
    catatan             TEXT,

    source_type         VARCHAR(30),
    source_id           BIGINT UNSIGNED,

    is_void             TINYINT(1) NOT NULL DEFAULT 0,
    reversal_of_id      BIGINT UNSIGNED,

    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          BIGINT UNSIGNED,

    KEY idx_jurnal_tgl (port_id, tgl_transaksi),
    KEY idx_jurnal_source (source_type, source_id),
    CHECK (arah IS NULL OR arah IN ('D','K')),
    FOREIGN KEY (port_id)          REFERENCES port(id),
    FOREIGN KEY (company_id)       REFERENCES company(id),
    FOREIGN KEY (akun_kas_bank_id) REFERENCES akun(id),
    FOREIGN KEY (reversal_of_id)   REFERENCES jurnal(id),
    FOREIGN KEY (created_by)       REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE jurnal_detail (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    jurnal_id       BIGINT UNSIGNED NOT NULL,
    line_no         SMALLINT NOT NULL,
    akun_id         BIGINT UNSIGNED NOT NULL,
    port_id         BIGINT UNSIGNED NOT NULL,
    tgl_transaksi   DATE NOT NULL,
    debit           DECIMAL(20,4) NOT NULL DEFAULT 0,
    kredit          DECIMAL(20,4) NOT NULL DEFAULT 0,
    deskripsi       TEXT,
    reference       VARCHAR(60),
    UNIQUE KEY uq_jd (jurnal_id, line_no),
    KEY idx_jd_akun_periode (akun_id, port_id, tgl_transaksi),
    KEY idx_jd_port_periode (port_id, tgl_transaksi),
    CHECK (debit >= 0 AND kredit >= 0),
    CHECK (NOT (debit > 0 AND kredit > 0)),
    FOREIGN KEY (jurnal_id) REFERENCES jurnal(id) ON DELETE CASCADE,
    FOREIGN KEY (akun_id)   REFERENCES akun(id),
    FOREIGN KEY (port_id)   REFERENCES port(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rekonsiliasi_bank (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    port_id             BIGINT UNSIGNED NOT NULL,
    akun_bank_id        BIGINT UNSIGNED NOT NULL,
    tgl_rekonsiliasi    DATE   NOT NULL,
    saldo_awal          DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_debit         DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_kredit        DECIMAL(20,4) NOT NULL DEFAULT 0,
    saldo_akhir         DECIMAL(20,4) NOT NULL DEFAULT 0,
    total_outstanding   DECIMAL(20,4) NOT NULL DEFAULT 0,
    jumlah_transaksi    INT           NOT NULL DEFAULT 0,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          BIGINT UNSIGNED,
    updated_at          DATETIME,
    updated_by          BIGINT UNSIGNED,
    UNIQUE KEY uq_rekon (akun_bank_id, tgl_rekonsiliasi),
    FOREIGN KEY (port_id)      REFERENCES port(id),
    FOREIGN KEY (akun_bank_id) REFERENCES akun(id),
    FOREIGN KEY (created_by)   REFERENCES app_user(id),
    FOREIGN KEY (updated_by)   REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rekonsiliasi_bank_detail (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    rekonsiliasi_id     BIGINT UNSIGNED NOT NULL,
    jurnal_detail_id    BIGINT UNSIGNED NOT NULL,
    no_cek_giro         VARCHAR(40),
    keterangan          TEXT,
    UNIQUE KEY uq_rekon_dtl (rekonsiliasi_id, jurnal_detail_id),
    FOREIGN KEY (rekonsiliasi_id)  REFERENCES rekonsiliasi_bank(id) ON DELETE CASCADE,
    FOREIGN KEY (jurnal_detail_id) REFERENCES jurnal_detail(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE default_akun (
    port_id         BIGINT UNSIGNED NOT NULL,
    kode_setting    VARCHAR(50)     NOT NULL,
    akun_id         BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (port_id, kode_setting),
    FOREIGN KEY (port_id) REFERENCES port(id),
    FOREIGN KEY (akun_id) REFERENCES akun(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE default_akun_kas_bank (
    port_id     BIGINT UNSIGNED NOT NULL,
    jenis       ENUM('KAS','BANK') NOT NULL,
    akun_id     BIGINT UNSIGNED NOT NULL,
    urutan      SMALLINT NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, jenis, akun_id),
    FOREIGN KEY (port_id) REFERENCES port(id),
    FOREIGN KEY (akun_id) REFERENCES akun(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE laporan_grup (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    jenis       ENUM('NERACA','LABA_RUGI') NOT NULL,
    kode_grup   VARCHAR(50)  NOT NULL,
    nama        VARCHAR(150) NOT NULL,
    urutan      SMALLINT NOT NULL DEFAULT 0,
    UNIQUE KEY uq_lg (jenis, kode_grup)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE laporan_grup_akun (
    grup_id     BIGINT UNSIGNED NOT NULL,
    akun_id     BIGINT UNSIGNED NOT NULL,
    urutan      SMALLINT NOT NULL DEFAULT 0,
    PRIMARY KEY (grup_id, akun_id),
    FOREIGN KEY (grup_id) REFERENCES laporan_grup(id) ON DELETE CASCADE,
    FOREIGN KEY (akun_id) REFERENCES akun(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE akun_eliminasi (
    akun_id     BIGINT UNSIGNED PRIMARY KEY,
    keterangan  VARCHAR(150),
    FOREIGN KEY (akun_id) REFERENCES akun(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- 15. ABSENSI
-- ============================================================

CREATE TABLE shift (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kode                    VARCHAR(20)  NOT NULL UNIQUE,
    nama                    VARCHAR(100) NOT NULL,
    jam_masuk               TIME NOT NULL,
    jam_pulang              TIME NOT NULL,
    toleransi_telat_menit   SMALLINT NOT NULL DEFAULT 0,
    lintas_hari             TINYINT(1) NOT NULL DEFAULT 0,
    is_aktif                TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE shift_roster (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    employee_id BIGINT UNSIGNED NOT NULL,
    work_date   DATE   NOT NULL,
    shift_id    BIGINT UNSIGNED,
    is_libur    TINYINT(1) NOT NULL DEFAULT 0,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  BIGINT UNSIGNED,
    UNIQUE KEY uq_roster (employee_id, work_date),
    KEY idx_roster_date (work_date),
    CHECK (is_libur = 1 OR shift_id IS NOT NULL),
    FOREIGN KEY (employee_id) REFERENCES employee(id),
    FOREIGN KEY (shift_id)    REFERENCES shift(id),
    FOREIGN KEY (created_by)  REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE attendance (
    id                      BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    employee_id             BIGINT UNSIGNED NOT NULL,
    work_date               DATE   NOT NULL,
    roster_id               BIGINT UNSIGNED,
    shift_id                BIGINT UNSIGNED,
    port_id                 BIGINT UNSIGNED NOT NULL,

    check_in_at             DATETIME,
    check_in_lat            DECIMAL(10,7),
    check_in_lng            DECIMAL(10,7),
    check_in_jarak_m        INT,
    check_in_dalam_radius   TINYINT(1),
    check_in_foto           VARCHAR(255),

    check_out_at            DATETIME,
    check_out_lat           DECIMAL(10,7),
    check_out_lng           DECIMAL(10,7),
    check_out_jarak_m       INT,
    check_out_dalam_radius  TINYINT(1),
    check_out_foto          VARCHAR(255),

    menit_telat             INT NOT NULL DEFAULT 0,
    menit_pulang_cepat      INT NOT NULL DEFAULT 0,
    status                  ENUM('HADIR','TELAT','ALPHA','IZIN','SAKIT','LIBUR','DINAS_LUAR')
                            NOT NULL DEFAULT 'HADIR',

    is_mock_location        TINYINT(1),
    is_rooted               TINYINT(1),
    device_info             VARCHAR(255),

    is_manual               TINYINT(1) NOT NULL DEFAULT 0,
    manual_by               BIGINT UNSIGNED,
    manual_alasan           TEXT,

    created_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME,
    UNIQUE KEY uq_att (employee_id, work_date),
    KEY idx_att_date (work_date),
    KEY idx_att_port (port_id, work_date),
    FOREIGN KEY (employee_id) REFERENCES employee(id),
    FOREIGN KEY (roster_id)   REFERENCES shift_roster(id),
    FOREIGN KEY (shift_id)    REFERENCES shift(id),
    FOREIGN KEY (port_id)     REFERENCES port(id),
    FOREIGN KEY (manual_by)   REFERENCES app_user(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE approval_request (
    id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    employee_id         BIGINT UNSIGNED NOT NULL,
    tipe                ENUM('IZIN','IZIN_TELAT','SAKIT','DINAS_LUAR') NOT NULL,
    attendance_id       BIGINT UNSIGNED,
    tgl_dari            DATE NOT NULL,
    tgl_sampai          DATE NOT NULL,
    alasan              TEXT NOT NULL,
    lampiran_path       VARCHAR(255),
    status              ENUM('PENDING','APPROVED','REJECTED','CANCELLED') NOT NULL DEFAULT 'PENDING',
    approver_id         BIGINT UNSIGNED,
    approved_at         DATETIME,
    catatan_approver    TEXT,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_approval_status (status, employee_id),
    KEY idx_approval_approver (approver_id, status),
    CHECK (tgl_sampai >= tgl_dari),
    FOREIGN KEY (employee_id)   REFERENCES employee(id),
    FOREIGN KEY (attendance_id) REFERENCES attendance(id),
    FOREIGN KEY (approver_id)   REFERENCES employee(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- TABEL BACKEND (di luar skema resmi): Idempotency-Key
-- ============================================================
CREATE TABLE IF NOT EXISTS idempotency_keys (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    idempotency_key VARCHAR(100) NOT NULL,
    method          VARCHAR(10)  NOT NULL,
    path            VARCHAR(300) NOT NULL,
    request_hash    CHAR(64)     NOT NULL,
    response_status INT NULL,
    response_body   MEDIUMTEXT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at      DATETIME NULL,
    UNIQUE KEY uq_idem (idempotency_key, method, path),
    KEY idx_idem_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- BAGIAN 2: MIGRASI PJKP2U/CIS
-- (sumber: migrasi-pjkp2u-cis.sql, blok migrasi saja)
-- =====================================================================

ALTER TABLE tt_outgoing
  ADD COLUMN pjkp2u_cis_kg DECIMAL(12,3) NULL AFTER berat_dikenakan_kg;

INSERT IGNORE INTO biaya_komponen (kode, nama, grup, arah, urutan)
VALUES ('PJKP2U', 'PJKP2U/CIS', 'JASA', 'OUTGOING', 25);

-- =====================================================================
-- BAGIAN 3: MIGRASI 5 ITEM BACKEND (DDL)
-- (sumber: migrasi-5item-backend.sql; izin EXPORT dipindah ke Bagian 5 sesudah role ada)
-- =====================================================================

ALTER TABLE konsumen_maskapai_diskon
  ADD COLUMN berlaku_dari   DATE NULL AFTER diskon_persen,
  ADD COLUMN berlaku_sampai DATE NULL AFTER berlaku_dari,
  ADD COLUMN keterangan_mou VARCHAR(255) NULL AFTER berlaku_sampai;

-- Pelonggaran unik: satu baris per periode. Index biasa pengganti agar
-- pencarian per konsumen-maskapai tetap cepat.
ALTER TABLE konsumen_maskapai_diskon
  DROP INDEX uq_kmd,
  ADD INDEX idx_kmd (konsumen_id, maskapai_id);

-- 2. Maps Port
ALTER TABLE port
  ADD COLUMN maps_url VARCHAR(500) NULL AFTER radius_m;

-- 3. Handling per maskapai per port
CREATE TABLE IF NOT EXISTS rate_outgoing_wh_handling_pokok_maskapai (
    port_id         BIGINT UNSIGNED NOT NULL,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    handling_per_kg DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, maskapai_id),
    FOREIGN KEY (port_id)     REFERENCES rate_outgoing_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rate_incoming_wh_handling_maskapai (
    port_id         BIGINT UNSIGNED NOT NULL,
    maskapai_id     BIGINT UNSIGNED NOT NULL,
    handling_per_kg DECIMAL(20,4) NOT NULL DEFAULT 0,
    PRIMARY KEY (port_id, maskapai_id),
    FOREIGN KEY (port_id)     REFERENCES rate_incoming_wh(port_id) ON DELETE CASCADE,
    FOREIGN KEY (maskapai_id) REFERENCES maskapai(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Biaya lain surcharge specific
ALTER TABLE maskapai_surcharge_specific
  ADD COLUMN biaya_lain DECIMAL(20,4) NOT NULL DEFAULT 0 AFTER surcharge_persen;

-- =====================================================================
-- BAGIAN 4: DATA AWAL: PORT + KOMPONEN BIAYA
-- (sumber: dmk_data_awal.sql)
-- =====================================================================

SET NAMES utf8mb4;

INSERT INTO port (kode, inisial, kategori, nama, zona_waktu) VALUES
 ('PR00001', 'SUB01', 'CENTER', 'SUB01', 'Asia/Jakarta'),
 ('PR00002', 'SOC01', 'CENTER', 'SOC01', 'Asia/Jakarta'),
 ('PR00003', 'YIA01', 'CENTER', 'YIA01', 'Asia/Jakarta'),
 ('PR00004', 'SRG01', 'CENTER', 'SRG01', 'Asia/Jakarta'),
 ('PR00005', 'DHX01', 'CENTER', 'DHX01', 'Asia/Jakarta'),
 ('PR00006', 'DPS01', 'CENTER', 'DPS01', 'Asia/Makassar'),
 ('PR00007', 'SUB02', 'AGENT', 'SUB02', 'Asia/Jakarta'),
 ('PR00009', 'SUB04', 'AGENT', 'SUB04', 'Asia/Jakarta'),
 ('PR00010', 'MLG01', 'AGENT', 'MLG01', 'Asia/Jakarta'),
 ('PR00011', 'BTU01', 'AGENT', 'BTU01', 'Asia/Jakarta'),
 ('PR00012', 'KDR01', 'AGENT', 'KDR01', 'Asia/Jakarta'),
 ('PR00013', 'KLT01', 'AGENT', 'KLT01', 'Asia/Jakarta'),
 ('PR00014', 'KLT02', 'AGENT', 'KLT02', 'Asia/Jakarta');

UPDATE port p JOIN port h ON h.inisial = 'SUB01'
SET p.head_office_id = h.id
WHERE p.inisial <> 'SUB01';

INSERT INTO biaya_komponen (kode, nama, grup, arah, urutan) VALUES
 ('SMU', 'Biaya SMU per Kg', 'SMU', 'OUTGOING', 1),
 ('SURCHARGE', 'Surcharge', 'SMU', 'OUTGOING', 2),
 ('SC_HEAVY', 'Surcharge Heavy Cargo', 'SMU', 'OUTGOING', 3),
 ('HANDLING', 'Handling', 'JASA', 'OUTGOING', 4),
 ('DOK', 'Biaya Dokumen', 'SMU', 'OUTGOING', 5),
 ('PREMI', 'INS / Premi Maskapai', 'SMU', 'OUTGOING', 6),
 ('OHC', 'Outgoing Handling Charge', 'SMU', 'OUTGOING', 7),
 ('IHC', 'Incoming Handling Charge', 'SMU', 'OUTGOING', 8),
 ('THC', 'Transit Handling Charge', 'SMU', 'OUTGOING', 9),
 ('MY', 'Biaya MY', 'SMU', 'OUTGOING', 10),
 ('FS', 'Fuel Surcharge', 'SMU', 'OUTGOING', 11),
 ('DG', 'Biaya DG', 'SMU', 'OUTGOING', 12),
 ('JASA', 'Jasa', 'JASA', 'OUTGOING', 13),
 ('DOK_JASA', 'Dokumen Jasa', 'JASA', 'OUTGOING', 14),
 ('SURCHARGE_WH', 'Surcharge WH', 'JASA', 'OUTGOING', 15),
 ('RA', 'Biaya RA', 'JASA', 'OUTGOING', 16),
 ('PACKING', 'Packing', 'JASA', 'OUTGOING', 17),
 ('EXTRA_LOADING', 'Extra Loading', 'JASA', 'OUTGOING', 18),
 ('DOOR', 'Door', 'JASA', 'OUTGOING', 19),
 ('KARANTINA', 'Karantina', 'JASA', 'OUTGOING', 20),
 ('LOADING', 'Loading', 'JASA', 'OUTGOING', 21),
 ('LAYANAN', 'Layanan', 'JASA', 'OUTGOING', 22),
 ('LAIN', 'Lain-lain', 'JASA', 'OUTGOING', 23),
 ('PPN_SMU', 'PPN SMU', 'SMU', 'OUTGOING', 24);

-- =====================================================================
-- BAGIAN 5: ROLE & HAK AKSES + IZIN EXPORT
-- (sumber: dmk_role.sql + izin EXPORT dari migrasi-5item-backend.sql)
-- =====================================================================

SET NAMES utf8mb4;

INSERT INTO aksi (kode, nama, urutan) VALUES
 ('VIEW', 'Lihat', 1), ('ADD', 'Tambah', 2), ('EDIT', 'Ubah', 3), ('DELETE', 'Hapus', 4),
 ('PRINT', 'Cetak', 5), ('EXPORT', 'Ekspor', 6), ('IMPORT', 'Impor', 7), ('VOID', 'Void', 8),
 ('APPROVE', 'Setujui', 9), ('KOREKSI', 'Koreksi', 10), ('PRN_KOREKSI', 'Cetak Koreksi', 11),
 ('COPY_TO', 'Copy To', 12), ('CSH_DRAWER', 'Cash Drawer', 13), ('PENDING', 'Pending', 14),
 ('RINC_BAYAR', 'Rincian Bayar', 15), ('REF_RATE', 'Refresh Rate', 16), ('DEL_PERIODE', 'Hapus Periode', 17);

INSERT INTO menu (kode, nama, modul, urutan) VALUES
 ('MD', 'Master Data', 'master-data', 1),
 ('MD.KONSUMEN', 'Konsumen', 'master-data', 1),
 ('MD.VENDOR', 'Vendor', 'master-data', 2),
 ('MD.VENDOR_RA', 'Vendor RA', 'master-data', 3),
 ('MD.KOTA', 'Kota', 'master-data', 4),
 ('MD.AREA', 'Area', 'master-data', 5),
 ('MD.PORT', 'Port', 'master-data', 6),
 ('MD.JENIS_SPECIFIC_CARGO', 'Jenis Specific Cargo', 'master-data', 7),
 ('MD.GROUP_MASKAPAI', 'Group Maskapai', 'master-data', 8),
 ('MD.MASKAPAI', 'Maskapai Penerbangan', 'master-data', 9),
 ('MD.AKUN', 'Kode Akun', 'master-data', 10),

 ('RT', 'Rates', 'rates', 2),
 ('RT.IN', 'Incoming', 'rates', 1),
 ('RT.IN.WAREHOUSE', 'Incoming Warehouse', 'rates', 1),
 ('RT.OUT', 'Outgoing', 'rates', 2),
 ('RT.OUT.WAREHOUSE', 'Warehouse', 'rates', 1),
 ('RT.OUT.RA_POKOK', 'RA Pokok', 'rates', 2),
 ('RT.OUT.RA_JUAL', 'RA Jual', 'rates', 3),
 ('RT.OUT.LOADING', 'Loading', 'rates', 4),
 ('RT.OUT.MASKAPAI_POKOK', 'Maskapai Pokok', 'rates', 5),
 ('RT.OUT.MASKAPAI_JUAL', 'Maskapai Jual', 'rates', 6),
 ('RT.OUT.MASKAPAI_VENDOR', 'Maskapai Vendor', 'rates', 7),
 ('RT.OUT.PROMO', 'Promo Outgoing Maskapai', 'rates', 8),
 ('RT.DOOR', 'Door', 'rates', 3),
 ('RT.DOOR.AMBIL', 'Ambil dari Door', 'rates', 1),
 ('RT.DOOR.KIRIM', 'Kirim ke Door', 'rates', 2),

 ('CG', 'Cargo', 'cargo', 3),
 ('CG.IN', 'Incoming', 'cargo', 1),
 ('CG.IN.CHECKLIST', 'Checklist Incoming', 'cargo', 1),
 ('CG.IN.TT', 'Tanda Terima Incoming', 'cargo', 2),
 ('CG.OUT', 'Outgoing', 'cargo', 2),
 ('CG.OUT.STOK_SMU', 'Stok SMU', 'cargo', 1),
 ('CG.OUT.TT', 'Tanda Terima Outgoing', 'cargo', 2),
 ('CG.OUT.CHECKLIST', 'Checklist Outgoing', 'cargo', 3),
 ('CG.OUT.CHECKLIST_WH', 'Checklist Warehouse', 'cargo', 4),
 ('CG.OUT.MONITORING', 'Monitoring Outgoing', 'cargo', 5),
 ('CG.OUT.LIST_RATES', 'List Rates Outgoing', 'cargo', 6),

 ('FN', 'Finance', 'finance', 4),
 ('FN.TUNAI', 'Pembayaran Tunai', 'finance', 1),
 ('FN.TAGIH_PIUTANG', 'Penagihan Piutang', 'finance', 2),
 ('FN.TAGIH_PIUTANG.OUTGOING', 'Outgoing', 'finance', 1),
 ('FN.TAGIH_PIUTANG.SMU', 'SMU', 'finance', 2),
 ('FN.TAGIH_PIUTANG.WH_INCOMING', 'Warehouse Incoming', 'finance', 3),
 ('FN.TAGIH_PIUTANG.WH_OUTGOING', 'Warehouse Outgoing', 'finance', 4),
 ('FN.TAGIH_HUTANG', 'Penagihan Hutang', 'finance', 3),
 ('FN.TAGIH_HUTANG.MASKAPAI', 'Penagihan Maskapai', 'finance', 1),
 ('FN.TAGIH_HUTANG.VENDOR', 'Penagihan Vendor', 'finance', 2),
 ('FN.TAGIH_HUTANG.LOADING', 'Penagihan Loading', 'finance', 3),
 ('FN.BAYAR_PIUTANG', 'Pembayaran Piutang', 'finance', 4),
 ('FN.BAYAR_PIUTANG.KONSUMEN', 'Konsumen', 'finance', 1),
 ('FN.BAYAR_HUTANG', 'Pembayaran Hutang', 'finance', 5),
 ('FN.BAYAR_HUTANG.MASKAPAI', 'Pembayaran Maskapai', 'finance', 1),
 ('FN.BAYAR_HUTANG.VENDOR', 'Pembayaran Vendor', 'finance', 2),
 ('FN.BAYAR_HUTANG.LOADING', 'Pembayaran Loading', 'finance', 3),
 ('FN.DEPOSIT', 'Deposit', 'finance', 6),
 ('FN.DEPOSIT.KONSUMEN', 'Deposit Konsumen', 'finance', 1),
 ('FN.DEPOSIT.MASKAPAI', 'Deposit Maskapai', 'finance', 2),
 ('FN.DEPOSIT.WAREHOUSE', 'Deposit Warehouse', 'finance', 3),
 ('FN.DEPOSIT.RA', 'Deposit RA', 'finance', 4),
 ('FN.DEPOSIT.CHECKLIST_MASKAPAI', 'Checklist Maskapai', 'finance', 5),
 ('FN.DEPOSIT.CHECKLIST_DO_IN', 'Checklist DO Incoming', 'finance', 6),
 ('FN.DEPOSIT.CHECKLIST_DO_OUT', 'Checklist DO Outgoing', 'finance', 7),
 ('FN.DEPOSIT.CHECKLIST_DO_RA', 'Checklist DO RA', 'finance', 8),

 ('AC', 'Accounting', 'accounting', 5),
 ('AC.KAS', 'Kas Masuk atau Keluar', 'accounting', 1),
 ('AC.BANK', 'Bank Masuk atau Keluar', 'accounting', 2),
 ('AC.REKONSILIASI', 'Rekonsiliasi Bank', 'accounting', 3),
 ('AC.JURNAL_UMUM', 'Jurnal Umum', 'accounting', 4),
 ('AC.HISTORY_AKUN', 'History Akun', 'accounting', 5),

 ('PF', 'Preferences', 'preferences', 8),
 ('PF.DEFAULT_AKUN', 'Default Akun', 'preferences', 1),

 ('ABS', 'Absensi', 'absensi', 9),
 ('ABS.SHIFT', 'Shift', 'absensi', 1),
 ('ABS.ROSTER', 'Roster', 'absensi', 2),
 ('ABS.ABSENSI', 'Absensi', 'absensi', 3),
 ('ABS.APPROVAL', 'Approval Izin', 'absensi', 4),

 ('SYS', 'Sistem', 'sistem', 10),
 ('SYS.PENGGUNA', 'Pengguna', 'sistem', 1),
 ('SYS.ROLE', 'Role & Hak Akses', 'sistem', 2),
 ('SYS.KARYAWAN', 'Karyawan', 'sistem', 3),
 ('SYS.COMPANY', 'Company', 'sistem', 4),
 ('SYS.AUDIT_LOG', 'Audit Log', 'sistem', 5);

UPDATE menu c
JOIN menu p ON p.kode = LEFT(c.kode, LENGTH(c.kode) - LENGTH(SUBSTRING_INDEX(c.kode, '.', -1)) - 1)
SET c.parent_id = p.id
WHERE c.kode LIKE '%.%';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'EDIT', 'DELETE')
WHERE m.kode LIKE 'MD.%' OR m.kode LIKE 'RT.%.%';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'EDIT', 'DELETE', 'PRINT')
WHERE m.kode IN ('AC.REKONSILIASI', 'PF.DEFAULT_AKUN', 'SYS.KARYAWAN', 'SYS.COMPANY', 'ABS.SHIFT', 'ABS.ROSTER');

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'EDIT', 'DELETE')
WHERE m.kode = 'CG.IN.CHECKLIST';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'DELETE')
WHERE m.kode = 'CG.OUT.STOK_SMU';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'EDIT', 'PRINT')
WHERE m.kode IN ('CG.OUT.CHECKLIST', 'CG.OUT.CHECKLIST_WH');

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'EDIT', 'VOID', 'PRINT')
WHERE m.kode IN ('CG.IN.TT', 'CG.OUT.TT');

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode = 'VIEW'
WHERE m.kode IN ('CG.OUT.MONITORING', 'CG.OUT.LIST_RATES');

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'PRINT')
WHERE m.kode = 'AC.HISTORY_AKUN';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'EDIT', 'PRINT')
WHERE m.kode IN ('FN.TUNAI', 'ABS.ABSENSI') OR m.kode LIKE 'FN.%.%';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'VOID', 'PRINT')
WHERE m.kode IN ('AC.KAS', 'AC.BANK', 'AC.JURNAL_UMUM');

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'EDIT')
WHERE m.kode = 'SYS.PENGGUNA';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'ADD', 'EDIT', 'DELETE')
WHERE m.kode = 'SYS.ROLE';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode = 'VIEW'
WHERE m.kode = 'SYS.AUDIT_LOG';

INSERT INTO menu_aksi (menu_id, aksi_kode)
SELECT m.id, a.kode FROM menu m JOIN aksi a ON a.kode IN ('VIEW', 'APPROVE')
WHERE m.kode = 'ABS.APPROVAL';

INSERT INTO app_role (kode, nama, keterangan) VALUES
 ('ADMIN', 'Administrator', 'Izin penuh atas semua menu & aksi; dibuat dari data awal');

INSERT INTO role_permission (role_id, menu_id, aksi_kode)
SELECT r.id, ma.menu_id, ma.aksi_kode FROM app_role r CROSS JOIN menu_aksi ma
WHERE r.kode = 'ADMIN';

-- Izin EXPORT menu Maskapai Jual (ekspor Excel rate tujuan):
INSERT IGNORE INTO menu_aksi (menu_id, aksi_kode)
SELECT id, 'EXPORT' FROM menu WHERE kode = 'RT.OUT.MASKAPAI_JUAL';

INSERT IGNORE INTO role_permission (role_id, menu_id, aksi_kode)
SELECT r.id, m.id, 'EXPORT'
  FROM app_role r JOIN menu m ON m.kode = 'RT.OUT.MASKAPAI_JUAL'
 WHERE r.kode = 'ADMIN';

-- =====================================================================
-- BAGIAN 6: DATA DUMMY 3 CABANG SUB01/KLT01/BTU01
-- (sumber: seed-dummy-3-cabang.sql)
-- =====================================================================

SET NAMES utf8mb4;

-- ---------- 1. MASTER GLOBAL: kota, area, company, jenis specific, group, shift ----------
INSERT IGNORE INTO kota (kode, nama) VALUES
 ('SUB','Surabaya [DUMMY]'),('SOC','Solo [DUMMY]'),('CGK','Jakarta [DUMMY]'),
 ('MLG','Malang [DUMMY]'),('DPS','Denpasar [DUMMY]'),('BTU','Batu [DUMMY]'),
 ('KLT','Klaten [DUMMY]');

INSERT IGNORE INTO area (kota_id, kode, nama)
SELECT k.id, d.kode, d.nama FROM (
  SELECT 'SUB' kota,'DUMMY-SUB' kode,'Area Surabaya [DUMMY]' nama UNION ALL
  SELECT 'SOC','DUMMY-SOC','Area Solo [DUMMY]' UNION ALL
  SELECT 'CGK','DUMMY-CGK','Area Jakarta [DUMMY]' UNION ALL
  SELECT 'MLG','DUMMY-MLG','Area Malang [DUMMY]' UNION ALL
  SELECT 'DPS','DUMMY-DPS','Area Denpasar [DUMMY]' UNION ALL
  SELECT 'BTU','DUMMY-BTU','Area Batu [DUMMY]' UNION ALL
  SELECT 'KLT','DUMMY-KLT','Area Klaten [DUMMY]'
) d JOIN kota k ON k.kode=d.kota;

INSERT IGNORE INTO company (kode, nama, alamat)
VALUES ('DUMMY-DMK','PT Dian Mega Kurnia [DUMMY]','Area Cargo Bandara Juanda, Surabaya [DUMMY]');

INSERT IGNORE INTO jenis_specific_cargo (kode, nama) VALUES
 ('DUMMY-PER','Perishable [DUMMY]'),('DUMMY-DG','Dangerous Goods [DUMMY]'),
 ('DUMMY-VAL','Valuable Cargo [DUMMY]');

INSERT IGNORE INTO group_maskapai (kode, nama, format_smu, tipe_deposit, beli_dari_vendor, ada_biaya_loading, divisor_berat_volume) VALUES
 ('DUMMY-LION','LION GROUP [DUMMY]','990-####-####','DEPOSIT_CHECKLIST',1,1,6000),
 ('DUMMY-CITILINK','CITILINK GROUP [DUMMY]','888-####-####','DEPOSIT_CHECKLIST',1,1,6000),
 ('DUMMY-GARUDA','GARUDA GROUP [DUMMY]','126-####-####','DEPOSIT_PENAGIHAN',0,1,6000);

INSERT IGNORE INTO shift (kode, nama, jam_masuk, jam_pulang, toleransi_telat_menit, lintas_hari) VALUES
 ('DUMMY-PAGI','Shift Pagi [DUMMY]','08:00:00','17:00:00',15,0),
 ('DUMMY-MALAM','Shift Malam [DUMMY]','20:00:00','05:00:00',15,1);

-- ---------- 2. AKUN (global) + laporan grup + eliminasi ----------
INSERT IGNORE INTO akun (no_akun,nama,tipe_akun,normal_balance,statement,level,is_postable) VALUES ('1','Aset [DUMMY]',1,'D','B',1,0);
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1','Aset Lancar [DUMMY]',id,1,'D','B',2,0 FROM akun WHERE no_akun='1';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.01','Kas [DUMMY]',id,1,'D','B',3,0 FROM akun WHERE no_akun='1.1';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.02','Bank [DUMMY]',id,1,'D','B',3,0 FROM akun WHERE no_akun='1.1';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.03','Piutang & Uang Muka [DUMMY]',id,1,'D','B',3,0 FROM akun WHERE no_akun='1.1';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.01.01','Kas Besar [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.01';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.02.01','Bank Surabaya 1 [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.02';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.02.02','Bank Klaten [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.02';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.02.03','Bank Batu [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.02';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.03.01','Piutang Umum [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.03';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.03.02','Uang Muka Maskapai [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.03';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.03.03','Uang Muka Warehouse [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.03';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.03.04','Uang Muka RA [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.03';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '1.1.03.05','Piutang WH [DUMMY]',id,1,'D','B',4,1 FROM akun WHERE no_akun='1.1.03';
INSERT IGNORE INTO akun (no_akun,nama,tipe_akun,normal_balance,statement,level,is_postable) VALUES ('2','Kewajiban [DUMMY]',2,'K','B',1,0);
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '2.1','Kewajiban Lancar [DUMMY]',id,2,'K','B',2,0 FROM akun WHERE no_akun='2';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '2.1.01','Hutang Usaha [DUMMY]',id,2,'K','B',3,0 FROM akun WHERE no_akun='2.1';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '2.1.01.01','Hutang SMU [DUMMY]',id,2,'K','B',4,1 FROM akun WHERE no_akun='2.1.01';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '2.1.01.02','Hutang Vendor [DUMMY]',id,2,'K','B',4,1 FROM akun WHERE no_akun='2.1.01';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '2.1.01.03','Hutang RA [DUMMY]',id,2,'K','B',4,1 FROM akun WHERE no_akun='2.1.01';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '2.1.01.04','Hutang PPN [DUMMY]',id,2,'K','B',4,1 FROM akun WHERE no_akun='2.1.01';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '2.1.01.05','Uang Muka Konsumen [DUMMY]',id,2,'K','B',4,1 FROM akun WHERE no_akun='2.1.01';
INSERT IGNORE INTO akun (no_akun,nama,tipe_akun,normal_balance,statement,level,is_postable) VALUES ('3','Ekuitas [DUMMY]',3,'K','B',1,0);
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '3.1.01.01','Modal [DUMMY]',id,3,'K','B',2,1 FROM akun WHERE no_akun='3';
INSERT IGNORE INTO akun (no_akun,nama,tipe_akun,normal_balance,statement,level,is_postable) VALUES ('4','Pendapatan [DUMMY]',4,'K','I',1,0);
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '4.1.01.01','Pendapatan Outgoing [DUMMY]',id,4,'K','I',2,1 FROM akun WHERE no_akun='4';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '4.1.01.02','Pendapatan Incoming [DUMMY]',id,4,'K','I',2,1 FROM akun WHERE no_akun='4';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '4.1.01.03','Komisi SMU [DUMMY]',id,4,'K','I',2,1 FROM akun WHERE no_akun='4';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '4.1.01.04','Pendapatan Lain-lain [DUMMY]',id,4,'K','I',2,1 FROM akun WHERE no_akun='4';
INSERT IGNORE INTO akun (no_akun,nama,tipe_akun,normal_balance,statement,level,is_postable) VALUES ('5','Beban [DUMMY]',5,'D','I',1,0);
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '5.1.01.01','Beban SMU [DUMMY]',id,5,'D','I',2,1 FROM akun WHERE no_akun='5';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '5.1.01.02','Beban Warehouse [DUMMY]',id,5,'D','I',2,1 FROM akun WHERE no_akun='5';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '5.1.01.03','Beban RA [DUMMY]',id,5,'D','I',2,1 FROM akun WHERE no_akun='5';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '5.1.01.04','Beban Vendor [DUMMY]',id,5,'D','I',2,1 FROM akun WHERE no_akun='5';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '5.1.01.05','Beban Lain-lain [DUMMY]',id,5,'D','I',2,1 FROM akun WHERE no_akun='5';
INSERT IGNORE INTO akun (no_akun,nama,parent_id,tipe_akun,normal_balance,statement,level,is_postable) SELECT '5.1.01.06','Beban Loading [DUMMY]',id,5,'D','I',2,1 FROM akun WHERE no_akun='5';

INSERT IGNORE INTO laporan_grup (jenis,kode_grup,nama,urutan) VALUES
 ('NERACA','DUMMY-AKTIVA','Aktiva [DUMMY]',1),('NERACA','DUMMY-PASIVA','Pasiva [DUMMY]',2),
 ('LABA_RUGI','DUMMY-PENDAPATAN','Pendapatan [DUMMY]',1),('LABA_RUGI','DUMMY-BEBAN','Beban [DUMMY]',2);
INSERT IGNORE INTO laporan_grup_akun (grup_id,akun_id,urutan)
SELECT g.id,a.id,d.urutan FROM (
 SELECT 'DUMMY-AKTIVA' grup,'1.1.01.01' akun,1 urutan UNION ALL SELECT 'DUMMY-AKTIVA','1.1.03.01',2
 UNION ALL SELECT 'DUMMY-PASIVA','2.1.01.01',1 UNION ALL SELECT 'DUMMY-PASIVA','3.1.01.01',2
 UNION ALL SELECT 'DUMMY-PENDAPATAN','4.1.01.01',1 UNION ALL SELECT 'DUMMY-PENDAPATAN','4.1.01.02',2
 UNION ALL SELECT 'DUMMY-BEBAN','5.1.01.01',1 UNION ALL SELECT 'DUMMY-BEBAN','5.1.01.02',2
) d JOIN laporan_grup g ON g.kode_grup=d.grup JOIN akun a ON a.no_akun=d.akun;
INSERT IGNORE INTO akun_eliminasi (akun_id,keterangan)
SELECT id,'Akun eliminasi contoh [DUMMY]' FROM akun WHERE no_akun='3.1.01.01';


-- =====================================================================
-- CABANG SUB01 (Surabaya 1) faktor nominal x3
-- =====================================================================
UPDATE port p JOIN company c ON c.kode='DUMMY-DMK'
SET p.company_id=c.id, p.nama='Surabaya 1 [DUMMY]', p.kota='Surabaya',
    p.alamat='Alamat cabang Surabaya 1 [DUMMY]', p.telp='0800-0000-3003',
    p.kontak_person='Kepala Cabang Surabaya 1 [DUMMY]', p.email='sub01@dummy.test',
    p.no_hp1='0813-0000-0003', p.lat=-7.3797000, p.lng=112.7868000, p.radius_m=200
WHERE p.inisial='SUB01' AND p.nama=p.inisial;
INSERT IGNORE INTO employee (nik,nama,port_id,jabatan,no_hp,email,tgl_masuk)
SELECT 'DUMMY-SUB01-001','Supervisor Surabaya 1 [DUMMY]',id,'Supervisor','0813-1111-0003','spv.sub01@dummy.test',DATE_SUB(CURDATE(),INTERVAL 2 YEAR) FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO employee (nik,nama,port_id,supervisor_id,jabatan,no_hp,email,tgl_masuk)
SELECT 'DUMMY-SUB01-002','Staf Cargo Surabaya 1 [DUMMY]',p.id,e.id,'Staf Cargo','0813-2222-0003','staf.sub01@dummy.test',DATE_SUB(CURDATE(),INTERVAL 1 YEAR)
FROM port p JOIN employee e ON e.nik='DUMMY-SUB01-001' WHERE p.inisial='SUB01';
INSERT IGNORE INTO document_counter (port_id,doc_type,periode_key,last_number)
SELECT id,d.doc_type,DATE_FORMAT(CURDATE(),'%Y%m'),2 FROM port
JOIN (SELECT 'TT_OUT' doc_type UNION ALL SELECT 'TT_IN' UNION ALL SELECT 'PENAGIHAN' UNION ALL SELECT 'PEMBAYARAN') d
WHERE inisial='SUB01';
INSERT INTO audit_log (kategori,aksi,username,port_id,tabel,record_id,sesudah,request_id)
SELECT 'DATA','SEED_DUMMY','dummy-seed',id,'port',inisial,JSON_OBJECT('dummy',TRUE,'cabang',inisial),'DUMMY-SEED-SUB01'
FROM port WHERE inisial='SUB01'
AND NOT EXISTS (SELECT 1 FROM audit_log WHERE request_id='DUMMY-SEED-SUB01');
INSERT IGNORE INTO maskapai (kode,port_id,group_maskapai_id,nama,tampilan_report,format_smu,pembulatan_berat_volume,penghitungan_surcharge,berat_minim_kg,tipe_hitung_smu_per_kg)
SELECT 'MP-DMY-SUB01',p.id,g.id,'LION AIR Surabaya 1 [DUMMY]','LION AIR','990-####-####','ROUND_UP','Berdasarkan Jml Kg Terbesar',10,2
FROM port p JOIN group_maskapai g ON g.kode='DUMMY-LION' WHERE p.inisial='SUB01';
INSERT IGNORE INTO maskapai_ketentuan (maskapai_id,jenis,max_koli_per_smu,berat_max_per_smu_kg,berat_max_per_koli_kg)
SELECT m.id,d.jenis,100,1000,100 FROM maskapai m
JOIN (SELECT 'DIRECT' jenis UNION ALL SELECT 'TRANSIT') d WHERE m.kode='MP-DMY-SUB01';
INSERT IGNORE INTO maskapai_berat_minim_khusus (maskapai_id,kota_id,berat_minim_kg)
SELECT m.id,k.id,10 FROM maskapai m JOIN kota k ON k.kode='CGK' WHERE m.kode='MP-DMY-SUB01';
INSERT IGNORE INTO maskapai_range_kg (maskapai_id,kode,range_awal_kg,range_akhir_kg)
SELECT id,'DUMMY-10-50',10,50 FROM maskapai WHERE kode='MP-DMY-SUB01';
INSERT IGNORE INTO maskapai_range_kg (maskapai_id,kode,range_awal_kg,range_akhir_kg)
SELECT id,'DUMMY-50-100',50,100 FROM maskapai WHERE kode='MP-DMY-SUB01';
INSERT IGNORE INTO maskapai_surcharge_specific (maskapai_id,jenis_specific_cargo_id,surcharge_persen)
SELECT m.id,j.id,10 FROM maskapai m JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE m.kode='MP-DMY-SUB01';
INSERT INTO maskapai_surcharge_heavy (maskapai_id,berat_min_kg,berat_max_kg,surcharge_persen)
SELECT id,50,100,15 FROM maskapai WHERE kode='MP-DMY-SUB01'
AND NOT EXISTS (SELECT 1 FROM maskapai_surcharge_heavy h WHERE h.maskapai_id=maskapai.id AND h.berat_min_kg=50);
INSERT IGNORE INTO konsumen (kode,port_id,nama,nama_tagihan,alamat,kota,telp,kontak_person,email,no_hp1,tipe_konsumen,tampilan_biaya_dok_wh,input_berat,batas_max_piutang,ppn_kategori,perhitungan_ppn_outgoing,pph_handling_mode,perhitungan_pph_outgoing,perhitungan_ppn_incoming,pakai_deposit,pajak_id_tipe,pajak_id_nomor,pajak_nama)
SELECT 'KS-DMY-SUB01-001',id,'PT Konsumen 001 Surabaya 1 [DUMMY]','PT Konsumen 001 Surabaya 1 [DUMMY]','Jl. Dummy No. 3','Surabaya','0800-1111-0003','Kontak Dummy SUB01','konsumen001.sub01@dummy.test','0813-3333-0003','Umum (SMU Hrg Jual)','Tampilkan Sendiri','RINCI',30000000,'BESARAN_TERTENTU','Semua','TIDAK_ADA','Jasa Saja','Jasa + Dok. Jasa',1,'NPWP','00.000.000.0-000.003','PT Konsumen 001 Surabaya 1 [DUMMY]' FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO konsumen (kode,port_id,nama,nama_tagihan,alamat,kota,telp,kontak_person,email,no_hp1,tipe_konsumen,tampilan_biaya_dok_wh,input_berat,batas_max_piutang,ppn_kategori,perhitungan_ppn_outgoing,pph_handling_mode,perhitungan_pph_outgoing,perhitungan_ppn_incoming,pakai_deposit,pajak_id_tipe,pajak_id_nomor,pajak_nama)
SELECT 'KS-DMY-SUB01-002',id,'PT Konsumen 002 Surabaya 1 [DUMMY]','PT Konsumen 002 Surabaya 1 [DUMMY]','Jl. Dummy No. 3','Surabaya','0800-1111-0003','Kontak Dummy SUB01','konsumen002.sub01@dummy.test','0813-3333-0003','Ekspedisi (SMU Hrg Jual)','Tampilkan Sendiri','RINCI',30000000,'BESARAN_TERTENTU','Semua','TIDAK_ADA','Jasa Saja','Jasa + Dok. Jasa',0,'NPWP','00.000.000.0-000.003','PT Konsumen 002 Surabaya 1 [DUMMY]' FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO vendor (kode,port_id,nama,alamat,kota,telp,kontak_person,email,no_hp1,ppn_kategori)
SELECT 'VD-DMY-SUB01',id,'PT Vendor Surabaya 1 [DUMMY]','Jl. Vendor Dummy No. 3','Surabaya','0800-2222-0003','Kontak Vendor Dummy','vendor.sub01@dummy.test','0813-4444-0003','TIDAK_ADA' FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO vendor_ra (kode,port_id,nama,alamat,kota,telp,kontak_person,email,no_hp1)
SELECT 'VR-DMY-SUB01',id,'RA Surabaya 1 [DUMMY]','Jl. RA Dummy No. 3','Surabaya','0800-3333-0003','Kontak RA Dummy','ra.sub01@dummy.test','0813-5555-0003' FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO konsumen_maskapai_diskon (konsumen_id,maskapai_id,diskon_persen)
SELECT k.id,m.id,5 FROM konsumen k JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE k.kode='KS-DMY-SUB01-001';
-- Rates SUB01: tarif bandara mengikuti dummy harga client
-- (PJKP2U outgoing 541, incoming 576, Jaster pokok 388,50 = 350 x 1,11).
INSERT IGNORE INTO rate_incoming_wh (port_id,pokok_biaya_admin,pokok_per_kg,pakai_deposit,pokok_biaya_print_smu,pokok_pjkp2u_per_kg,jual_biaya_admin,jual_per_kg,jual_tarif_berat_minim)
SELECT id,22500,388.50,1,15000,576,30000,3000,30000 FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO rate_incoming_wh_surcharge (port_id,jenis_specific_cargo_id,surcharge_persen)
SELECT p.id,j.id,10 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_incoming_wh_handling (port_id,group_maskapai_id,handling_per_kg)
SELECT p.id,g.id,340 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-LION' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_outgoing_wh (port_id,pokok_biaya_admin,pokok_per_kg,pokok_void_dokumen,pokok_void_per_kg,pokok_pjkp2u_per_kg,jual_umum_per_kg)
SELECT id,22500,388.50,75000,1500,541,3000 FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO rate_outgoing_wh_surcharge (port_id,jenis_specific_cargo_id,surcharge_persen)
SELECT p.id,j.id,10 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_outgoing_wh_handling_pokok (port_id,group_maskapai_id,handling_per_kg)
SELECT p.id,g.id,340 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-LION' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_outgoing_wh_handling_jual (port_id,maskapai_id,biaya_umum)
SELECT p.id,m.id,1500 FROM port p JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_outgoing_wh_handling_jual_kota (handling_jual_id,kota_id,handling_per_kg)
SELECT h.id,k.id,1500 FROM rate_outgoing_wh_handling_jual h
JOIN port p ON p.id=h.port_id JOIN kota k ON k.kode='CGK' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_outgoing_wh_jual_khusus (port_id,konsumen_id,biaya_wh_per_kg)
SELECT p.id,k.id,2700 FROM port p JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_outgoing_wh_jual_khusus_admin (jual_khusus_id,group_maskapai_id,biaya_admin)
SELECT j.id,g.id,22500 FROM rate_outgoing_wh_jual_khusus j
JOIN port p ON p.id=j.port_id JOIN group_maskapai g ON g.kode='DUMMY-LION' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_ra_pokok (port_id,vendor_ra_id,general_per_kg,heavy_per_kg)
SELECT p.id,v.id,700,900 FROM port p JOIN vendor_ra v ON v.kode='VR-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_ra_pokok_specific (rate_id,jenis_specific_cargo_id,harga_pokok_per_kg)
SELECT r.id,j.id,1000 FROM rate_ra_pokok r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_ra_jual (port_id,general_per_kg,heavy_batas_kg,heavy_per_kg)
SELECT id,3000,50,3900 FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO rate_ra_jual_specific (port_id,jenis_specific_cargo_id,harga_jual_per_kg)
SELECT p.id,j.id,4500 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_loading (port_id,group_maskapai_id,general_per_kg,general_per_koli,heavy_per_kg,heavy_per_koli)
SELECT p.id,g.id,900,15000,1500,24000 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-LION' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_loading_specific (rate_id,jenis_specific_cargo_id,harga_pokok_per_kg,harga_pokok_per_koli)
SELECT r.id,j.id,1200,18000 FROM rate_loading r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_pokok (port_id,group_maskapai_id,harga_pokok_dok,potongan_persen,ppn_smu_persen,ppn_komisi_persen,pph_komisi_persen,harga_pokok_void,ppn_smu_mode,fs_berat_minim_kg,fs_tarif_berat_minim,fs_tarif_diatas_per_kg,dg_tarif_per_smu)
SELECT p.id,g.id,25000,3,11,11,2,75000,'TERMASUK_BIAYA_DOKUMEN',10,150000,15000,300000
FROM port p JOIN group_maskapai g ON g.kode='DUMMY-LION' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_pokok_kota (rate_id,kota_id,range_kg_id,kelas,harga_pokok)
SELECT r.id,k.id,rk.id,NULL,24000 FROM rate_maskapai_pokok r
JOIN port p ON p.id=r.port_id JOIN kota k ON k.kode='CGK'
JOIN maskapai m ON m.kode='MP-DMY-SUB01'
JOIN maskapai_range_kg rk ON rk.maskapai_id=m.id AND rk.kode='DUMMY-10-50'
WHERE p.inisial='SUB01';
INSERT INTO rate_maskapai_pokok_premi (rate_id,range_min,range_max,biaya)
SELECT r.id,0,1000000,15000 FROM rate_maskapai_pokok r JOIN port p ON p.id=r.port_id
WHERE p.inisial='SUB01' AND NOT EXISTS (SELECT 1 FROM rate_maskapai_pokok_premi x WHERE x.rate_id=r.id AND x.range_min=0);
INSERT IGNORE INTO rate_maskapai_pokok_charge (rate_id,jenis,perhitungan_berat,biaya_outgoing,biaya_incoming,ada_ppn_smu)
SELECT r.id,d.jenis,'BERAT_ACTUAL',d.outb,d.inb,1 FROM rate_maskapai_pokok r
JOIN port p ON p.id=r.port_id
JOIN (SELECT 'CHC' jenis,180 outb,0 inb UNION ALL SELECT 'THC',100,100 UNION ALL SELECT 'MY',50,50) d
WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_pokok_charge_kota (charge_id,kota_id)
SELECT c.id,k.id FROM rate_maskapai_pokok_charge c
JOIN rate_maskapai_pokok r ON r.id=c.rate_id JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='CGK' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_pokok_surcharge (rate_id,jenis_specific_cargo_id,surcharge_persen,harga_pokok_per_kg)
SELECT r.id,j.id,10,3000 FROM rate_maskapai_pokok r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_pokok_surcharge_kota (surcharge_id,kota_id,harga_minim,harga_normal)
SELECT s.id,k.id,30000,3000 FROM rate_maskapai_pokok_surcharge s
JOIN rate_maskapai_pokok r ON r.id=s.rate_id JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='CGK' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_jual (port_id,kota_asal_id,maskapai_id,harga_pokok_dok,harga_jual_dok,potongan_persen,ppn_smu_persen,ppn_komisi_persen,pph_komisi_persen,harga_pokok_void,harga_jual_void,ppn_smu_mode,fs_pokok_tarif_minim,fs_pokok_tarif_diatas,fs_jual_tarif_minim,fs_jual_tarif_diatas)
SELECT p.id,ka.id,m.id,25000,90000,3,11,11,2,75000,90000,'TERMASUK_BIAYA_DOKUMEN',150000,15000,180000,18000
FROM port p JOIN kota ka ON ka.kode='SUB' JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_jual_kota (rate_id,kota_id,range_kg_id,kelas,harga_pokok,harga_jual_allin,harga_minimum)
SELECT r.id,k.id,rk.id,NULL,24000,30000,300000 FROM rate_maskapai_jual r
JOIN port p ON p.id=r.port_id JOIN kota k ON k.kode='CGK'
JOIN maskapai m ON m.kode='MP-DMY-SUB01'
JOIN maskapai_range_kg rk ON rk.maskapai_id=m.id AND rk.kode='DUMMY-10-50'
WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_jual_surcharge (rate_id,jenis_specific_cargo_id,kota_id,harga_pokok_minim,harga_pokok_normal,harga_jual_minim,harga_jual_normal)
SELECT r.id,j.id,k.id,30000,3000,45000,4500 FROM rate_maskapai_jual r
JOIN port p ON p.id=r.port_id JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER'
JOIN kota k ON k.kode='CGK' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_vendor (port_id,kota_asal_id,vendor_id,maskapai_id,harga_pokok_dok,harga_pokok_void)
SELECT p.id,ka.id,v.id,m.id,25000,75000 FROM port p
JOIN kota ka ON ka.kode='SUB' JOIN vendor v ON v.kode='VD-DMY-SUB01'
JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_maskapai_vendor_kota (rate_id,kota_id,harga_pokok)
SELECT r.id,k.id,22500 FROM rate_maskapai_vendor r JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='CGK' WHERE p.inisial='SUB01';
INSERT IGNORE INTO promo_maskapai (no_promo,port_id,kota_asal_id,maskapai_id,tgl_pembuatan,periode_awal,periode_akhir,jenis_cargo,nama_promo,no_flight)
SELECT 'PROMO-DMY-SUB01',p.id,ka.id,m.id,CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),'GENERAL','Promo Surabaya 1 [DUMMY]','JT-DMY1'
FROM port p JOIN kota ka ON ka.kode='SUB' JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO promo_maskapai_kota (promo_id,kota_id,harga_pokok,harga_minimum)
SELECT pr.id,k.id,21000,210000 FROM promo_maskapai pr JOIN kota k ON k.kode='CGK'
WHERE pr.no_promo='PROMO-DMY-SUB01';
INSERT IGNORE INTO rate_door_ambil (port_id,area_id,harga_pokok,harga_jual)
SELECT p.id,a.id,60000,90000 FROM port p JOIN area a ON a.kode='DUMMY-SUB' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rate_door_kirim (port_id,kota_id,area_id,harga_pokok,harga_jual)
SELECT p.id,k.id,a.id,75000,105000 FROM port p JOIN kota k ON k.kode='CGK'
JOIN area a ON a.kode='DUMMY-CGK' WHERE p.inisial='SUB01';
INSERT INTO stok_smu_batch (port_id,tanggal,maskapai_id,format_database,format_input,maks_poin,nilai_awal,nilai_akhir,jumlah)
SELECT p.id,CURDATE(),m.id,'990-####-####','990-####-####',4,'DMY-SUB01-0001','DMY-SUB01-0003',3
FROM port p JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE p.inisial='SUB01'
AND NOT EXISTS (SELECT 1 FROM stok_smu_batch x WHERE x.nilai_awal='DMY-SUB01-0001');
INSERT IGNORE INTO stok_smu (batch_id,port_id,maskapai_id,no_smu,status)
SELECT bt.id,p.id,m.id,d.no_smu,d.status FROM stok_smu_batch bt
JOIN port p ON p.id=bt.port_id JOIN maskapai m ON m.kode='MP-DMY-SUB01'
JOIN (SELECT 'DMY-SUB01-0001' no_smu,'TERPAKAI' status UNION ALL SELECT 'DMY-SUB01-0002','TERSEDIA' UNION ALL SELECT 'DMY-SUB01-0003','VOID') d
WHERE bt.nilai_awal='DMY-SUB01-0001' AND p.inisial='SUB01';
INSERT IGNORE INTO tt_outgoing (no_tt,port_id,company_id,tgl_outgoing,konsumen_id,is_umum,maskapai_id,no_smu,stok_smu_id,flight,jenis_cargo,jenis_specific_cargo_id,kota_asal_id,area_asal_id,pengirim_nama,pengirim_alamat,pengirim_hp,pengirim_email,kota_tujuan_id,area_tujuan_id,penerima_nama,penerima_alamat,penerima_hp,penerima_email,total_koli,total_berat_kg,berat_dikenakan_kg,tarif_per_kg,sub_total,diskon,ppn_persen,ppn,grand_total,catatan,sts_pembayaran)
SELECT 'TT-DMY-SUB01-001',p.id,c.id,CURDATE(),k.id,0,m.id,'DMY-SUB01-001',s.id,'JT-DMY1','GENERAL',NULL,ka.id,aa.id,k.nama,'Alamat pengirim [DUMMY]','0813-6666-0003','pengirim.sub01@dummy.test',kt.id,at.id,'Penerima Surabaya 1 [DUMMY]','Alamat penerima [DUMMY]','0813-7777-0003','penerima.sub01@dummy.test',2,20,20,30000,750000,0,11,82500,832500,'TT outgoing dummy SUB01','DITAGIH'
FROM port p JOIN company c ON c.kode='DUMMY-DMK'
JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' JOIN maskapai m ON m.kode='MP-DMY-SUB01'
LEFT JOIN stok_smu s ON s.no_smu='DMY-SUB01-001'
JOIN kota ka ON ka.kode='SUB' JOIN area aa ON aa.kode='DUMMY-SUB'
JOIN kota kt ON kt.kode='CGK' JOIN area at ON at.kode='DUMMY-CGK'

WHERE p.inisial='SUB01';
INSERT IGNORE INTO tt_outgoing (no_tt,port_id,company_id,tgl_outgoing,konsumen_id,is_umum,maskapai_id,no_smu,stok_smu_id,flight,jenis_cargo,jenis_specific_cargo_id,kota_asal_id,area_asal_id,pengirim_nama,pengirim_alamat,pengirim_hp,pengirim_email,kota_tujuan_id,area_tujuan_id,penerima_nama,penerima_alamat,penerima_hp,penerima_email,total_koli,total_berat_kg,berat_dikenakan_kg,tarif_per_kg,sub_total,diskon,ppn_persen,ppn,grand_total,catatan,sts_pembayaran)
SELECT 'TT-DMY-SUB01-002',p.id,c.id,CURDATE(),k.id,0,m.id,'DMY-SUB01-002',s.id,'JT-DMY1','SPECIFIC',j.id,ka.id,aa.id,k.nama,'Alamat pengirim [DUMMY]','0813-6666-0003','pengirim.sub01@dummy.test',kt.id,at.id,'Penerima Surabaya 1 [DUMMY]','Alamat penerima [DUMMY]','0813-7777-0003','penerima.sub01@dummy.test',1,5,10,36000,450000,0,11,49500,499500,'TT outgoing dummy SUB01','BELUM'
FROM port p JOIN company c ON c.kode='DUMMY-DMK'
JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' JOIN maskapai m ON m.kode='MP-DMY-SUB01'
LEFT JOIN stok_smu s ON s.no_smu='DMY-SUB01-002'
JOIN kota ka ON ka.kode='SUB' JOIN area aa ON aa.kode='DUMMY-SUB'
JOIN kota kt ON kt.kode='CGK' JOIN area at ON at.kode='DUMMY-CGK'
LEFT JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER'
WHERE p.inisial='SUB01';
UPDATE stok_smu s JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-SUB01-001'
SET s.tt_outgoing_id=tt.id WHERE s.no_smu='DMY-SUB01-0001' AND s.tt_outgoing_id IS NULL;
INSERT IGNORE INTO tt_outgoing_barang (tt_outgoing_id,line_no,jumlah_koli,jenis_barang,panjang_cm,lebar_cm,tinggi_cm,berat_kg,jumlah_kg,keterangan)
SELECT id,1,2,'Barang general [DUMMY]',50,40,30,10,20,'Baris barang dummy SUB01' FROM tt_outgoing WHERE no_tt='TT-DMY-SUB01-001';
INSERT IGNORE INTO tt_outgoing_barang (tt_outgoing_id,line_no,jumlah_koli,jenis_barang,panjang_cm,lebar_cm,tinggi_cm,berat_kg,jumlah_kg,keterangan)
SELECT id,1,1,'Perishable [DUMMY]',40,30,20,5,5,'Kena minimum maskapai 10 kg [DUMMY]' FROM tt_outgoing WHERE no_tt='TT-DMY-SUB01-002';
-- Biaya TT: nilai_jual komponen = sub_total header.
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,d.komponen,d.qty,d.tarif,d.pokok,d.jual FROM tt_outgoing tt
JOIN (SELECT 'SMU' komponen,20 qty,30000 tarif,480000 pokok,600000 jual
      UNION ALL SELECT 'JASA',20,7500,7770,150000) d
WHERE tt.no_tt='TT-DMY-SUB01-001';
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,d.komponen,d.qty,d.tarif,d.pokok,d.jual FROM tt_outgoing tt
JOIN (SELECT 'SMU' komponen,10 qty,36000 tarif,240000 pokok,360000 jual
      UNION ALL SELECT 'JASA',10,6000,3885,60000
      UNION ALL SELECT 'RA',10,3000,7000,30000) d
WHERE tt.no_tt='TT-DMY-SUB01-002';
-- Komponen PJKP2U hanya bila migrasi sudah jalan (baris komponen ada).
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,'PJKP2U',15,541,8115,0 FROM tt_outgoing tt
JOIN biaya_komponen bc ON bc.kode='PJKP2U' WHERE tt.no_tt='TT-DMY-SUB01-001';
INSERT IGNORE INTO tt_outgoing_checklist (tt_outgoing_id,is_complete,tgl_checklist,tgl_update,keterangan)
SELECT id,1,CURDATE(),NOW(),'Checklist outgoing dummy SUB01' FROM tt_outgoing WHERE no_tt='TT-DMY-SUB01-001';
INSERT IGNORE INTO tt_outgoing_checklist (tt_outgoing_id,is_complete,tgl_checklist,tgl_update,keterangan)
SELECT id,0,CURDATE(),NOW(),'Checklist outgoing dummy SUB01 belum lengkap' FROM tt_outgoing WHERE no_tt='TT-DMY-SUB01-002';
INSERT IGNORE INTO tt_outgoing_warehouse (tt_outgoing_id,status,is_complete,tgl_update,keterangan)
SELECT id,'BERANGKAT',1,NOW(),'Warehouse dummy SUB01 berangkat' FROM tt_outgoing WHERE no_tt='TT-DMY-SUB01-001';
INSERT IGNORE INTO tt_outgoing_warehouse (tt_outgoing_id,status,is_complete,tgl_update,keterangan)
SELECT id,'IN_PROGRESS',0,NOW(),'Warehouse dummy SUB01 proses' FROM tt_outgoing WHERE no_tt='TT-DMY-SUB01-002';
INSERT IGNORE INTO tt_incoming (no_tt,port_id,company_id,tgl_incoming,konsumen_id,is_umum,penerima_nama,penerima_alamat,penerima_hp,penerima_email,jenis_cargo,jml_smu,total_koli,total_berat_kg,biaya_admin_qty_smu,biaya_admin_tarif,biaya_admin,biaya_qty_koli,biaya_qty_kg,biaya_tarif_per_kg,biaya_dikenakan,handling_charge,ppn_persen,ppn,grand_total,pokok_warehouse,catatan,sts_pembayaran)
SELECT 'TTI-DMY-SUB01-001',p.id,c.id,CURDATE(),k.id,0,k.nama,'Alamat penerima [DUMMY]','0813-8888-0003','penerima.sub01@dummy.test','GENERAL',1,2,20,1,30000,30000,2,20,3000,60000,15000,11,11550,116550,45000,'TT incoming dummy SUB01','DITAGIH'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-SUB01-001'
WHERE p.inisial='SUB01';
INSERT INTO tt_incoming_smu (tt_incoming_id,no_smu,maskapai_id,flight,pengirim_nama,konsumen_id,jenis_cargo,jumlah_koli,jumlah_kg,print_smu,biaya_print_smu,jasa_door_qty,jasa_door_tarif)
SELECT tt.id,'DMY-INC-SUB01-001',m.id,'JT-DMY1','Pengirim [DUMMY]',tt.konsumen_id,'GENERAL',2,20,1,15000,1,90000
FROM tt_incoming tt JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE tt.no_tt='TTI-DMY-SUB01-001'
AND NOT EXISTS (SELECT 1 FROM tt_incoming_smu x WHERE x.no_smu='DMY-INC-SUB01-001');
INSERT INTO checklist_incoming (port_id,tanggal,no_smu,maskapai_id,flight,konsumen_id,kota_asal_id,penerima_nama,jenis_cargo,jml_koli_manifest,jml_koli_fisik,jml_kg_manifest,jml_kg_fisik,tt_incoming_id)
SELECT p.id,CURDATE(),'DMY-INC-SUB01-001',m.id,'JT-DMY1',tt.konsumen_id,ka.id,'Penerima Surabaya 1 [DUMMY]','GENERAL',2,2,20,20,tt.id
FROM port p JOIN maskapai m ON m.kode='MP-DMY-SUB01' JOIN kota ka ON ka.kode='CGK'
JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-SUB01-001' WHERE p.inisial='SUB01'
AND NOT EXISTS (SELECT 1 FROM checklist_incoming x WHERE x.no_smu='DMY-INC-SUB01-001' AND x.port_id=p.id);
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,week,konsumen_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-SUB01-001',p.id,c.id,'PIUTANG_OUTGOING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),WEEK(CURDATE(),1),k.id,'INV-DMY-SUB01-001',750000,82500,0,832500,300000
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' WHERE p.inisial='SUB01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,konsumen_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-SUB01-002',p.id,c.id,'PIUTANG_WH_INCOMING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),k.id,'INV-DMY-SUB01-002',105000,11550,0,116550,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' WHERE p.inisial='SUB01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,maskapai_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-SUB01-003',p.id,c.id,'HUTANG_MASKAPAI',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),m.id,'INV-MP-DMY-SUB01',480000,0,0,480000,480000
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,vendor_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-SUB01-004',p.id,c.id,'HUTANG_VENDOR',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),v.id,'INV-VD-DMY-SUB01',300000,0,0,300000,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN vendor v ON v.kode='VD-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,maskapai_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-SUB01-005',p.id,c.id,'HUTANG_LOADING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),m.id,'INV-LD-DMY-SUB01',180000,0,0,180000,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN maskapai m ON m.kode='MP-DMY-SUB01' WHERE p.inisial='SUB01';
INSERT INTO penagihan_detail (penagihan_id,tt_outgoing_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih,checklist_ra)
SELECT h.id,tt.id,tt.no_smu,CURDATE(),tt.maskapai_id,tt.kota_asal_id,tt.kota_tujuan_id,2,20,30000,750000,0,750000,82500,832500,1,'SUDAH'
FROM penagihan h JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-SUB01-001' WHERE h.no_penagihan='TG-DMY-SUB01-001'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu=tt.no_smu);
INSERT INTO penagihan_detail (penagihan_id,tt_incoming_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,tt.id,'DMY-INC-SUB01-001',CURDATE(),m.id,ka.id,kt.id,2,20,3000,105000,0,105000,11550,116550,1
FROM penagihan h JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-SUB01-001'
JOIN maskapai m ON m.kode='MP-DMY-SUB01' JOIN kota ka ON ka.kode='CGK' JOIN kota kt ON kt.kode='SUB'
WHERE h.no_penagihan='TG-DMY-SUB01-002'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-INC-SUB01-001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-SUB01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,24000,480000,0,480000,0,480000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-SUB01'
JOIN kota ka ON ka.kode='SUB' JOIN kota kt ON kt.kode='CGK'
WHERE h.no_penagihan='TG-DMY-SUB01-003'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-SUB01-0001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-SUB01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,15000,300000,0,300000,0,300000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-SUB01'
JOIN kota ka ON ka.kode='SUB' JOIN kota kt ON kt.kode='CGK'
WHERE h.no_penagihan='TG-DMY-SUB01-004'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-SUB01-0001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-SUB01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,9000,180000,0,180000,0,180000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-SUB01'
JOIN kota ka ON ka.kode='SUB' JOIN kota kt ON kt.kode='CGK'
WHERE h.no_penagihan='TG-DMY-SUB01-005'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-SUB01-0001');
INSERT IGNORE INTO penagihan_detail_biaya (penagihan_detail_id,komponen,qty,tarif,persen,nilai)
SELECT d.id,x.komponen,x.qty,x.tarif,0,x.nilai FROM penagihan_detail d
JOIN penagihan h ON h.id=d.penagihan_id
JOIN (SELECT 'SMU' komponen,20 qty,30000 tarif,600000 nilai
      UNION ALL SELECT 'JASA',20,7500,150000) x
WHERE h.no_penagihan='TG-DMY-SUB01-001';
INSERT IGNORE INTO penagihan_koreksi (no_koreksi,penagihan_id,port_id,tgl_koreksi,nilai_semula,nilai_koreksi,selisih,alasan)
SELECT 'KR-DMY-SUB01-001',h.id,h.port_id,CURDATE(),832500,802500,-30000,'Koreksi dummy SUB01: potongan biaya'
FROM penagihan h WHERE h.no_penagihan='TG-DMY-SUB01-001';
INSERT INTO penagihan_koreksi_detail (koreksi_id,penagihan_detail_id,no_smu,nilai_semula,nilai_koreksi,keterangan)
SELECT kr.id,d.id,d.no_smu,832500,802500,'Detail koreksi dummy SUB01'
FROM penagihan_koreksi kr JOIN penagihan_detail d ON d.penagihan_id=kr.penagihan_id
WHERE kr.no_koreksi='KR-DMY-SUB01-001'
AND NOT EXISTS (SELECT 1 FROM penagihan_koreksi_detail x WHERE x.koreksi_id=kr.id);
INSERT IGNORE INTO pembayaran (no_pembayaran,port_id,jenis,tgl_pembayaran,konsumen_id,cara_pembayaran,akun_id,total,total_penyesuaian,diskon,grand_total,total_sisa)
SELECT 'BY-DMY-SUB01-001',p.id,'PIUTANG',CURDATE(),k.id,'TRANSFER',a.id,300000,0,0,300000,532500
FROM port p JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO pembayaran (no_pembayaran,port_id,jenis,tgl_pembayaran,maskapai_id,cara_pembayaran,akun_id,total,total_penyesuaian,diskon,grand_total,total_sisa)
SELECT 'BY-DMY-SUB01-002',p.id,'HUTANG',CURDATE(),m.id,'TRANSFER',a.id,480000,0,0,480000,0
FROM port p JOIN maskapai m ON m.kode='MP-DMY-SUB01' JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT INTO pembayaran_detail (pembayaran_id,penagihan_id,penagihan_detail_id,nilai_penagihan,nilai_pembayaran,penyesuaian,terbayar,sisa)
SELECT b.id,h.id,d.id,h.total,b.total,0,b.total,h.total-b.total
FROM pembayaran b JOIN penagihan h ON h.no_penagihan='TG-DMY-SUB01-001'
LEFT JOIN penagihan_detail d ON d.penagihan_id=h.id
WHERE b.no_pembayaran='BY-DMY-SUB01-001'
AND NOT EXISTS (SELECT 1 FROM pembayaran_detail x WHERE x.pembayaran_id=b.id);
INSERT INTO pembayaran_detail (pembayaran_id,penagihan_id,penagihan_detail_id,nilai_penagihan,nilai_pembayaran,penyesuaian,terbayar,sisa)
SELECT b.id,h.id,d.id,h.total,b.total,0,b.total,0
FROM pembayaran b JOIN penagihan h ON h.no_penagihan='TG-DMY-SUB01-003'
LEFT JOIN penagihan_detail d ON d.penagihan_id=h.id
WHERE b.no_pembayaran='BY-DMY-SUB01-002'
AND NOT EXISTS (SELECT 1 FROM pembayaran_detail x WHERE x.pembayaran_id=b.id);
INSERT INTO pembayaran_rincian (pembayaran_id,cara_pembayaran,akun_id,no_cek_giro,tgl_jatuh_tempo,nilai,keterangan)
SELECT id,'TRANSFER',akun_id,NULL,NULL,grand_total,'Transfer dummy SUB01' FROM pembayaran
WHERE no_pembayaran IN ('BY-DMY-SUB01-001','BY-DMY-SUB01-002')
AND NOT EXISTS (SELECT 1 FROM pembayaran_rincian x WHERE x.pembayaran_id=pembayaran.id);
INSERT IGNORE INTO pembayaran_tunai (no_nota,port_id,tgl_nota,konsumen_id,cara_pembayaran,penerima_pengirim,akun_id,total)
SELECT 'NT-DMY-SUB01-001',p.id,CURDATE(),k.id,'TUNAI','Kasir Surabaya 1 [DUMMY]',a.id,150000
FROM port p JOIN konsumen k ON k.kode='KS-DMY-SUB01-002' JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='SUB01';
INSERT INTO pembayaran_tunai_detail (pembayaran_tunai_id,arah,tt_outgoing_id,jml_koli,jml_kg,jml_biaya)
SELECT t.id,'OUT',tt.id,1,10,150000 FROM pembayaran_tunai t
JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-SUB01-002' WHERE t.no_nota='NT-DMY-SUB01-001'
AND NOT EXISTS (SELECT 1 FROM pembayaran_tunai_detail x WHERE x.pembayaran_tunai_id=t.id);
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,konsumen_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-SUB01-001',p.id,'KONSUMEN','DEPOSIT',CURDATE(),k.id,6000000,a.id,0,'Setor deposit konsumen dummy SUB01; sisa sesudah pemakaian 4500000'
FROM port p JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,konsumen_id,jumlah,akun_id,ref_no_smu,tt_outgoing_id,is_pending,keterangan)
SELECT 'DP-DMY-SUB01-002',p.id,'KONSUMEN','PEMAKAIAN_OUTGOING',CURDATE(),k.id,1500000,a.id,tt.no_smu,tt.id,0,'Pemakaian deposit konsumen dummy SUB01'
FROM port p JOIN konsumen k ON k.kode='KS-DMY-SUB01-001' JOIN akun a ON a.no_akun='1.1.02.01'
JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-SUB01-001' WHERE p.inisial='SUB01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,maskapai_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-SUB01-003',p.id,'MASKAPAI','DEPOSIT',CURDATE(),m.id,9000000,a.id,0,'Setor deposit maskapai dummy SUB01'
FROM port p JOIN maskapai m ON m.kode='MP-DMY-SUB01' JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-SUB01-004',p.id,'WAREHOUSE','DEPOSIT',CURDATE(),3000000,a.id,0,'Setor deposit warehouse dummy SUB01 (tanpa pihak)'
FROM port p JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,vendor_ra_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-SUB01-005',p.id,'RA','DEPOSIT',CURDATE(),v.id,2250000,a.id,0,'Setor deposit RA dummy SUB01'
FROM port p JOIN vendor_ra v ON v.kode='VR-DMY-SUB01' JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT INTO checklist_maskapai (port_id,tgl_checklist,no_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,kota_tujuan_id,penerima_nama,jml_koli,jml_kg,harga_per_kg,biaya_kg,biaya_dok_smu,surcharge,ins_premi,ohc,thc,ppn,komisi,ppn_komisi,pph_komisi,nta,total,status,tgl_proses)
SELECT p.id,CURDATE(),tt.no_smu,tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,tt.kota_tujuan_id,'Penerima Surabaya 1 [DUMMY]',2,20,24000,480000,25000,0,15000,3600,2000,0,14400,1584,288,505000,505000,'SUDAH_PROSES',CURDATE()
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-SUB01-001' WHERE p.inisial='SUB01'
AND NOT EXISTS (SELECT 1 FROM checklist_maskapai x WHERE x.port_id=p.id AND x.no_smu=tt.no_smu);
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,vendor_ra_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'OUTGOING',CURDATE(),tt.no_smu,CURDATE(),tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,v.id,tt.kota_asal_id,tt.kota_tujuan_id,'Penerima Surabaya 1 [DUMMY]',20,20,3000,60000,2,20,340,6800,15,541,8115,74915,0
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-SUB01-001' JOIN vendor_ra v ON v.kode='VR-DMY-SUB01'
WHERE p.inisial='SUB01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='OUTGOING' AND x.no_smu=tt.no_smu);
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_incoming_id,tgl_tt,maskapai_id,flight,konsumen_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'INCOMING',CURDATE(),'DMY-INC-SUB01-001',CURDATE(),tt.id,CURDATE(),m.id,'JT-DMY1',tt.konsumen_id,ka.id,kt.id,'Penerima Surabaya 1 [DUMMY]',20,20,3000,60000,2,20,340,6800,20,576,11520,78320,0
FROM port p JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-SUB01-001' JOIN maskapai m ON m.kode='MP-DMY-SUB01'
JOIN kota ka ON ka.kode='CGK' JOIN kota kt ON kt.kode='SUB'
WHERE p.inisial='SUB01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='INCOMING' AND x.no_smu='DMY-INC-SUB01-001');
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,vendor_ra_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'RA',CURDATE(),tt.no_smu,CURDATE(),tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,v.id,tt.kota_asal_id,tt.kota_tujuan_id,'Penerima Surabaya 1 [DUMMY]',20,20,3000,60000,2,20,340,6800,15,541,8115,74915,0
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-SUB01-001' JOIN vendor_ra v ON v.kode='VR-DMY-SUB01'
WHERE p.inisial='SUB01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='RA' AND x.no_smu=tt.no_smu);
INSERT IGNORE INTO periode_akuntansi (port_id,tahun,bulan,status)
SELECT id,YEAR(CURDATE()),MONTH(CURDATE()),'OPEN' FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO periode_akuntansi (port_id,tahun,bulan,status,closed_at)
SELECT id,YEAR(DATE_SUB(CURDATE(),INTERVAL 1 MONTH)),MONTH(DATE_SUB(CURDATE(),INTERVAL 1 MONTH)),'CLOSED',NOW()
FROM port WHERE inisial='SUB01';
INSERT IGNORE INTO akun_saldo_awal (akun_id,port_id,tahun,tanggal,debit,kredit)
SELECT a.id,p.id,YEAR(CURDATE()),DATE_FORMAT(CURDATE(),'%Y-01-01'),d.debit,d.kredit
FROM port p JOIN (SELECT '1.1.01.01' akun,15000000 debit,0 kredit
 UNION ALL SELECT '1.1.02.01',30000000,0
 UNION ALL SELECT '1.1.03.01',6000000,0
 UNION ALL SELECT '3.1.01.01',0,51000000) d
JOIN akun a ON a.no_akun=d.akun WHERE p.inisial='SUB01';
INSERT IGNORE INTO default_akun_kas_bank (port_id,jenis,akun_id,urutan)
SELECT p.id,'KAS',a.id,1 FROM port p JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO default_akun_kas_bank (port_id,jenis,akun_id,urutan)
SELECT p.id,'BANK',a.id,1 FROM port p JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO default_akun (port_id,kode_setting,akun_id)
SELECT p.id,d.kode_setting,a.id FROM port p
JOIN (SELECT 'PIUTANG_UMUM' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'PIUTANG_TITIPAN_SMU' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'PIUTANG_WH_OUTGOING' kode_setting,'1.1.03.05' akun UNION ALL SELECT 'PIUTANG_WH_INCOMING' kode_setting,'1.1.03.05' akun UNION ALL SELECT 'UM_WAREHOUSE' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_WH_INCOMING' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_WH_OUTGOING' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_MASKAPAI' kode_setting,'1.1.03.02' akun UNION ALL SELECT 'UM_RA_OUTGOING' kode_setting,'1.1.03.04' akun UNION ALL SELECT 'UM_PPH23_MASKAPAI' kode_setting,'1.1.03.02' akun UNION ALL SELECT 'UM_PPH23_KONSUMEN' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'HUTANG_VENDOR' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_SMU_DOKUMEN' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_WAREHOUSE' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_WH_DOKUMEN' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_RA' kode_setting,'2.1.01.03' akun UNION ALL SELECT 'HUTANG_VOID_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_LAIN' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_PPN_SMU' kode_setting,'2.1.01.04' akun UNION ALL SELECT 'HUTANG_KOREKSI_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_PPN_TT' kode_setting,'2.1.01.04' akun UNION ALL SELECT 'KOMISI_SMU' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_WH_OUTGOING' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_WH_INCOMING' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_VOID_SMU' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_VENDOR' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_LAIN' kode_setting,'4.1.01.04' akun UNION ALL SELECT 'PENDAPATAN_LAIN' kode_setting,'4.1.01.04' akun UNION ALL SELECT 'BEBAN_LAIN' kode_setting,'5.1.01.05' akun UNION ALL SELECT 'BEBAN_SMU' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'BEBAN_WAREHOUSE' kode_setting,'5.1.01.02' akun UNION ALL SELECT 'BEBAN_RA' kode_setting,'5.1.01.03' akun UNION ALL SELECT 'BEBAN_VENDOR' kode_setting,'5.1.01.04' akun UNION ALL SELECT 'BEBAN_PREMI_MASKAPAI' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'INSENTIF_MASKAPAI' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'BEBAN_OHC' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'BEBAN_IHC' kode_setting,'5.1.01.02' akun UNION ALL SELECT 'PENDAPATAN_OUTGOING' kode_setting,'4.1.01.01' akun UNION ALL SELECT 'PENDAPATAN_INCOMING' kode_setting,'4.1.01.02' akun) d JOIN akun a ON a.no_akun=d.akun WHERE p.inisial='SUB01';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,catatan,source_type)
SELECT 'JR-DMY-SUB01-UMUM',p.id,c.id,'UMUM',CURDATE(),'Piutang outgoing dummy SUB01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' WHERE p.inisial='SUB01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,750000,0,'Piutang outgoing dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.03.01' WHERE j.no_jurnal='JR-DMY-SUB01-UMUM';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,750000,'Piutang outgoing dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='4.1.01.01' WHERE j.no_jurnal='JR-DMY-SUB01-UMUM';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,akun_kas_bank_id,arah,catatan,source_type)
SELECT 'JR-DMY-SUB01-KAS',p.id,c.id,'KAS',CURDATE(),a.id,'D','Terima tunai dummy SUB01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,150000,0,'Terima tunai dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.01.01' WHERE j.no_jurnal='JR-DMY-SUB01-KAS';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,150000,'Terima tunai dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='4.1.01.01' WHERE j.no_jurnal='JR-DMY-SUB01-KAS';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,akun_kas_bank_id,arah,catatan,source_type)
SELECT 'JR-DMY-SUB01-BANK',p.id,c.id,'BANK',CURDATE(),a.id,'D','Terima transfer piutang dummy SUB01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,300000,0,'Terima transfer piutang dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.02.01' WHERE j.no_jurnal='JR-DMY-SUB01-BANK';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,300000,'Terima transfer piutang dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.03.01' WHERE j.no_jurnal='JR-DMY-SUB01-BANK';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,catatan,source_type)
SELECT 'JR-DMY-SUB01-OTO',p.id,c.id,'OTOMATIS',CURDATE(),'Beban SMU otomatis dummy SUB01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' WHERE p.inisial='SUB01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,480000,0,'Beban SMU otomatis dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='5.1.01.01' WHERE j.no_jurnal='JR-DMY-SUB01-OTO';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,480000,'Beban SMU otomatis dummy SUB01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='2.1.01.01' WHERE j.no_jurnal='JR-DMY-SUB01-OTO';
INSERT IGNORE INTO rekonsiliasi_bank (port_id,akun_bank_id,tgl_rekonsiliasi,saldo_awal,total_debit,total_kredit,saldo_akhir,total_outstanding,jumlah_transaksi)
SELECT p.id,a.id,CURDATE(),30000000,300000,480000,29820000,0,2
FROM port p JOIN akun a ON a.no_akun='1.1.02.01' WHERE p.inisial='SUB01';
INSERT IGNORE INTO rekonsiliasi_bank_detail (rekonsiliasi_id,jurnal_detail_id,no_cek_giro,keterangan)
SELECT r.id,jd.id,NULL,'Baris bank dummy SUB01' FROM rekonsiliasi_bank r
JOIN port p ON p.id=r.port_id JOIN jurnal j ON j.no_jurnal='JR-DMY-SUB01-BANK'
JOIN jurnal_detail jd ON jd.jurnal_id=j.id AND jd.line_no=1
WHERE p.inisial='SUB01' AND r.tgl_rekonsiliasi=CURDATE();
INSERT IGNORE INTO shift_roster (employee_id,work_date,shift_id,is_libur)
SELECT e.id,CURDATE(),s.id,0 FROM employee e JOIN shift s ON s.kode='DUMMY-PAGI' WHERE e.nik='DUMMY-SUB01-002';
INSERT IGNORE INTO shift_roster (employee_id,work_date,shift_id,is_libur)
SELECT e.id,DATE_ADD(CURDATE(),INTERVAL 1 DAY),NULL,1 FROM employee e WHERE e.nik='DUMMY-SUB01-002';
INSERT IGNORE INTO attendance (employee_id,work_date,roster_id,shift_id,port_id,check_in_at,check_in_lat,check_in_lng,check_in_jarak_m,check_in_dalam_radius,check_out_at,check_out_lat,check_out_lng,check_out_jarak_m,check_out_dalam_radius,menit_telat,status,is_mock_location,is_rooted,device_info)
SELECT e.id,CURDATE(),r.id,s.id,p.id,CONCAT(CURDATE(),' 07:55:00'),-7.3797000,112.7868000,25,1,CONCAT(CURDATE(),' 17:05:00'),-7.3797000,112.7868000,30,1,0,'HADIR',0,0,'Perangkat dummy SUB01'
FROM employee e JOIN shift_roster r ON r.employee_id=e.id AND r.work_date=CURDATE()
JOIN shift s ON s.kode='DUMMY-PAGI' JOIN port p ON p.inisial='SUB01' WHERE e.nik='DUMMY-SUB01-002';
INSERT INTO approval_request (employee_id,tipe,tgl_dari,tgl_sampai,alasan,status,approver_id,approved_at,catatan_approver)
SELECT e.id,'IZIN',DATE_ADD(CURDATE(),INTERVAL 7 DAY),DATE_ADD(CURDATE(),INTERVAL 7 DAY),'Izin keperluan keluarga [DUMMY]','APPROVED',spv.id,NOW(),'Disetujui [DUMMY]'
FROM employee e JOIN employee spv ON spv.nik='DUMMY-SUB01-001' WHERE e.nik='DUMMY-SUB01-002'
AND NOT EXISTS (SELECT 1 FROM approval_request x WHERE x.employee_id=e.id AND x.alasan LIKE '%[DUMMY]%');

-- =====================================================================
-- CABANG KLT01 (Klaten) faktor nominal x2
-- =====================================================================
UPDATE port p JOIN company c ON c.kode='DUMMY-DMK'
SET p.company_id=c.id, p.nama='Klaten [DUMMY]', p.kota='Klaten',
    p.alamat='Alamat cabang Klaten [DUMMY]', p.telp='0800-0000-2002',
    p.kontak_person='Kepala Cabang Klaten [DUMMY]', p.email='klt01@dummy.test',
    p.no_hp1='0813-0000-0002', p.lat=-7.7056000, p.lng=110.6067000, p.radius_m=200
WHERE p.inisial='KLT01' AND p.nama=p.inisial;
INSERT IGNORE INTO employee (nik,nama,port_id,jabatan,no_hp,email,tgl_masuk)
SELECT 'DUMMY-KLT01-001','Supervisor Klaten [DUMMY]',id,'Supervisor','0813-1111-0002','spv.klt01@dummy.test',DATE_SUB(CURDATE(),INTERVAL 2 YEAR) FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO employee (nik,nama,port_id,supervisor_id,jabatan,no_hp,email,tgl_masuk)
SELECT 'DUMMY-KLT01-002','Staf Cargo Klaten [DUMMY]',p.id,e.id,'Staf Cargo','0813-2222-0002','staf.klt01@dummy.test',DATE_SUB(CURDATE(),INTERVAL 1 YEAR)
FROM port p JOIN employee e ON e.nik='DUMMY-KLT01-001' WHERE p.inisial='KLT01';
INSERT IGNORE INTO document_counter (port_id,doc_type,periode_key,last_number)
SELECT id,d.doc_type,DATE_FORMAT(CURDATE(),'%Y%m'),2 FROM port
JOIN (SELECT 'TT_OUT' doc_type UNION ALL SELECT 'TT_IN' UNION ALL SELECT 'PENAGIHAN' UNION ALL SELECT 'PEMBAYARAN') d
WHERE inisial='KLT01';
INSERT INTO audit_log (kategori,aksi,username,port_id,tabel,record_id,sesudah,request_id)
SELECT 'DATA','SEED_DUMMY','dummy-seed',id,'port',inisial,JSON_OBJECT('dummy',TRUE,'cabang',inisial),'DUMMY-SEED-KLT01'
FROM port WHERE inisial='KLT01'
AND NOT EXISTS (SELECT 1 FROM audit_log WHERE request_id='DUMMY-SEED-KLT01');
INSERT IGNORE INTO maskapai (kode,port_id,group_maskapai_id,nama,tampilan_report,format_smu,pembulatan_berat_volume,penghitungan_surcharge,berat_minim_kg,tipe_hitung_smu_per_kg)
SELECT 'MP-DMY-KLT01',p.id,g.id,'CITILINK Klaten [DUMMY]','CITILINK','990-####-####','ROUND_UP','Berdasarkan Jml Kg Terbesar',10,2
FROM port p JOIN group_maskapai g ON g.kode='DUMMY-CITILINK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO maskapai_ketentuan (maskapai_id,jenis,max_koli_per_smu,berat_max_per_smu_kg,berat_max_per_koli_kg)
SELECT m.id,d.jenis,100,1000,100 FROM maskapai m
JOIN (SELECT 'DIRECT' jenis UNION ALL SELECT 'TRANSIT') d WHERE m.kode='MP-DMY-KLT01';
INSERT IGNORE INTO maskapai_berat_minim_khusus (maskapai_id,kota_id,berat_minim_kg)
SELECT m.id,k.id,10 FROM maskapai m JOIN kota k ON k.kode='SUB' WHERE m.kode='MP-DMY-KLT01';
INSERT IGNORE INTO maskapai_range_kg (maskapai_id,kode,range_awal_kg,range_akhir_kg)
SELECT id,'DUMMY-10-50',10,50 FROM maskapai WHERE kode='MP-DMY-KLT01';
INSERT IGNORE INTO maskapai_range_kg (maskapai_id,kode,range_awal_kg,range_akhir_kg)
SELECT id,'DUMMY-50-100',50,100 FROM maskapai WHERE kode='MP-DMY-KLT01';
INSERT IGNORE INTO maskapai_surcharge_specific (maskapai_id,jenis_specific_cargo_id,surcharge_persen)
SELECT m.id,j.id,10 FROM maskapai m JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE m.kode='MP-DMY-KLT01';
INSERT INTO maskapai_surcharge_heavy (maskapai_id,berat_min_kg,berat_max_kg,surcharge_persen)
SELECT id,50,100,15 FROM maskapai WHERE kode='MP-DMY-KLT01'
AND NOT EXISTS (SELECT 1 FROM maskapai_surcharge_heavy h WHERE h.maskapai_id=maskapai.id AND h.berat_min_kg=50);
INSERT IGNORE INTO konsumen (kode,port_id,nama,nama_tagihan,alamat,kota,telp,kontak_person,email,no_hp1,tipe_konsumen,tampilan_biaya_dok_wh,input_berat,batas_max_piutang,ppn_kategori,perhitungan_ppn_outgoing,pph_handling_mode,perhitungan_pph_outgoing,perhitungan_ppn_incoming,pakai_deposit,pajak_id_tipe,pajak_id_nomor,pajak_nama)
SELECT 'KS-DMY-KLT01-001',id,'PT Konsumen 001 Klaten [DUMMY]','PT Konsumen 001 Klaten [DUMMY]','Jl. Dummy No. 2','Klaten','0800-1111-0002','Kontak Dummy KLT01','konsumen001.klt01@dummy.test','0813-3333-0002','Umum (SMU Hrg Jual)','Tampilkan Sendiri','RINCI',20000000,'BESARAN_TERTENTU','Semua','TIDAK_ADA','Jasa Saja','Jasa + Dok. Jasa',1,'NPWP','00.000.000.0-000.002','PT Konsumen 001 Klaten [DUMMY]' FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO konsumen (kode,port_id,nama,nama_tagihan,alamat,kota,telp,kontak_person,email,no_hp1,tipe_konsumen,tampilan_biaya_dok_wh,input_berat,batas_max_piutang,ppn_kategori,perhitungan_ppn_outgoing,pph_handling_mode,perhitungan_pph_outgoing,perhitungan_ppn_incoming,pakai_deposit,pajak_id_tipe,pajak_id_nomor,pajak_nama)
SELECT 'KS-DMY-KLT01-002',id,'PT Konsumen 002 Klaten [DUMMY]','PT Konsumen 002 Klaten [DUMMY]','Jl. Dummy No. 2','Klaten','0800-1111-0002','Kontak Dummy KLT01','konsumen002.klt01@dummy.test','0813-3333-0002','Ekspedisi (SMU Hrg Jual)','Tampilkan Sendiri','RINCI',20000000,'BESARAN_TERTENTU','Semua','TIDAK_ADA','Jasa Saja','Jasa + Dok. Jasa',0,'NPWP','00.000.000.0-000.002','PT Konsumen 002 Klaten [DUMMY]' FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO vendor (kode,port_id,nama,alamat,kota,telp,kontak_person,email,no_hp1,ppn_kategori)
SELECT 'VD-DMY-KLT01',id,'PT Vendor Klaten [DUMMY]','Jl. Vendor Dummy No. 2','Klaten','0800-2222-0002','Kontak Vendor Dummy','vendor.klt01@dummy.test','0813-4444-0002','TIDAK_ADA' FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO vendor_ra (kode,port_id,nama,alamat,kota,telp,kontak_person,email,no_hp1)
SELECT 'VR-DMY-KLT01',id,'RA Klaten [DUMMY]','Jl. RA Dummy No. 2','Klaten','0800-3333-0002','Kontak RA Dummy','ra.klt01@dummy.test','0813-5555-0002' FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO konsumen_maskapai_diskon (konsumen_id,maskapai_id,diskon_persen)
SELECT k.id,m.id,5 FROM konsumen k JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE k.kode='KS-DMY-KLT01-001';
-- Rates KLT01: tarif bandara mengikuti dummy harga client
-- (PJKP2U outgoing 541, incoming 576, Jaster pokok 388,50 = 350 x 1,11).
INSERT IGNORE INTO rate_incoming_wh (port_id,pokok_biaya_admin,pokok_per_kg,pakai_deposit,pokok_biaya_print_smu,pokok_pjkp2u_per_kg,jual_biaya_admin,jual_per_kg,jual_tarif_berat_minim)
SELECT id,15000,388.50,1,10000,576,20000,2000,20000 FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO rate_incoming_wh_surcharge (port_id,jenis_specific_cargo_id,surcharge_persen)
SELECT p.id,j.id,10 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_incoming_wh_handling (port_id,group_maskapai_id,handling_per_kg)
SELECT p.id,g.id,340 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-CITILINK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_outgoing_wh (port_id,pokok_biaya_admin,pokok_per_kg,pokok_void_dokumen,pokok_void_per_kg,pokok_pjkp2u_per_kg,jual_umum_per_kg)
SELECT id,15000,388.50,50000,1000,541,2000 FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO rate_outgoing_wh_surcharge (port_id,jenis_specific_cargo_id,surcharge_persen)
SELECT p.id,j.id,10 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_outgoing_wh_handling_pokok (port_id,group_maskapai_id,handling_per_kg)
SELECT p.id,g.id,340 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-CITILINK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_outgoing_wh_handling_jual (port_id,maskapai_id,biaya_umum)
SELECT p.id,m.id,1000 FROM port p JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_outgoing_wh_handling_jual_kota (handling_jual_id,kota_id,handling_per_kg)
SELECT h.id,k.id,1000 FROM rate_outgoing_wh_handling_jual h
JOIN port p ON p.id=h.port_id JOIN kota k ON k.kode='SUB' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_outgoing_wh_jual_khusus (port_id,konsumen_id,biaya_wh_per_kg)
SELECT p.id,k.id,1800 FROM port p JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_outgoing_wh_jual_khusus_admin (jual_khusus_id,group_maskapai_id,biaya_admin)
SELECT j.id,g.id,15000 FROM rate_outgoing_wh_jual_khusus j
JOIN port p ON p.id=j.port_id JOIN group_maskapai g ON g.kode='DUMMY-CITILINK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_ra_pokok (port_id,vendor_ra_id,general_per_kg,heavy_per_kg)
SELECT p.id,v.id,700,900 FROM port p JOIN vendor_ra v ON v.kode='VR-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_ra_pokok_specific (rate_id,jenis_specific_cargo_id,harga_pokok_per_kg)
SELECT r.id,j.id,1000 FROM rate_ra_pokok r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_ra_jual (port_id,general_per_kg,heavy_batas_kg,heavy_per_kg)
SELECT id,2000,50,2600 FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO rate_ra_jual_specific (port_id,jenis_specific_cargo_id,harga_jual_per_kg)
SELECT p.id,j.id,3000 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_loading (port_id,group_maskapai_id,general_per_kg,general_per_koli,heavy_per_kg,heavy_per_koli)
SELECT p.id,g.id,600,10000,1000,16000 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-CITILINK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_loading_specific (rate_id,jenis_specific_cargo_id,harga_pokok_per_kg,harga_pokok_per_koli)
SELECT r.id,j.id,800,12000 FROM rate_loading r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_pokok (port_id,group_maskapai_id,harga_pokok_dok,potongan_persen,ppn_smu_persen,ppn_komisi_persen,pph_komisi_persen,harga_pokok_void,ppn_smu_mode,fs_berat_minim_kg,fs_tarif_berat_minim,fs_tarif_diatas_per_kg,dg_tarif_per_smu)
SELECT p.id,g.id,25000,3,11,11,2,50000,'TERMASUK_BIAYA_DOKUMEN',10,100000,10000,200000
FROM port p JOIN group_maskapai g ON g.kode='DUMMY-CITILINK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_pokok_kota (rate_id,kota_id,range_kg_id,kelas,harga_pokok)
SELECT r.id,k.id,rk.id,NULL,16000 FROM rate_maskapai_pokok r
JOIN port p ON p.id=r.port_id JOIN kota k ON k.kode='SUB'
JOIN maskapai m ON m.kode='MP-DMY-KLT01'
JOIN maskapai_range_kg rk ON rk.maskapai_id=m.id AND rk.kode='DUMMY-10-50'
WHERE p.inisial='KLT01';
INSERT INTO rate_maskapai_pokok_premi (rate_id,range_min,range_max,biaya)
SELECT r.id,0,1000000,10000 FROM rate_maskapai_pokok r JOIN port p ON p.id=r.port_id
WHERE p.inisial='KLT01' AND NOT EXISTS (SELECT 1 FROM rate_maskapai_pokok_premi x WHERE x.rate_id=r.id AND x.range_min=0);
INSERT IGNORE INTO rate_maskapai_pokok_charge (rate_id,jenis,perhitungan_berat,biaya_outgoing,biaya_incoming,ada_ppn_smu)
SELECT r.id,d.jenis,'BERAT_ACTUAL',d.outb,d.inb,1 FROM rate_maskapai_pokok r
JOIN port p ON p.id=r.port_id
JOIN (SELECT 'CHC' jenis,180 outb,0 inb UNION ALL SELECT 'THC',100,100 UNION ALL SELECT 'MY',50,50) d
WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_pokok_charge_kota (charge_id,kota_id)
SELECT c.id,k.id FROM rate_maskapai_pokok_charge c
JOIN rate_maskapai_pokok r ON r.id=c.rate_id JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='SUB' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_pokok_surcharge (rate_id,jenis_specific_cargo_id,surcharge_persen,harga_pokok_per_kg)
SELECT r.id,j.id,10,2000 FROM rate_maskapai_pokok r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_pokok_surcharge_kota (surcharge_id,kota_id,harga_minim,harga_normal)
SELECT s.id,k.id,20000,2000 FROM rate_maskapai_pokok_surcharge s
JOIN rate_maskapai_pokok r ON r.id=s.rate_id JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='SUB' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_jual (port_id,kota_asal_id,maskapai_id,harga_pokok_dok,harga_jual_dok,potongan_persen,ppn_smu_persen,ppn_komisi_persen,pph_komisi_persen,harga_pokok_void,harga_jual_void,ppn_smu_mode,fs_pokok_tarif_minim,fs_pokok_tarif_diatas,fs_jual_tarif_minim,fs_jual_tarif_diatas)
SELECT p.id,ka.id,m.id,25000,60000,3,11,11,2,50000,60000,'TERMASUK_BIAYA_DOKUMEN',100000,10000,120000,12000
FROM port p JOIN kota ka ON ka.kode='SOC' JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_jual_kota (rate_id,kota_id,range_kg_id,kelas,harga_pokok,harga_jual_allin,harga_minimum)
SELECT r.id,k.id,rk.id,NULL,16000,20000,200000 FROM rate_maskapai_jual r
JOIN port p ON p.id=r.port_id JOIN kota k ON k.kode='SUB'
JOIN maskapai m ON m.kode='MP-DMY-KLT01'
JOIN maskapai_range_kg rk ON rk.maskapai_id=m.id AND rk.kode='DUMMY-10-50'
WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_jual_surcharge (rate_id,jenis_specific_cargo_id,kota_id,harga_pokok_minim,harga_pokok_normal,harga_jual_minim,harga_jual_normal)
SELECT r.id,j.id,k.id,20000,2000,30000,3000 FROM rate_maskapai_jual r
JOIN port p ON p.id=r.port_id JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER'
JOIN kota k ON k.kode='SUB' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_vendor (port_id,kota_asal_id,vendor_id,maskapai_id,harga_pokok_dok,harga_pokok_void)
SELECT p.id,ka.id,v.id,m.id,25000,50000 FROM port p
JOIN kota ka ON ka.kode='SOC' JOIN vendor v ON v.kode='VD-DMY-KLT01'
JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_maskapai_vendor_kota (rate_id,kota_id,harga_pokok)
SELECT r.id,k.id,15000 FROM rate_maskapai_vendor r JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='SUB' WHERE p.inisial='KLT01';
INSERT IGNORE INTO promo_maskapai (no_promo,port_id,kota_asal_id,maskapai_id,tgl_pembuatan,periode_awal,periode_akhir,jenis_cargo,nama_promo,no_flight)
SELECT 'PROMO-DMY-KLT01',p.id,ka.id,m.id,CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),'GENERAL','Promo Klaten [DUMMY]','QG-DMY2'
FROM port p JOIN kota ka ON ka.kode='SOC' JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO promo_maskapai_kota (promo_id,kota_id,harga_pokok,harga_minimum)
SELECT pr.id,k.id,14000,140000 FROM promo_maskapai pr JOIN kota k ON k.kode='SUB'
WHERE pr.no_promo='PROMO-DMY-KLT01';
INSERT IGNORE INTO rate_door_ambil (port_id,area_id,harga_pokok,harga_jual)
SELECT p.id,a.id,40000,60000 FROM port p JOIN area a ON a.kode='DUMMY-SOC' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rate_door_kirim (port_id,kota_id,area_id,harga_pokok,harga_jual)
SELECT p.id,k.id,a.id,50000,70000 FROM port p JOIN kota k ON k.kode='SUB'
JOIN area a ON a.kode='DUMMY-SUB' WHERE p.inisial='KLT01';
INSERT INTO stok_smu_batch (port_id,tanggal,maskapai_id,format_database,format_input,maks_poin,nilai_awal,nilai_akhir,jumlah)
SELECT p.id,CURDATE(),m.id,'990-####-####','990-####-####',4,'DMY-KLT01-0001','DMY-KLT01-0003',3
FROM port p JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE p.inisial='KLT01'
AND NOT EXISTS (SELECT 1 FROM stok_smu_batch x WHERE x.nilai_awal='DMY-KLT01-0001');
INSERT IGNORE INTO stok_smu (batch_id,port_id,maskapai_id,no_smu,status)
SELECT bt.id,p.id,m.id,d.no_smu,d.status FROM stok_smu_batch bt
JOIN port p ON p.id=bt.port_id JOIN maskapai m ON m.kode='MP-DMY-KLT01'
JOIN (SELECT 'DMY-KLT01-0001' no_smu,'TERPAKAI' status UNION ALL SELECT 'DMY-KLT01-0002','TERSEDIA' UNION ALL SELECT 'DMY-KLT01-0003','VOID') d
WHERE bt.nilai_awal='DMY-KLT01-0001' AND p.inisial='KLT01';
INSERT IGNORE INTO tt_outgoing (no_tt,port_id,company_id,tgl_outgoing,konsumen_id,is_umum,maskapai_id,no_smu,stok_smu_id,flight,jenis_cargo,jenis_specific_cargo_id,kota_asal_id,area_asal_id,pengirim_nama,pengirim_alamat,pengirim_hp,pengirim_email,kota_tujuan_id,area_tujuan_id,penerima_nama,penerima_alamat,penerima_hp,penerima_email,total_koli,total_berat_kg,berat_dikenakan_kg,tarif_per_kg,sub_total,diskon,ppn_persen,ppn,grand_total,catatan,sts_pembayaran)
SELECT 'TT-DMY-KLT01-001',p.id,c.id,CURDATE(),k.id,0,m.id,'DMY-KLT01-001',s.id,'QG-DMY2','GENERAL',NULL,ka.id,aa.id,k.nama,'Alamat pengirim [DUMMY]','0813-6666-0002','pengirim.klt01@dummy.test',kt.id,at.id,'Penerima Klaten [DUMMY]','Alamat penerima [DUMMY]','0813-7777-0002','penerima.klt01@dummy.test',2,20,20,20000,500000,0,11,55000,555000,'TT outgoing dummy KLT01','DITAGIH'
FROM port p JOIN company c ON c.kode='DUMMY-DMK'
JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' JOIN maskapai m ON m.kode='MP-DMY-KLT01'
LEFT JOIN stok_smu s ON s.no_smu='DMY-KLT01-001'
JOIN kota ka ON ka.kode='SOC' JOIN area aa ON aa.kode='DUMMY-SOC'
JOIN kota kt ON kt.kode='SUB' JOIN area at ON at.kode='DUMMY-SUB'

WHERE p.inisial='KLT01';
INSERT IGNORE INTO tt_outgoing (no_tt,port_id,company_id,tgl_outgoing,konsumen_id,is_umum,maskapai_id,no_smu,stok_smu_id,flight,jenis_cargo,jenis_specific_cargo_id,kota_asal_id,area_asal_id,pengirim_nama,pengirim_alamat,pengirim_hp,pengirim_email,kota_tujuan_id,area_tujuan_id,penerima_nama,penerima_alamat,penerima_hp,penerima_email,total_koli,total_berat_kg,berat_dikenakan_kg,tarif_per_kg,sub_total,diskon,ppn_persen,ppn,grand_total,catatan,sts_pembayaran)
SELECT 'TT-DMY-KLT01-002',p.id,c.id,CURDATE(),k.id,0,m.id,'DMY-KLT01-002',s.id,'QG-DMY2','SPECIFIC',j.id,ka.id,aa.id,k.nama,'Alamat pengirim [DUMMY]','0813-6666-0002','pengirim.klt01@dummy.test',kt.id,at.id,'Penerima Klaten [DUMMY]','Alamat penerima [DUMMY]','0813-7777-0002','penerima.klt01@dummy.test',1,5,10,24000,300000,0,11,33000,333000,'TT outgoing dummy KLT01','BELUM'
FROM port p JOIN company c ON c.kode='DUMMY-DMK'
JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' JOIN maskapai m ON m.kode='MP-DMY-KLT01'
LEFT JOIN stok_smu s ON s.no_smu='DMY-KLT01-002'
JOIN kota ka ON ka.kode='SOC' JOIN area aa ON aa.kode='DUMMY-SOC'
JOIN kota kt ON kt.kode='SUB' JOIN area at ON at.kode='DUMMY-SUB'
LEFT JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER'
WHERE p.inisial='KLT01';
UPDATE stok_smu s JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-KLT01-001'
SET s.tt_outgoing_id=tt.id WHERE s.no_smu='DMY-KLT01-0001' AND s.tt_outgoing_id IS NULL;
INSERT IGNORE INTO tt_outgoing_barang (tt_outgoing_id,line_no,jumlah_koli,jenis_barang,panjang_cm,lebar_cm,tinggi_cm,berat_kg,jumlah_kg,keterangan)
SELECT id,1,2,'Barang general [DUMMY]',50,40,30,10,20,'Baris barang dummy KLT01' FROM tt_outgoing WHERE no_tt='TT-DMY-KLT01-001';
INSERT IGNORE INTO tt_outgoing_barang (tt_outgoing_id,line_no,jumlah_koli,jenis_barang,panjang_cm,lebar_cm,tinggi_cm,berat_kg,jumlah_kg,keterangan)
SELECT id,1,1,'Perishable [DUMMY]',40,30,20,5,5,'Kena minimum maskapai 10 kg [DUMMY]' FROM tt_outgoing WHERE no_tt='TT-DMY-KLT01-002';
-- Biaya TT: nilai_jual komponen = sub_total header.
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,d.komponen,d.qty,d.tarif,d.pokok,d.jual FROM tt_outgoing tt
JOIN (SELECT 'SMU' komponen,20 qty,20000 tarif,320000 pokok,400000 jual
      UNION ALL SELECT 'JASA',20,5000,7770,100000) d
WHERE tt.no_tt='TT-DMY-KLT01-001';
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,d.komponen,d.qty,d.tarif,d.pokok,d.jual FROM tt_outgoing tt
JOIN (SELECT 'SMU' komponen,10 qty,24000 tarif,160000 pokok,240000 jual
      UNION ALL SELECT 'JASA',10,4000,3885,40000
      UNION ALL SELECT 'RA',10,2000,7000,20000) d
WHERE tt.no_tt='TT-DMY-KLT01-002';
-- Komponen PJKP2U hanya bila migrasi sudah jalan (baris komponen ada).
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,'PJKP2U',15,541,8115,0 FROM tt_outgoing tt
JOIN biaya_komponen bc ON bc.kode='PJKP2U' WHERE tt.no_tt='TT-DMY-KLT01-001';
INSERT IGNORE INTO tt_outgoing_checklist (tt_outgoing_id,is_complete,tgl_checklist,tgl_update,keterangan)
SELECT id,1,CURDATE(),NOW(),'Checklist outgoing dummy KLT01' FROM tt_outgoing WHERE no_tt='TT-DMY-KLT01-001';
INSERT IGNORE INTO tt_outgoing_checklist (tt_outgoing_id,is_complete,tgl_checklist,tgl_update,keterangan)
SELECT id,0,CURDATE(),NOW(),'Checklist outgoing dummy KLT01 belum lengkap' FROM tt_outgoing WHERE no_tt='TT-DMY-KLT01-002';
INSERT IGNORE INTO tt_outgoing_warehouse (tt_outgoing_id,status,is_complete,tgl_update,keterangan)
SELECT id,'BERANGKAT',1,NOW(),'Warehouse dummy KLT01 berangkat' FROM tt_outgoing WHERE no_tt='TT-DMY-KLT01-001';
INSERT IGNORE INTO tt_outgoing_warehouse (tt_outgoing_id,status,is_complete,tgl_update,keterangan)
SELECT id,'IN_PROGRESS',0,NOW(),'Warehouse dummy KLT01 proses' FROM tt_outgoing WHERE no_tt='TT-DMY-KLT01-002';
INSERT IGNORE INTO tt_incoming (no_tt,port_id,company_id,tgl_incoming,konsumen_id,is_umum,penerima_nama,penerima_alamat,penerima_hp,penerima_email,jenis_cargo,jml_smu,total_koli,total_berat_kg,biaya_admin_qty_smu,biaya_admin_tarif,biaya_admin,biaya_qty_koli,biaya_qty_kg,biaya_tarif_per_kg,biaya_dikenakan,handling_charge,ppn_persen,ppn,grand_total,pokok_warehouse,catatan,sts_pembayaran)
SELECT 'TTI-DMY-KLT01-001',p.id,c.id,CURDATE(),k.id,0,k.nama,'Alamat penerima [DUMMY]','0813-8888-0002','penerima.klt01@dummy.test','GENERAL',1,2,20,1,20000,20000,2,20,2000,40000,10000,11,7700,77700,30000,'TT incoming dummy KLT01','DITAGIH'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-KLT01-001'
WHERE p.inisial='KLT01';
INSERT INTO tt_incoming_smu (tt_incoming_id,no_smu,maskapai_id,flight,pengirim_nama,konsumen_id,jenis_cargo,jumlah_koli,jumlah_kg,print_smu,biaya_print_smu,jasa_door_qty,jasa_door_tarif)
SELECT tt.id,'DMY-INC-KLT01-001',m.id,'QG-DMY2','Pengirim [DUMMY]',tt.konsumen_id,'GENERAL',2,20,1,10000,1,60000
FROM tt_incoming tt JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE tt.no_tt='TTI-DMY-KLT01-001'
AND NOT EXISTS (SELECT 1 FROM tt_incoming_smu x WHERE x.no_smu='DMY-INC-KLT01-001');
INSERT INTO checklist_incoming (port_id,tanggal,no_smu,maskapai_id,flight,konsumen_id,kota_asal_id,penerima_nama,jenis_cargo,jml_koli_manifest,jml_koli_fisik,jml_kg_manifest,jml_kg_fisik,tt_incoming_id)
SELECT p.id,CURDATE(),'DMY-INC-KLT01-001',m.id,'QG-DMY2',tt.konsumen_id,ka.id,'Penerima Klaten [DUMMY]','GENERAL',2,2,20,20,tt.id
FROM port p JOIN maskapai m ON m.kode='MP-DMY-KLT01' JOIN kota ka ON ka.kode='SUB'
JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-KLT01-001' WHERE p.inisial='KLT01'
AND NOT EXISTS (SELECT 1 FROM checklist_incoming x WHERE x.no_smu='DMY-INC-KLT01-001' AND x.port_id=p.id);
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,week,konsumen_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-KLT01-001',p.id,c.id,'PIUTANG_OUTGOING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),WEEK(CURDATE(),1),k.id,'INV-DMY-KLT01-001',500000,55000,0,555000,200000
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' WHERE p.inisial='KLT01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,konsumen_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-KLT01-002',p.id,c.id,'PIUTANG_WH_INCOMING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),k.id,'INV-DMY-KLT01-002',70000,7700,0,77700,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' WHERE p.inisial='KLT01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,maskapai_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-KLT01-003',p.id,c.id,'HUTANG_MASKAPAI',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),m.id,'INV-MP-DMY-KLT01',320000,0,0,320000,320000
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,vendor_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-KLT01-004',p.id,c.id,'HUTANG_VENDOR',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),v.id,'INV-VD-DMY-KLT01',200000,0,0,200000,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN vendor v ON v.kode='VD-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,maskapai_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-KLT01-005',p.id,c.id,'HUTANG_LOADING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),m.id,'INV-LD-DMY-KLT01',120000,0,0,120000,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN maskapai m ON m.kode='MP-DMY-KLT01' WHERE p.inisial='KLT01';
INSERT INTO penagihan_detail (penagihan_id,tt_outgoing_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih,checklist_ra)
SELECT h.id,tt.id,tt.no_smu,CURDATE(),tt.maskapai_id,tt.kota_asal_id,tt.kota_tujuan_id,2,20,20000,500000,0,500000,55000,555000,1,'SUDAH'
FROM penagihan h JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-KLT01-001' WHERE h.no_penagihan='TG-DMY-KLT01-001'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu=tt.no_smu);
INSERT INTO penagihan_detail (penagihan_id,tt_incoming_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,tt.id,'DMY-INC-KLT01-001',CURDATE(),m.id,ka.id,kt.id,2,20,2000,70000,0,70000,7700,77700,1
FROM penagihan h JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-KLT01-001'
JOIN maskapai m ON m.kode='MP-DMY-KLT01' JOIN kota ka ON ka.kode='SUB' JOIN kota kt ON kt.kode='SOC'
WHERE h.no_penagihan='TG-DMY-KLT01-002'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-INC-KLT01-001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-KLT01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,16000,320000,0,320000,0,320000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-KLT01'
JOIN kota ka ON ka.kode='SOC' JOIN kota kt ON kt.kode='SUB'
WHERE h.no_penagihan='TG-DMY-KLT01-003'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-KLT01-0001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-KLT01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,10000,200000,0,200000,0,200000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-KLT01'
JOIN kota ka ON ka.kode='SOC' JOIN kota kt ON kt.kode='SUB'
WHERE h.no_penagihan='TG-DMY-KLT01-004'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-KLT01-0001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-KLT01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,6000,120000,0,120000,0,120000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-KLT01'
JOIN kota ka ON ka.kode='SOC' JOIN kota kt ON kt.kode='SUB'
WHERE h.no_penagihan='TG-DMY-KLT01-005'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-KLT01-0001');
INSERT IGNORE INTO penagihan_detail_biaya (penagihan_detail_id,komponen,qty,tarif,persen,nilai)
SELECT d.id,x.komponen,x.qty,x.tarif,0,x.nilai FROM penagihan_detail d
JOIN penagihan h ON h.id=d.penagihan_id
JOIN (SELECT 'SMU' komponen,20 qty,20000 tarif,400000 nilai
      UNION ALL SELECT 'JASA',20,5000,100000) x
WHERE h.no_penagihan='TG-DMY-KLT01-001';
INSERT IGNORE INTO penagihan_koreksi (no_koreksi,penagihan_id,port_id,tgl_koreksi,nilai_semula,nilai_koreksi,selisih,alasan)
SELECT 'KR-DMY-KLT01-001',h.id,h.port_id,CURDATE(),555000,535000,-20000,'Koreksi dummy KLT01: potongan biaya'
FROM penagihan h WHERE h.no_penagihan='TG-DMY-KLT01-001';
INSERT INTO penagihan_koreksi_detail (koreksi_id,penagihan_detail_id,no_smu,nilai_semula,nilai_koreksi,keterangan)
SELECT kr.id,d.id,d.no_smu,555000,535000,'Detail koreksi dummy KLT01'
FROM penagihan_koreksi kr JOIN penagihan_detail d ON d.penagihan_id=kr.penagihan_id
WHERE kr.no_koreksi='KR-DMY-KLT01-001'
AND NOT EXISTS (SELECT 1 FROM penagihan_koreksi_detail x WHERE x.koreksi_id=kr.id);
INSERT IGNORE INTO pembayaran (no_pembayaran,port_id,jenis,tgl_pembayaran,konsumen_id,cara_pembayaran,akun_id,total,total_penyesuaian,diskon,grand_total,total_sisa)
SELECT 'BY-DMY-KLT01-001',p.id,'PIUTANG',CURDATE(),k.id,'TRANSFER',a.id,200000,0,0,200000,355000
FROM port p JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT IGNORE INTO pembayaran (no_pembayaran,port_id,jenis,tgl_pembayaran,maskapai_id,cara_pembayaran,akun_id,total,total_penyesuaian,diskon,grand_total,total_sisa)
SELECT 'BY-DMY-KLT01-002',p.id,'HUTANG',CURDATE(),m.id,'TRANSFER',a.id,320000,0,0,320000,0
FROM port p JOIN maskapai m ON m.kode='MP-DMY-KLT01' JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT INTO pembayaran_detail (pembayaran_id,penagihan_id,penagihan_detail_id,nilai_penagihan,nilai_pembayaran,penyesuaian,terbayar,sisa)
SELECT b.id,h.id,d.id,h.total,b.total,0,b.total,h.total-b.total
FROM pembayaran b JOIN penagihan h ON h.no_penagihan='TG-DMY-KLT01-001'
LEFT JOIN penagihan_detail d ON d.penagihan_id=h.id
WHERE b.no_pembayaran='BY-DMY-KLT01-001'
AND NOT EXISTS (SELECT 1 FROM pembayaran_detail x WHERE x.pembayaran_id=b.id);
INSERT INTO pembayaran_detail (pembayaran_id,penagihan_id,penagihan_detail_id,nilai_penagihan,nilai_pembayaran,penyesuaian,terbayar,sisa)
SELECT b.id,h.id,d.id,h.total,b.total,0,b.total,0
FROM pembayaran b JOIN penagihan h ON h.no_penagihan='TG-DMY-KLT01-003'
LEFT JOIN penagihan_detail d ON d.penagihan_id=h.id
WHERE b.no_pembayaran='BY-DMY-KLT01-002'
AND NOT EXISTS (SELECT 1 FROM pembayaran_detail x WHERE x.pembayaran_id=b.id);
INSERT INTO pembayaran_rincian (pembayaran_id,cara_pembayaran,akun_id,no_cek_giro,tgl_jatuh_tempo,nilai,keterangan)
SELECT id,'TRANSFER',akun_id,NULL,NULL,grand_total,'Transfer dummy KLT01' FROM pembayaran
WHERE no_pembayaran IN ('BY-DMY-KLT01-001','BY-DMY-KLT01-002')
AND NOT EXISTS (SELECT 1 FROM pembayaran_rincian x WHERE x.pembayaran_id=pembayaran.id);
INSERT IGNORE INTO pembayaran_tunai (no_nota,port_id,tgl_nota,konsumen_id,cara_pembayaran,penerima_pengirim,akun_id,total)
SELECT 'NT-DMY-KLT01-001',p.id,CURDATE(),k.id,'TUNAI','Kasir Klaten [DUMMY]',a.id,100000
FROM port p JOIN konsumen k ON k.kode='KS-DMY-KLT01-002' JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='KLT01';
INSERT INTO pembayaran_tunai_detail (pembayaran_tunai_id,arah,tt_outgoing_id,jml_koli,jml_kg,jml_biaya)
SELECT t.id,'OUT',tt.id,1,10,100000 FROM pembayaran_tunai t
JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-KLT01-002' WHERE t.no_nota='NT-DMY-KLT01-001'
AND NOT EXISTS (SELECT 1 FROM pembayaran_tunai_detail x WHERE x.pembayaran_tunai_id=t.id);
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,konsumen_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-KLT01-001',p.id,'KONSUMEN','DEPOSIT',CURDATE(),k.id,4000000,a.id,0,'Setor deposit konsumen dummy KLT01; sisa sesudah pemakaian 3000000'
FROM port p JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,konsumen_id,jumlah,akun_id,ref_no_smu,tt_outgoing_id,is_pending,keterangan)
SELECT 'DP-DMY-KLT01-002',p.id,'KONSUMEN','PEMAKAIAN_OUTGOING',CURDATE(),k.id,1000000,a.id,tt.no_smu,tt.id,0,'Pemakaian deposit konsumen dummy KLT01'
FROM port p JOIN konsumen k ON k.kode='KS-DMY-KLT01-001' JOIN akun a ON a.no_akun='1.1.02.02'
JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-KLT01-001' WHERE p.inisial='KLT01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,maskapai_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-KLT01-003',p.id,'MASKAPAI','DEPOSIT',CURDATE(),m.id,6000000,a.id,0,'Setor deposit maskapai dummy KLT01'
FROM port p JOIN maskapai m ON m.kode='MP-DMY-KLT01' JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-KLT01-004',p.id,'WAREHOUSE','DEPOSIT',CURDATE(),2000000,a.id,0,'Setor deposit warehouse dummy KLT01 (tanpa pihak)'
FROM port p JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,vendor_ra_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-KLT01-005',p.id,'RA','DEPOSIT',CURDATE(),v.id,1500000,a.id,0,'Setor deposit RA dummy KLT01'
FROM port p JOIN vendor_ra v ON v.kode='VR-DMY-KLT01' JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT INTO checklist_maskapai (port_id,tgl_checklist,no_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,kota_tujuan_id,penerima_nama,jml_koli,jml_kg,harga_per_kg,biaya_kg,biaya_dok_smu,surcharge,ins_premi,ohc,thc,ppn,komisi,ppn_komisi,pph_komisi,nta,total,status,tgl_proses)
SELECT p.id,CURDATE(),tt.no_smu,tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,tt.kota_tujuan_id,'Penerima Klaten [DUMMY]',2,20,16000,320000,25000,0,10000,3600,2000,0,9600,1056,192,345000,345000,'SUDAH_PROSES',CURDATE()
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-KLT01-001' WHERE p.inisial='KLT01'
AND NOT EXISTS (SELECT 1 FROM checklist_maskapai x WHERE x.port_id=p.id AND x.no_smu=tt.no_smu);
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,vendor_ra_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'OUTGOING',CURDATE(),tt.no_smu,CURDATE(),tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,v.id,tt.kota_asal_id,tt.kota_tujuan_id,'Penerima Klaten [DUMMY]',20,20,2000,40000,2,20,340,6800,15,541,8115,54915,0
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-KLT01-001' JOIN vendor_ra v ON v.kode='VR-DMY-KLT01'
WHERE p.inisial='KLT01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='OUTGOING' AND x.no_smu=tt.no_smu);
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_incoming_id,tgl_tt,maskapai_id,flight,konsumen_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'INCOMING',CURDATE(),'DMY-INC-KLT01-001',CURDATE(),tt.id,CURDATE(),m.id,'QG-DMY2',tt.konsumen_id,ka.id,kt.id,'Penerima Klaten [DUMMY]',20,20,2000,40000,2,20,340,6800,20,576,11520,58320,0
FROM port p JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-KLT01-001' JOIN maskapai m ON m.kode='MP-DMY-KLT01'
JOIN kota ka ON ka.kode='SUB' JOIN kota kt ON kt.kode='SOC'
WHERE p.inisial='KLT01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='INCOMING' AND x.no_smu='DMY-INC-KLT01-001');
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,vendor_ra_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'RA',CURDATE(),tt.no_smu,CURDATE(),tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,v.id,tt.kota_asal_id,tt.kota_tujuan_id,'Penerima Klaten [DUMMY]',20,20,2000,40000,2,20,340,6800,15,541,8115,54915,0
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-KLT01-001' JOIN vendor_ra v ON v.kode='VR-DMY-KLT01'
WHERE p.inisial='KLT01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='RA' AND x.no_smu=tt.no_smu);
INSERT IGNORE INTO periode_akuntansi (port_id,tahun,bulan,status)
SELECT id,YEAR(CURDATE()),MONTH(CURDATE()),'OPEN' FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO periode_akuntansi (port_id,tahun,bulan,status,closed_at)
SELECT id,YEAR(DATE_SUB(CURDATE(),INTERVAL 1 MONTH)),MONTH(DATE_SUB(CURDATE(),INTERVAL 1 MONTH)),'CLOSED',NOW()
FROM port WHERE inisial='KLT01';
INSERT IGNORE INTO akun_saldo_awal (akun_id,port_id,tahun,tanggal,debit,kredit)
SELECT a.id,p.id,YEAR(CURDATE()),DATE_FORMAT(CURDATE(),'%Y-01-01'),d.debit,d.kredit
FROM port p JOIN (SELECT '1.1.01.01' akun,10000000 debit,0 kredit
 UNION ALL SELECT '1.1.02.02',20000000,0
 UNION ALL SELECT '1.1.03.01',4000000,0
 UNION ALL SELECT '3.1.01.01',0,34000000) d
JOIN akun a ON a.no_akun=d.akun WHERE p.inisial='KLT01';
INSERT IGNORE INTO default_akun_kas_bank (port_id,jenis,akun_id,urutan)
SELECT p.id,'KAS',a.id,1 FROM port p JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO default_akun_kas_bank (port_id,jenis,akun_id,urutan)
SELECT p.id,'BANK',a.id,1 FROM port p JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT IGNORE INTO default_akun (port_id,kode_setting,akun_id)
SELECT p.id,d.kode_setting,a.id FROM port p
JOIN (SELECT 'PIUTANG_UMUM' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'PIUTANG_TITIPAN_SMU' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'PIUTANG_WH_OUTGOING' kode_setting,'1.1.03.05' akun UNION ALL SELECT 'PIUTANG_WH_INCOMING' kode_setting,'1.1.03.05' akun UNION ALL SELECT 'UM_WAREHOUSE' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_WH_INCOMING' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_WH_OUTGOING' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_MASKAPAI' kode_setting,'1.1.03.02' akun UNION ALL SELECT 'UM_RA_OUTGOING' kode_setting,'1.1.03.04' akun UNION ALL SELECT 'UM_PPH23_MASKAPAI' kode_setting,'1.1.03.02' akun UNION ALL SELECT 'UM_PPH23_KONSUMEN' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'HUTANG_VENDOR' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_SMU_DOKUMEN' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_WAREHOUSE' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_WH_DOKUMEN' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_RA' kode_setting,'2.1.01.03' akun UNION ALL SELECT 'HUTANG_VOID_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_LAIN' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_PPN_SMU' kode_setting,'2.1.01.04' akun UNION ALL SELECT 'HUTANG_KOREKSI_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_PPN_TT' kode_setting,'2.1.01.04' akun UNION ALL SELECT 'KOMISI_SMU' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_WH_OUTGOING' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_WH_INCOMING' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_VOID_SMU' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_VENDOR' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_LAIN' kode_setting,'4.1.01.04' akun UNION ALL SELECT 'PENDAPATAN_LAIN' kode_setting,'4.1.01.04' akun UNION ALL SELECT 'BEBAN_LAIN' kode_setting,'5.1.01.05' akun UNION ALL SELECT 'BEBAN_SMU' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'BEBAN_WAREHOUSE' kode_setting,'5.1.01.02' akun UNION ALL SELECT 'BEBAN_RA' kode_setting,'5.1.01.03' akun UNION ALL SELECT 'BEBAN_VENDOR' kode_setting,'5.1.01.04' akun UNION ALL SELECT 'BEBAN_PREMI_MASKAPAI' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'INSENTIF_MASKAPAI' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'BEBAN_OHC' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'BEBAN_IHC' kode_setting,'5.1.01.02' akun UNION ALL SELECT 'PENDAPATAN_OUTGOING' kode_setting,'4.1.01.01' akun UNION ALL SELECT 'PENDAPATAN_INCOMING' kode_setting,'4.1.01.02' akun) d JOIN akun a ON a.no_akun=d.akun WHERE p.inisial='KLT01';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,catatan,source_type)
SELECT 'JR-DMY-KLT01-UMUM',p.id,c.id,'UMUM',CURDATE(),'Piutang outgoing dummy KLT01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,500000,0,'Piutang outgoing dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.03.01' WHERE j.no_jurnal='JR-DMY-KLT01-UMUM';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,500000,'Piutang outgoing dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='4.1.01.01' WHERE j.no_jurnal='JR-DMY-KLT01-UMUM';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,akun_kas_bank_id,arah,catatan,source_type)
SELECT 'JR-DMY-KLT01-KAS',p.id,c.id,'KAS',CURDATE(),a.id,'D','Terima tunai dummy KLT01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='KLT01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,100000,0,'Terima tunai dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.01.01' WHERE j.no_jurnal='JR-DMY-KLT01-KAS';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,100000,'Terima tunai dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='4.1.01.01' WHERE j.no_jurnal='JR-DMY-KLT01-KAS';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,akun_kas_bank_id,arah,catatan,source_type)
SELECT 'JR-DMY-KLT01-BANK',p.id,c.id,'BANK',CURDATE(),a.id,'D','Terima transfer piutang dummy KLT01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,200000,0,'Terima transfer piutang dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.02.02' WHERE j.no_jurnal='JR-DMY-KLT01-BANK';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,200000,'Terima transfer piutang dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.03.01' WHERE j.no_jurnal='JR-DMY-KLT01-BANK';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,catatan,source_type)
SELECT 'JR-DMY-KLT01-OTO',p.id,c.id,'OTOMATIS',CURDATE(),'Beban SMU otomatis dummy KLT01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' WHERE p.inisial='KLT01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,320000,0,'Beban SMU otomatis dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='5.1.01.01' WHERE j.no_jurnal='JR-DMY-KLT01-OTO';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,320000,'Beban SMU otomatis dummy KLT01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='2.1.01.01' WHERE j.no_jurnal='JR-DMY-KLT01-OTO';
INSERT IGNORE INTO rekonsiliasi_bank (port_id,akun_bank_id,tgl_rekonsiliasi,saldo_awal,total_debit,total_kredit,saldo_akhir,total_outstanding,jumlah_transaksi)
SELECT p.id,a.id,CURDATE(),20000000,200000,320000,19880000,0,2
FROM port p JOIN akun a ON a.no_akun='1.1.02.02' WHERE p.inisial='KLT01';
INSERT IGNORE INTO rekonsiliasi_bank_detail (rekonsiliasi_id,jurnal_detail_id,no_cek_giro,keterangan)
SELECT r.id,jd.id,NULL,'Baris bank dummy KLT01' FROM rekonsiliasi_bank r
JOIN port p ON p.id=r.port_id JOIN jurnal j ON j.no_jurnal='JR-DMY-KLT01-BANK'
JOIN jurnal_detail jd ON jd.jurnal_id=j.id AND jd.line_no=1
WHERE p.inisial='KLT01' AND r.tgl_rekonsiliasi=CURDATE();
INSERT IGNORE INTO shift_roster (employee_id,work_date,shift_id,is_libur)
SELECT e.id,CURDATE(),s.id,0 FROM employee e JOIN shift s ON s.kode='DUMMY-PAGI' WHERE e.nik='DUMMY-KLT01-002';
INSERT IGNORE INTO shift_roster (employee_id,work_date,shift_id,is_libur)
SELECT e.id,DATE_ADD(CURDATE(),INTERVAL 1 DAY),NULL,1 FROM employee e WHERE e.nik='DUMMY-KLT01-002';
INSERT IGNORE INTO attendance (employee_id,work_date,roster_id,shift_id,port_id,check_in_at,check_in_lat,check_in_lng,check_in_jarak_m,check_in_dalam_radius,check_out_at,check_out_lat,check_out_lng,check_out_jarak_m,check_out_dalam_radius,menit_telat,status,is_mock_location,is_rooted,device_info)
SELECT e.id,CURDATE(),r.id,s.id,p.id,CONCAT(CURDATE(),' 07:55:00'),-7.7056000,110.6067000,25,1,CONCAT(CURDATE(),' 17:05:00'),-7.7056000,110.6067000,30,1,0,'HADIR',0,0,'Perangkat dummy KLT01'
FROM employee e JOIN shift_roster r ON r.employee_id=e.id AND r.work_date=CURDATE()
JOIN shift s ON s.kode='DUMMY-PAGI' JOIN port p ON p.inisial='KLT01' WHERE e.nik='DUMMY-KLT01-002';
INSERT INTO approval_request (employee_id,tipe,tgl_dari,tgl_sampai,alasan,status,approver_id,approved_at,catatan_approver)
SELECT e.id,'IZIN',DATE_ADD(CURDATE(),INTERVAL 7 DAY),DATE_ADD(CURDATE(),INTERVAL 7 DAY),'Izin keperluan keluarga [DUMMY]','APPROVED',spv.id,NOW(),'Disetujui [DUMMY]'
FROM employee e JOIN employee spv ON spv.nik='DUMMY-KLT01-001' WHERE e.nik='DUMMY-KLT01-002'
AND NOT EXISTS (SELECT 1 FROM approval_request x WHERE x.employee_id=e.id AND x.alasan LIKE '%[DUMMY]%');

-- =====================================================================
-- CABANG BTU01 (Batu) faktor nominal x1
-- =====================================================================
UPDATE port p JOIN company c ON c.kode='DUMMY-DMK'
SET p.company_id=c.id, p.nama='Batu [DUMMY]', p.kota='Batu',
    p.alamat='Alamat cabang Batu [DUMMY]', p.telp='0800-0000-1001',
    p.kontak_person='Kepala Cabang Batu [DUMMY]', p.email='btu01@dummy.test',
    p.no_hp1='0813-0000-0001', p.lat=-7.8671000, p.lng=112.5239000, p.radius_m=200
WHERE p.inisial='BTU01' AND p.nama=p.inisial;
INSERT IGNORE INTO employee (nik,nama,port_id,jabatan,no_hp,email,tgl_masuk)
SELECT 'DUMMY-BTU01-001','Supervisor Batu [DUMMY]',id,'Supervisor','0813-1111-0001','spv.btu01@dummy.test',DATE_SUB(CURDATE(),INTERVAL 2 YEAR) FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO employee (nik,nama,port_id,supervisor_id,jabatan,no_hp,email,tgl_masuk)
SELECT 'DUMMY-BTU01-002','Staf Cargo Batu [DUMMY]',p.id,e.id,'Staf Cargo','0813-2222-0001','staf.btu01@dummy.test',DATE_SUB(CURDATE(),INTERVAL 1 YEAR)
FROM port p JOIN employee e ON e.nik='DUMMY-BTU01-001' WHERE p.inisial='BTU01';
INSERT IGNORE INTO document_counter (port_id,doc_type,periode_key,last_number)
SELECT id,d.doc_type,DATE_FORMAT(CURDATE(),'%Y%m'),2 FROM port
JOIN (SELECT 'TT_OUT' doc_type UNION ALL SELECT 'TT_IN' UNION ALL SELECT 'PENAGIHAN' UNION ALL SELECT 'PEMBAYARAN') d
WHERE inisial='BTU01';
INSERT INTO audit_log (kategori,aksi,username,port_id,tabel,record_id,sesudah,request_id)
SELECT 'DATA','SEED_DUMMY','dummy-seed',id,'port',inisial,JSON_OBJECT('dummy',TRUE,'cabang',inisial),'DUMMY-SEED-BTU01'
FROM port WHERE inisial='BTU01'
AND NOT EXISTS (SELECT 1 FROM audit_log WHERE request_id='DUMMY-SEED-BTU01');
INSERT IGNORE INTO maskapai (kode,port_id,group_maskapai_id,nama,tampilan_report,format_smu,pembulatan_berat_volume,penghitungan_surcharge,berat_minim_kg,tipe_hitung_smu_per_kg)
SELECT 'MP-DMY-BTU01',p.id,g.id,'GARUDA Batu [DUMMY]','GARUDA','990-####-####','ROUND_UP','Berdasarkan Jml Kg Terbesar',10,2
FROM port p JOIN group_maskapai g ON g.kode='DUMMY-GARUDA' WHERE p.inisial='BTU01';
INSERT IGNORE INTO maskapai_ketentuan (maskapai_id,jenis,max_koli_per_smu,berat_max_per_smu_kg,berat_max_per_koli_kg)
SELECT m.id,d.jenis,100,1000,100 FROM maskapai m
JOIN (SELECT 'DIRECT' jenis UNION ALL SELECT 'TRANSIT') d WHERE m.kode='MP-DMY-BTU01';
INSERT IGNORE INTO maskapai_berat_minim_khusus (maskapai_id,kota_id,berat_minim_kg)
SELECT m.id,k.id,10 FROM maskapai m JOIN kota k ON k.kode='SUB' WHERE m.kode='MP-DMY-BTU01';
INSERT IGNORE INTO maskapai_range_kg (maskapai_id,kode,range_awal_kg,range_akhir_kg)
SELECT id,'DUMMY-10-50',10,50 FROM maskapai WHERE kode='MP-DMY-BTU01';
INSERT IGNORE INTO maskapai_range_kg (maskapai_id,kode,range_awal_kg,range_akhir_kg)
SELECT id,'DUMMY-50-100',50,100 FROM maskapai WHERE kode='MP-DMY-BTU01';
INSERT IGNORE INTO maskapai_surcharge_specific (maskapai_id,jenis_specific_cargo_id,surcharge_persen)
SELECT m.id,j.id,10 FROM maskapai m JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE m.kode='MP-DMY-BTU01';
INSERT INTO maskapai_surcharge_heavy (maskapai_id,berat_min_kg,berat_max_kg,surcharge_persen)
SELECT id,50,100,15 FROM maskapai WHERE kode='MP-DMY-BTU01'
AND NOT EXISTS (SELECT 1 FROM maskapai_surcharge_heavy h WHERE h.maskapai_id=maskapai.id AND h.berat_min_kg=50);
INSERT IGNORE INTO konsumen (kode,port_id,nama,nama_tagihan,alamat,kota,telp,kontak_person,email,no_hp1,tipe_konsumen,tampilan_biaya_dok_wh,input_berat,batas_max_piutang,ppn_kategori,perhitungan_ppn_outgoing,pph_handling_mode,perhitungan_pph_outgoing,perhitungan_ppn_incoming,pakai_deposit,pajak_id_tipe,pajak_id_nomor,pajak_nama)
SELECT 'KS-DMY-BTU01-001',id,'PT Konsumen 001 Batu [DUMMY]','PT Konsumen 001 Batu [DUMMY]','Jl. Dummy No. 1','Batu','0800-1111-0001','Kontak Dummy BTU01','konsumen001.btu01@dummy.test','0813-3333-0001','Umum (SMU Hrg Jual)','Tampilkan Sendiri','RINCI',10000000,'BESARAN_TERTENTU','Semua','TIDAK_ADA','Jasa Saja','Jasa + Dok. Jasa',1,'NPWP','00.000.000.0-000.001','PT Konsumen 001 Batu [DUMMY]' FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO konsumen (kode,port_id,nama,nama_tagihan,alamat,kota,telp,kontak_person,email,no_hp1,tipe_konsumen,tampilan_biaya_dok_wh,input_berat,batas_max_piutang,ppn_kategori,perhitungan_ppn_outgoing,pph_handling_mode,perhitungan_pph_outgoing,perhitungan_ppn_incoming,pakai_deposit,pajak_id_tipe,pajak_id_nomor,pajak_nama)
SELECT 'KS-DMY-BTU01-002',id,'PT Konsumen 002 Batu [DUMMY]','PT Konsumen 002 Batu [DUMMY]','Jl. Dummy No. 1','Batu','0800-1111-0001','Kontak Dummy BTU01','konsumen002.btu01@dummy.test','0813-3333-0001','Ekspedisi (SMU Hrg Jual)','Tampilkan Sendiri','RINCI',10000000,'BESARAN_TERTENTU','Semua','TIDAK_ADA','Jasa Saja','Jasa + Dok. Jasa',0,'NPWP','00.000.000.0-000.001','PT Konsumen 002 Batu [DUMMY]' FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO vendor (kode,port_id,nama,alamat,kota,telp,kontak_person,email,no_hp1,ppn_kategori)
SELECT 'VD-DMY-BTU01',id,'PT Vendor Batu [DUMMY]','Jl. Vendor Dummy No. 1','Batu','0800-2222-0001','Kontak Vendor Dummy','vendor.btu01@dummy.test','0813-4444-0001','TIDAK_ADA' FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO vendor_ra (kode,port_id,nama,alamat,kota,telp,kontak_person,email,no_hp1)
SELECT 'VR-DMY-BTU01',id,'RA Batu [DUMMY]','Jl. RA Dummy No. 1','Batu','0800-3333-0001','Kontak RA Dummy','ra.btu01@dummy.test','0813-5555-0001' FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO konsumen_maskapai_diskon (konsumen_id,maskapai_id,diskon_persen)
SELECT k.id,m.id,5 FROM konsumen k JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE k.kode='KS-DMY-BTU01-001';
-- Rates BTU01: tarif bandara mengikuti dummy harga client
-- (PJKP2U outgoing 541, incoming 576, Jaster pokok 388,50 = 350 x 1,11).
INSERT IGNORE INTO rate_incoming_wh (port_id,pokok_biaya_admin,pokok_per_kg,pakai_deposit,pokok_biaya_print_smu,pokok_pjkp2u_per_kg,jual_biaya_admin,jual_per_kg,jual_tarif_berat_minim)
SELECT id,7500,388.50,1,5000,576,10000,1000,10000 FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO rate_incoming_wh_surcharge (port_id,jenis_specific_cargo_id,surcharge_persen)
SELECT p.id,j.id,10 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_incoming_wh_handling (port_id,group_maskapai_id,handling_per_kg)
SELECT p.id,g.id,340 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-GARUDA' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_outgoing_wh (port_id,pokok_biaya_admin,pokok_per_kg,pokok_void_dokumen,pokok_void_per_kg,pokok_pjkp2u_per_kg,jual_umum_per_kg)
SELECT id,7500,388.50,25000,500,541,1000 FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO rate_outgoing_wh_surcharge (port_id,jenis_specific_cargo_id,surcharge_persen)
SELECT p.id,j.id,10 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_outgoing_wh_handling_pokok (port_id,group_maskapai_id,handling_per_kg)
SELECT p.id,g.id,340 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-GARUDA' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_outgoing_wh_handling_jual (port_id,maskapai_id,biaya_umum)
SELECT p.id,m.id,500 FROM port p JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_outgoing_wh_handling_jual_kota (handling_jual_id,kota_id,handling_per_kg)
SELECT h.id,k.id,500 FROM rate_outgoing_wh_handling_jual h
JOIN port p ON p.id=h.port_id JOIN kota k ON k.kode='SUB' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_outgoing_wh_jual_khusus (port_id,konsumen_id,biaya_wh_per_kg)
SELECT p.id,k.id,900 FROM port p JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_outgoing_wh_jual_khusus_admin (jual_khusus_id,group_maskapai_id,biaya_admin)
SELECT j.id,g.id,7500 FROM rate_outgoing_wh_jual_khusus j
JOIN port p ON p.id=j.port_id JOIN group_maskapai g ON g.kode='DUMMY-GARUDA' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_ra_pokok (port_id,vendor_ra_id,general_per_kg,heavy_per_kg)
SELECT p.id,v.id,700,900 FROM port p JOIN vendor_ra v ON v.kode='VR-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_ra_pokok_specific (rate_id,jenis_specific_cargo_id,harga_pokok_per_kg)
SELECT r.id,j.id,1000 FROM rate_ra_pokok r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_ra_jual (port_id,general_per_kg,heavy_batas_kg,heavy_per_kg)
SELECT id,1000,50,1300 FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO rate_ra_jual_specific (port_id,jenis_specific_cargo_id,harga_jual_per_kg)
SELECT p.id,j.id,1500 FROM port p JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_loading (port_id,group_maskapai_id,general_per_kg,general_per_koli,heavy_per_kg,heavy_per_koli)
SELECT p.id,g.id,300,5000,500,8000 FROM port p JOIN group_maskapai g ON g.kode='DUMMY-GARUDA' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_loading_specific (rate_id,jenis_specific_cargo_id,harga_pokok_per_kg,harga_pokok_per_koli)
SELECT r.id,j.id,400,6000 FROM rate_loading r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_pokok (port_id,group_maskapai_id,harga_pokok_dok,potongan_persen,ppn_smu_persen,ppn_komisi_persen,pph_komisi_persen,harga_pokok_void,ppn_smu_mode,fs_berat_minim_kg,fs_tarif_berat_minim,fs_tarif_diatas_per_kg,dg_tarif_per_smu)
SELECT p.id,g.id,25000,3,11,11,2,25000,'TERMASUK_BIAYA_DOKUMEN',10,50000,5000,100000
FROM port p JOIN group_maskapai g ON g.kode='DUMMY-GARUDA' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_pokok_kota (rate_id,kota_id,range_kg_id,kelas,harga_pokok)
SELECT r.id,k.id,rk.id,NULL,8000 FROM rate_maskapai_pokok r
JOIN port p ON p.id=r.port_id JOIN kota k ON k.kode='SUB'
JOIN maskapai m ON m.kode='MP-DMY-BTU01'
JOIN maskapai_range_kg rk ON rk.maskapai_id=m.id AND rk.kode='DUMMY-10-50'
WHERE p.inisial='BTU01';
INSERT INTO rate_maskapai_pokok_premi (rate_id,range_min,range_max,biaya)
SELECT r.id,0,1000000,5000 FROM rate_maskapai_pokok r JOIN port p ON p.id=r.port_id
WHERE p.inisial='BTU01' AND NOT EXISTS (SELECT 1 FROM rate_maskapai_pokok_premi x WHERE x.rate_id=r.id AND x.range_min=0);
INSERT IGNORE INTO rate_maskapai_pokok_charge (rate_id,jenis,perhitungan_berat,biaya_outgoing,biaya_incoming,ada_ppn_smu)
SELECT r.id,d.jenis,'BERAT_ACTUAL',d.outb,d.inb,1 FROM rate_maskapai_pokok r
JOIN port p ON p.id=r.port_id
JOIN (SELECT 'CHC' jenis,180 outb,0 inb UNION ALL SELECT 'THC',100,100 UNION ALL SELECT 'MY',50,50) d
WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_pokok_charge_kota (charge_id,kota_id)
SELECT c.id,k.id FROM rate_maskapai_pokok_charge c
JOIN rate_maskapai_pokok r ON r.id=c.rate_id JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='SUB' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_pokok_surcharge (rate_id,jenis_specific_cargo_id,surcharge_persen,harga_pokok_per_kg)
SELECT r.id,j.id,10,1000 FROM rate_maskapai_pokok r JOIN port p ON p.id=r.port_id
JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_pokok_surcharge_kota (surcharge_id,kota_id,harga_minim,harga_normal)
SELECT s.id,k.id,10000,1000 FROM rate_maskapai_pokok_surcharge s
JOIN rate_maskapai_pokok r ON r.id=s.rate_id JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='SUB' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_jual (port_id,kota_asal_id,maskapai_id,harga_pokok_dok,harga_jual_dok,potongan_persen,ppn_smu_persen,ppn_komisi_persen,pph_komisi_persen,harga_pokok_void,harga_jual_void,ppn_smu_mode,fs_pokok_tarif_minim,fs_pokok_tarif_diatas,fs_jual_tarif_minim,fs_jual_tarif_diatas)
SELECT p.id,ka.id,m.id,25000,30000,3,11,11,2,25000,30000,'TERMASUK_BIAYA_DOKUMEN',50000,5000,60000,6000
FROM port p JOIN kota ka ON ka.kode='MLG' JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_jual_kota (rate_id,kota_id,range_kg_id,kelas,harga_pokok,harga_jual_allin,harga_minimum)
SELECT r.id,k.id,rk.id,NULL,8000,10000,100000 FROM rate_maskapai_jual r
JOIN port p ON p.id=r.port_id JOIN kota k ON k.kode='SUB'
JOIN maskapai m ON m.kode='MP-DMY-BTU01'
JOIN maskapai_range_kg rk ON rk.maskapai_id=m.id AND rk.kode='DUMMY-10-50'
WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_jual_surcharge (rate_id,jenis_specific_cargo_id,kota_id,harga_pokok_minim,harga_pokok_normal,harga_jual_minim,harga_jual_normal)
SELECT r.id,j.id,k.id,10000,1000,15000,1500 FROM rate_maskapai_jual r
JOIN port p ON p.id=r.port_id JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER'
JOIN kota k ON k.kode='SUB' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_vendor (port_id,kota_asal_id,vendor_id,maskapai_id,harga_pokok_dok,harga_pokok_void)
SELECT p.id,ka.id,v.id,m.id,25000,25000 FROM port p
JOIN kota ka ON ka.kode='MLG' JOIN vendor v ON v.kode='VD-DMY-BTU01'
JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_maskapai_vendor_kota (rate_id,kota_id,harga_pokok)
SELECT r.id,k.id,7500 FROM rate_maskapai_vendor r JOIN port p ON p.id=r.port_id
JOIN kota k ON k.kode='SUB' WHERE p.inisial='BTU01';
INSERT IGNORE INTO promo_maskapai (no_promo,port_id,kota_asal_id,maskapai_id,tgl_pembuatan,periode_awal,periode_akhir,jenis_cargo,nama_promo,no_flight)
SELECT 'PROMO-DMY-BTU01',p.id,ka.id,m.id,CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),'GENERAL','Promo Batu [DUMMY]','GA-DMY3'
FROM port p JOIN kota ka ON ka.kode='MLG' JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO promo_maskapai_kota (promo_id,kota_id,harga_pokok,harga_minimum)
SELECT pr.id,k.id,7000,70000 FROM promo_maskapai pr JOIN kota k ON k.kode='SUB'
WHERE pr.no_promo='PROMO-DMY-BTU01';
INSERT IGNORE INTO rate_door_ambil (port_id,area_id,harga_pokok,harga_jual)
SELECT p.id,a.id,20000,30000 FROM port p JOIN area a ON a.kode='DUMMY-MLG' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rate_door_kirim (port_id,kota_id,area_id,harga_pokok,harga_jual)
SELECT p.id,k.id,a.id,25000,35000 FROM port p JOIN kota k ON k.kode='SUB'
JOIN area a ON a.kode='DUMMY-SUB' WHERE p.inisial='BTU01';
INSERT INTO stok_smu_batch (port_id,tanggal,maskapai_id,format_database,format_input,maks_poin,nilai_awal,nilai_akhir,jumlah)
SELECT p.id,CURDATE(),m.id,'990-####-####','990-####-####',4,'DMY-BTU01-0001','DMY-BTU01-0003',3
FROM port p JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE p.inisial='BTU01'
AND NOT EXISTS (SELECT 1 FROM stok_smu_batch x WHERE x.nilai_awal='DMY-BTU01-0001');
INSERT IGNORE INTO stok_smu (batch_id,port_id,maskapai_id,no_smu,status)
SELECT bt.id,p.id,m.id,d.no_smu,d.status FROM stok_smu_batch bt
JOIN port p ON p.id=bt.port_id JOIN maskapai m ON m.kode='MP-DMY-BTU01'
JOIN (SELECT 'DMY-BTU01-0001' no_smu,'TERPAKAI' status UNION ALL SELECT 'DMY-BTU01-0002','TERSEDIA' UNION ALL SELECT 'DMY-BTU01-0003','VOID') d
WHERE bt.nilai_awal='DMY-BTU01-0001' AND p.inisial='BTU01';
INSERT IGNORE INTO tt_outgoing (no_tt,port_id,company_id,tgl_outgoing,konsumen_id,is_umum,maskapai_id,no_smu,stok_smu_id,flight,jenis_cargo,jenis_specific_cargo_id,kota_asal_id,area_asal_id,pengirim_nama,pengirim_alamat,pengirim_hp,pengirim_email,kota_tujuan_id,area_tujuan_id,penerima_nama,penerima_alamat,penerima_hp,penerima_email,total_koli,total_berat_kg,berat_dikenakan_kg,tarif_per_kg,sub_total,diskon,ppn_persen,ppn,grand_total,catatan,sts_pembayaran)
SELECT 'TT-DMY-BTU01-001',p.id,c.id,CURDATE(),k.id,0,m.id,'DMY-BTU01-001',s.id,'GA-DMY3','GENERAL',NULL,ka.id,aa.id,k.nama,'Alamat pengirim [DUMMY]','0813-6666-0001','pengirim.btu01@dummy.test',kt.id,at.id,'Penerima Batu [DUMMY]','Alamat penerima [DUMMY]','0813-7777-0001','penerima.btu01@dummy.test',2,20,20,10000,250000,0,11,27500,277500,'TT outgoing dummy BTU01','DITAGIH'
FROM port p JOIN company c ON c.kode='DUMMY-DMK'
JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' JOIN maskapai m ON m.kode='MP-DMY-BTU01'
LEFT JOIN stok_smu s ON s.no_smu='DMY-BTU01-001'
JOIN kota ka ON ka.kode='MLG' JOIN area aa ON aa.kode='DUMMY-MLG'
JOIN kota kt ON kt.kode='SUB' JOIN area at ON at.kode='DUMMY-SUB'

WHERE p.inisial='BTU01';
INSERT IGNORE INTO tt_outgoing (no_tt,port_id,company_id,tgl_outgoing,konsumen_id,is_umum,maskapai_id,no_smu,stok_smu_id,flight,jenis_cargo,jenis_specific_cargo_id,kota_asal_id,area_asal_id,pengirim_nama,pengirim_alamat,pengirim_hp,pengirim_email,kota_tujuan_id,area_tujuan_id,penerima_nama,penerima_alamat,penerima_hp,penerima_email,total_koli,total_berat_kg,berat_dikenakan_kg,tarif_per_kg,sub_total,diskon,ppn_persen,ppn,grand_total,catatan,sts_pembayaran)
SELECT 'TT-DMY-BTU01-002',p.id,c.id,CURDATE(),k.id,0,m.id,'DMY-BTU01-002',s.id,'GA-DMY3','SPECIFIC',j.id,ka.id,aa.id,k.nama,'Alamat pengirim [DUMMY]','0813-6666-0001','pengirim.btu01@dummy.test',kt.id,at.id,'Penerima Batu [DUMMY]','Alamat penerima [DUMMY]','0813-7777-0001','penerima.btu01@dummy.test',1,5,10,12000,150000,0,11,16500,166500,'TT outgoing dummy BTU01','BELUM'
FROM port p JOIN company c ON c.kode='DUMMY-DMK'
JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' JOIN maskapai m ON m.kode='MP-DMY-BTU01'
LEFT JOIN stok_smu s ON s.no_smu='DMY-BTU01-002'
JOIN kota ka ON ka.kode='MLG' JOIN area aa ON aa.kode='DUMMY-MLG'
JOIN kota kt ON kt.kode='SUB' JOIN area at ON at.kode='DUMMY-SUB'
LEFT JOIN jenis_specific_cargo j ON j.kode='DUMMY-PER'
WHERE p.inisial='BTU01';
UPDATE stok_smu s JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-BTU01-001'
SET s.tt_outgoing_id=tt.id WHERE s.no_smu='DMY-BTU01-0001' AND s.tt_outgoing_id IS NULL;
INSERT IGNORE INTO tt_outgoing_barang (tt_outgoing_id,line_no,jumlah_koli,jenis_barang,panjang_cm,lebar_cm,tinggi_cm,berat_kg,jumlah_kg,keterangan)
SELECT id,1,2,'Barang general [DUMMY]',50,40,30,10,20,'Baris barang dummy BTU01' FROM tt_outgoing WHERE no_tt='TT-DMY-BTU01-001';
INSERT IGNORE INTO tt_outgoing_barang (tt_outgoing_id,line_no,jumlah_koli,jenis_barang,panjang_cm,lebar_cm,tinggi_cm,berat_kg,jumlah_kg,keterangan)
SELECT id,1,1,'Perishable [DUMMY]',40,30,20,5,5,'Kena minimum maskapai 10 kg [DUMMY]' FROM tt_outgoing WHERE no_tt='TT-DMY-BTU01-002';
-- Biaya TT: nilai_jual komponen = sub_total header.
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,d.komponen,d.qty,d.tarif,d.pokok,d.jual FROM tt_outgoing tt
JOIN (SELECT 'SMU' komponen,20 qty,10000 tarif,160000 pokok,200000 jual
      UNION ALL SELECT 'JASA',20,2500,7770,50000) d
WHERE tt.no_tt='TT-DMY-BTU01-001';
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,d.komponen,d.qty,d.tarif,d.pokok,d.jual FROM tt_outgoing tt
JOIN (SELECT 'SMU' komponen,10 qty,12000 tarif,80000 pokok,120000 jual
      UNION ALL SELECT 'JASA',10,2000,3885,20000
      UNION ALL SELECT 'RA',10,1000,7000,10000) d
WHERE tt.no_tt='TT-DMY-BTU01-002';
-- Komponen PJKP2U hanya bila migrasi sudah jalan (baris komponen ada).
INSERT IGNORE INTO tt_outgoing_biaya (tt_outgoing_id,komponen,qty,tarif,nilai_pokok,nilai_jual)
SELECT tt.id,'PJKP2U',15,541,8115,0 FROM tt_outgoing tt
JOIN biaya_komponen bc ON bc.kode='PJKP2U' WHERE tt.no_tt='TT-DMY-BTU01-001';
INSERT IGNORE INTO tt_outgoing_checklist (tt_outgoing_id,is_complete,tgl_checklist,tgl_update,keterangan)
SELECT id,1,CURDATE(),NOW(),'Checklist outgoing dummy BTU01' FROM tt_outgoing WHERE no_tt='TT-DMY-BTU01-001';
INSERT IGNORE INTO tt_outgoing_checklist (tt_outgoing_id,is_complete,tgl_checklist,tgl_update,keterangan)
SELECT id,0,CURDATE(),NOW(),'Checklist outgoing dummy BTU01 belum lengkap' FROM tt_outgoing WHERE no_tt='TT-DMY-BTU01-002';
INSERT IGNORE INTO tt_outgoing_warehouse (tt_outgoing_id,status,is_complete,tgl_update,keterangan)
SELECT id,'BERANGKAT',1,NOW(),'Warehouse dummy BTU01 berangkat' FROM tt_outgoing WHERE no_tt='TT-DMY-BTU01-001';
INSERT IGNORE INTO tt_outgoing_warehouse (tt_outgoing_id,status,is_complete,tgl_update,keterangan)
SELECT id,'IN_PROGRESS',0,NOW(),'Warehouse dummy BTU01 proses' FROM tt_outgoing WHERE no_tt='TT-DMY-BTU01-002';
INSERT IGNORE INTO tt_incoming (no_tt,port_id,company_id,tgl_incoming,konsumen_id,is_umum,penerima_nama,penerima_alamat,penerima_hp,penerima_email,jenis_cargo,jml_smu,total_koli,total_berat_kg,biaya_admin_qty_smu,biaya_admin_tarif,biaya_admin,biaya_qty_koli,biaya_qty_kg,biaya_tarif_per_kg,biaya_dikenakan,handling_charge,ppn_persen,ppn,grand_total,pokok_warehouse,catatan,sts_pembayaran)
SELECT 'TTI-DMY-BTU01-001',p.id,c.id,CURDATE(),k.id,0,k.nama,'Alamat penerima [DUMMY]','0813-8888-0001','penerima.btu01@dummy.test','GENERAL',1,2,20,1,10000,10000,2,20,1000,20000,5000,11,3850,38850,15000,'TT incoming dummy BTU01','DITAGIH'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-BTU01-001'
WHERE p.inisial='BTU01';
INSERT INTO tt_incoming_smu (tt_incoming_id,no_smu,maskapai_id,flight,pengirim_nama,konsumen_id,jenis_cargo,jumlah_koli,jumlah_kg,print_smu,biaya_print_smu,jasa_door_qty,jasa_door_tarif)
SELECT tt.id,'DMY-INC-BTU01-001',m.id,'GA-DMY3','Pengirim [DUMMY]',tt.konsumen_id,'GENERAL',2,20,1,5000,1,30000
FROM tt_incoming tt JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE tt.no_tt='TTI-DMY-BTU01-001'
AND NOT EXISTS (SELECT 1 FROM tt_incoming_smu x WHERE x.no_smu='DMY-INC-BTU01-001');
INSERT INTO checklist_incoming (port_id,tanggal,no_smu,maskapai_id,flight,konsumen_id,kota_asal_id,penerima_nama,jenis_cargo,jml_koli_manifest,jml_koli_fisik,jml_kg_manifest,jml_kg_fisik,tt_incoming_id)
SELECT p.id,CURDATE(),'DMY-INC-BTU01-001',m.id,'GA-DMY3',tt.konsumen_id,ka.id,'Penerima Batu [DUMMY]','GENERAL',2,2,20,20,tt.id
FROM port p JOIN maskapai m ON m.kode='MP-DMY-BTU01' JOIN kota ka ON ka.kode='SUB'
JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-BTU01-001' WHERE p.inisial='BTU01'
AND NOT EXISTS (SELECT 1 FROM checklist_incoming x WHERE x.no_smu='DMY-INC-BTU01-001' AND x.port_id=p.id);
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,week,konsumen_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-BTU01-001',p.id,c.id,'PIUTANG_OUTGOING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),WEEK(CURDATE(),1),k.id,'INV-DMY-BTU01-001',250000,27500,0,277500,100000
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' WHERE p.inisial='BTU01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,konsumen_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-BTU01-002',p.id,c.id,'PIUTANG_WH_INCOMING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),k.id,'INV-DMY-BTU01-002',35000,3850,0,38850,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' WHERE p.inisial='BTU01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,maskapai_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-BTU01-003',p.id,c.id,'HUTANG_MASKAPAI',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),m.id,'INV-MP-DMY-BTU01',160000,0,0,160000,160000
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,vendor_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-BTU01-004',p.id,c.id,'HUTANG_VENDOR',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),v.id,'INV-VD-DMY-BTU01',100000,0,0,100000,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN vendor v ON v.kode='VD-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO penagihan (no_penagihan,port_id,company_id,jenis,tgl_penagihan,periode_dari,periode_sampai,maskapai_id,no_invoice,sub_total,ppn,pph,total,total_terbayar)
SELECT 'TG-DMY-BTU01-005',p.id,c.id,'HUTANG_LOADING',CURDATE(),DATE_FORMAT(CURDATE(),'%Y-%m-01'),LAST_DAY(CURDATE()),m.id,'INV-LD-DMY-BTU01',60000,0,0,60000,0
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN maskapai m ON m.kode='MP-DMY-BTU01' WHERE p.inisial='BTU01';
INSERT INTO penagihan_detail (penagihan_id,tt_outgoing_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih,checklist_ra)
SELECT h.id,tt.id,tt.no_smu,CURDATE(),tt.maskapai_id,tt.kota_asal_id,tt.kota_tujuan_id,2,20,10000,250000,0,250000,27500,277500,1,'SUDAH'
FROM penagihan h JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-BTU01-001' WHERE h.no_penagihan='TG-DMY-BTU01-001'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu=tt.no_smu);
INSERT INTO penagihan_detail (penagihan_id,tt_incoming_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,tt.id,'DMY-INC-BTU01-001',CURDATE(),m.id,ka.id,kt.id,2,20,1000,35000,0,35000,3850,38850,1
FROM penagihan h JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-BTU01-001'
JOIN maskapai m ON m.kode='MP-DMY-BTU01' JOIN kota ka ON ka.kode='SUB' JOIN kota kt ON kt.kode='MLG'
WHERE h.no_penagihan='TG-DMY-BTU01-002'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-INC-BTU01-001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-BTU01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,8000,160000,0,160000,0,160000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-BTU01'
JOIN kota ka ON ka.kode='MLG' JOIN kota kt ON kt.kode='SUB'
WHERE h.no_penagihan='TG-DMY-BTU01-003'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-BTU01-0001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-BTU01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,5000,100000,0,100000,0,100000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-BTU01'
JOIN kota ka ON ka.kode='MLG' JOIN kota kt ON kt.kode='SUB'
WHERE h.no_penagihan='TG-DMY-BTU01-004'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-BTU01-0001');
INSERT INTO penagihan_detail (penagihan_id,no_smu,tgl_smu,maskapai_id,kota_asal_id,kota_tujuan_id,jml_koli,jml_kg,harga_per_kg,sub_total,diskon,total_jasa,ppn,nilai,is_ditagih)
SELECT h.id,'DMY-BTU01-0001',CURDATE(),m.id,ka.id,kt.id,2,20,3000,60000,0,60000,0,60000,1
FROM penagihan h JOIN maskapai m ON m.kode='MP-DMY-BTU01'
JOIN kota ka ON ka.kode='MLG' JOIN kota kt ON kt.kode='SUB'
WHERE h.no_penagihan='TG-DMY-BTU01-005'
AND NOT EXISTS (SELECT 1 FROM penagihan_detail x WHERE x.penagihan_id=h.id AND x.no_smu='DMY-BTU01-0001');
INSERT IGNORE INTO penagihan_detail_biaya (penagihan_detail_id,komponen,qty,tarif,persen,nilai)
SELECT d.id,x.komponen,x.qty,x.tarif,0,x.nilai FROM penagihan_detail d
JOIN penagihan h ON h.id=d.penagihan_id
JOIN (SELECT 'SMU' komponen,20 qty,10000 tarif,200000 nilai
      UNION ALL SELECT 'JASA',20,2500,50000) x
WHERE h.no_penagihan='TG-DMY-BTU01-001';
INSERT IGNORE INTO penagihan_koreksi (no_koreksi,penagihan_id,port_id,tgl_koreksi,nilai_semula,nilai_koreksi,selisih,alasan)
SELECT 'KR-DMY-BTU01-001',h.id,h.port_id,CURDATE(),277500,267500,-10000,'Koreksi dummy BTU01: potongan biaya'
FROM penagihan h WHERE h.no_penagihan='TG-DMY-BTU01-001';
INSERT INTO penagihan_koreksi_detail (koreksi_id,penagihan_detail_id,no_smu,nilai_semula,nilai_koreksi,keterangan)
SELECT kr.id,d.id,d.no_smu,277500,267500,'Detail koreksi dummy BTU01'
FROM penagihan_koreksi kr JOIN penagihan_detail d ON d.penagihan_id=kr.penagihan_id
WHERE kr.no_koreksi='KR-DMY-BTU01-001'
AND NOT EXISTS (SELECT 1 FROM penagihan_koreksi_detail x WHERE x.koreksi_id=kr.id);
INSERT IGNORE INTO pembayaran (no_pembayaran,port_id,jenis,tgl_pembayaran,konsumen_id,cara_pembayaran,akun_id,total,total_penyesuaian,diskon,grand_total,total_sisa)
SELECT 'BY-DMY-BTU01-001',p.id,'PIUTANG',CURDATE(),k.id,'TRANSFER',a.id,100000,0,0,100000,177500
FROM port p JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT IGNORE INTO pembayaran (no_pembayaran,port_id,jenis,tgl_pembayaran,maskapai_id,cara_pembayaran,akun_id,total,total_penyesuaian,diskon,grand_total,total_sisa)
SELECT 'BY-DMY-BTU01-002',p.id,'HUTANG',CURDATE(),m.id,'TRANSFER',a.id,160000,0,0,160000,0
FROM port p JOIN maskapai m ON m.kode='MP-DMY-BTU01' JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT INTO pembayaran_detail (pembayaran_id,penagihan_id,penagihan_detail_id,nilai_penagihan,nilai_pembayaran,penyesuaian,terbayar,sisa)
SELECT b.id,h.id,d.id,h.total,b.total,0,b.total,h.total-b.total
FROM pembayaran b JOIN penagihan h ON h.no_penagihan='TG-DMY-BTU01-001'
LEFT JOIN penagihan_detail d ON d.penagihan_id=h.id
WHERE b.no_pembayaran='BY-DMY-BTU01-001'
AND NOT EXISTS (SELECT 1 FROM pembayaran_detail x WHERE x.pembayaran_id=b.id);
INSERT INTO pembayaran_detail (pembayaran_id,penagihan_id,penagihan_detail_id,nilai_penagihan,nilai_pembayaran,penyesuaian,terbayar,sisa)
SELECT b.id,h.id,d.id,h.total,b.total,0,b.total,0
FROM pembayaran b JOIN penagihan h ON h.no_penagihan='TG-DMY-BTU01-003'
LEFT JOIN penagihan_detail d ON d.penagihan_id=h.id
WHERE b.no_pembayaran='BY-DMY-BTU01-002'
AND NOT EXISTS (SELECT 1 FROM pembayaran_detail x WHERE x.pembayaran_id=b.id);
INSERT INTO pembayaran_rincian (pembayaran_id,cara_pembayaran,akun_id,no_cek_giro,tgl_jatuh_tempo,nilai,keterangan)
SELECT id,'TRANSFER',akun_id,NULL,NULL,grand_total,'Transfer dummy BTU01' FROM pembayaran
WHERE no_pembayaran IN ('BY-DMY-BTU01-001','BY-DMY-BTU01-002')
AND NOT EXISTS (SELECT 1 FROM pembayaran_rincian x WHERE x.pembayaran_id=pembayaran.id);
INSERT IGNORE INTO pembayaran_tunai (no_nota,port_id,tgl_nota,konsumen_id,cara_pembayaran,penerima_pengirim,akun_id,total)
SELECT 'NT-DMY-BTU01-001',p.id,CURDATE(),k.id,'TUNAI','Kasir Batu [DUMMY]',a.id,50000
FROM port p JOIN konsumen k ON k.kode='KS-DMY-BTU01-002' JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='BTU01';
INSERT INTO pembayaran_tunai_detail (pembayaran_tunai_id,arah,tt_outgoing_id,jml_koli,jml_kg,jml_biaya)
SELECT t.id,'OUT',tt.id,1,10,50000 FROM pembayaran_tunai t
JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-BTU01-002' WHERE t.no_nota='NT-DMY-BTU01-001'
AND NOT EXISTS (SELECT 1 FROM pembayaran_tunai_detail x WHERE x.pembayaran_tunai_id=t.id);
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,konsumen_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-BTU01-001',p.id,'KONSUMEN','DEPOSIT',CURDATE(),k.id,2000000,a.id,0,'Setor deposit konsumen dummy BTU01; sisa sesudah pemakaian 1500000'
FROM port p JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,konsumen_id,jumlah,akun_id,ref_no_smu,tt_outgoing_id,is_pending,keterangan)
SELECT 'DP-DMY-BTU01-002',p.id,'KONSUMEN','PEMAKAIAN_OUTGOING',CURDATE(),k.id,500000,a.id,tt.no_smu,tt.id,0,'Pemakaian deposit konsumen dummy BTU01'
FROM port p JOIN konsumen k ON k.kode='KS-DMY-BTU01-001' JOIN akun a ON a.no_akun='1.1.02.03'
JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-BTU01-001' WHERE p.inisial='BTU01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,maskapai_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-BTU01-003',p.id,'MASKAPAI','DEPOSIT',CURDATE(),m.id,3000000,a.id,0,'Setor deposit maskapai dummy BTU01'
FROM port p JOIN maskapai m ON m.kode='MP-DMY-BTU01' JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-BTU01-004',p.id,'WAREHOUSE','DEPOSIT',CURDATE(),1000000,a.id,0,'Setor deposit warehouse dummy BTU01 (tanpa pihak)'
FROM port p JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT IGNORE INTO deposit (no_bukti,port_id,jenis,tipe,tgl_deposit,vendor_ra_id,jumlah,akun_id,is_pending,keterangan)
SELECT 'DP-DMY-BTU01-005',p.id,'RA','DEPOSIT',CURDATE(),v.id,750000,a.id,0,'Setor deposit RA dummy BTU01'
FROM port p JOIN vendor_ra v ON v.kode='VR-DMY-BTU01' JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT INTO checklist_maskapai (port_id,tgl_checklist,no_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,kota_tujuan_id,penerima_nama,jml_koli,jml_kg,harga_per_kg,biaya_kg,biaya_dok_smu,surcharge,ins_premi,ohc,thc,ppn,komisi,ppn_komisi,pph_komisi,nta,total,status,tgl_proses)
SELECT p.id,CURDATE(),tt.no_smu,tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,tt.kota_tujuan_id,'Penerima Batu [DUMMY]',2,20,8000,160000,25000,0,5000,3600,2000,0,4800,528,96,185000,185000,'SUDAH_PROSES',CURDATE()
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-BTU01-001' WHERE p.inisial='BTU01'
AND NOT EXISTS (SELECT 1 FROM checklist_maskapai x WHERE x.port_id=p.id AND x.no_smu=tt.no_smu);
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,vendor_ra_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'OUTGOING',CURDATE(),tt.no_smu,CURDATE(),tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,v.id,tt.kota_asal_id,tt.kota_tujuan_id,'Penerima Batu [DUMMY]',20,20,1000,20000,2,20,340,6800,15,541,8115,34915,0
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-BTU01-001' JOIN vendor_ra v ON v.kode='VR-DMY-BTU01'
WHERE p.inisial='BTU01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='OUTGOING' AND x.no_smu=tt.no_smu);
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_incoming_id,tgl_tt,maskapai_id,flight,konsumen_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'INCOMING',CURDATE(),'DMY-INC-BTU01-001',CURDATE(),tt.id,CURDATE(),m.id,'GA-DMY3',tt.konsumen_id,ka.id,kt.id,'Penerima Batu [DUMMY]',20,20,1000,20000,2,20,340,6800,20,576,11520,38320,0
FROM port p JOIN tt_incoming tt ON tt.no_tt='TTI-DMY-BTU01-001' JOIN maskapai m ON m.kode='MP-DMY-BTU01'
JOIN kota ka ON ka.kode='SUB' JOIN kota kt ON kt.kode='MLG'
WHERE p.inisial='BTU01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='INCOMING' AND x.no_smu='DMY-INC-BTU01-001');
INSERT INTO checklist_do (port_id,jenis,tgl_checklist,no_smu,tgl_smu,tt_outgoing_id,tgl_tt,maskapai_id,flight,konsumen_id,vendor_ra_id,kota_asal_id,kota_tujuan_id,penerima_nama,berat_kg,berat_tt_kg,tarif_per_kg,biaya,jml_koli,handling_kg,handling_tarif,handling_charge,pjkp2u_qty,pjkp2u_tarif,pjkp2u_biaya,total_biaya,is_pending)
SELECT p.id,'RA',CURDATE(),tt.no_smu,CURDATE(),tt.id,CURDATE(),tt.maskapai_id,tt.flight,tt.konsumen_id,v.id,tt.kota_asal_id,tt.kota_tujuan_id,'Penerima Batu [DUMMY]',20,20,1000,20000,2,20,340,6800,15,541,8115,34915,0
FROM port p JOIN tt_outgoing tt ON tt.no_tt='TT-DMY-BTU01-001' JOIN vendor_ra v ON v.kode='VR-DMY-BTU01'
WHERE p.inisial='BTU01' AND NOT EXISTS (SELECT 1 FROM checklist_do x WHERE x.port_id=p.id AND x.jenis='RA' AND x.no_smu=tt.no_smu);
INSERT IGNORE INTO periode_akuntansi (port_id,tahun,bulan,status)
SELECT id,YEAR(CURDATE()),MONTH(CURDATE()),'OPEN' FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO periode_akuntansi (port_id,tahun,bulan,status,closed_at)
SELECT id,YEAR(DATE_SUB(CURDATE(),INTERVAL 1 MONTH)),MONTH(DATE_SUB(CURDATE(),INTERVAL 1 MONTH)),'CLOSED',NOW()
FROM port WHERE inisial='BTU01';
INSERT IGNORE INTO akun_saldo_awal (akun_id,port_id,tahun,tanggal,debit,kredit)
SELECT a.id,p.id,YEAR(CURDATE()),DATE_FORMAT(CURDATE(),'%Y-01-01'),d.debit,d.kredit
FROM port p JOIN (SELECT '1.1.01.01' akun,5000000 debit,0 kredit
 UNION ALL SELECT '1.1.02.03',10000000,0
 UNION ALL SELECT '1.1.03.01',2000000,0
 UNION ALL SELECT '3.1.01.01',0,17000000) d
JOIN akun a ON a.no_akun=d.akun WHERE p.inisial='BTU01';
INSERT IGNORE INTO default_akun_kas_bank (port_id,jenis,akun_id,urutan)
SELECT p.id,'KAS',a.id,1 FROM port p JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO default_akun_kas_bank (port_id,jenis,akun_id,urutan)
SELECT p.id,'BANK',a.id,1 FROM port p JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT IGNORE INTO default_akun (port_id,kode_setting,akun_id)
SELECT p.id,d.kode_setting,a.id FROM port p
JOIN (SELECT 'PIUTANG_UMUM' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'PIUTANG_TITIPAN_SMU' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'PIUTANG_WH_OUTGOING' kode_setting,'1.1.03.05' akun UNION ALL SELECT 'PIUTANG_WH_INCOMING' kode_setting,'1.1.03.05' akun UNION ALL SELECT 'UM_WAREHOUSE' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_WH_INCOMING' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_WH_OUTGOING' kode_setting,'1.1.03.03' akun UNION ALL SELECT 'UM_MASKAPAI' kode_setting,'1.1.03.02' akun UNION ALL SELECT 'UM_RA_OUTGOING' kode_setting,'1.1.03.04' akun UNION ALL SELECT 'UM_PPH23_MASKAPAI' kode_setting,'1.1.03.02' akun UNION ALL SELECT 'UM_PPH23_KONSUMEN' kode_setting,'1.1.03.01' akun UNION ALL SELECT 'HUTANG_VENDOR' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_SMU_DOKUMEN' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_WAREHOUSE' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_WH_DOKUMEN' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_RA' kode_setting,'2.1.01.03' akun UNION ALL SELECT 'HUTANG_VOID_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_LAIN' kode_setting,'2.1.01.02' akun UNION ALL SELECT 'HUTANG_PPN_SMU' kode_setting,'2.1.01.04' akun UNION ALL SELECT 'HUTANG_KOREKSI_SMU' kode_setting,'2.1.01.01' akun UNION ALL SELECT 'HUTANG_PPN_TT' kode_setting,'2.1.01.04' akun UNION ALL SELECT 'KOMISI_SMU' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_WH_OUTGOING' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_WH_INCOMING' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_VOID_SMU' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_VENDOR' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'KOMISI_LAIN' kode_setting,'4.1.01.04' akun UNION ALL SELECT 'PENDAPATAN_LAIN' kode_setting,'4.1.01.04' akun UNION ALL SELECT 'BEBAN_LAIN' kode_setting,'5.1.01.05' akun UNION ALL SELECT 'BEBAN_SMU' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'BEBAN_WAREHOUSE' kode_setting,'5.1.01.02' akun UNION ALL SELECT 'BEBAN_RA' kode_setting,'5.1.01.03' akun UNION ALL SELECT 'BEBAN_VENDOR' kode_setting,'5.1.01.04' akun UNION ALL SELECT 'BEBAN_PREMI_MASKAPAI' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'INSENTIF_MASKAPAI' kode_setting,'4.1.01.03' akun UNION ALL SELECT 'BEBAN_OHC' kode_setting,'5.1.01.01' akun UNION ALL SELECT 'BEBAN_IHC' kode_setting,'5.1.01.02' akun UNION ALL SELECT 'PENDAPATAN_OUTGOING' kode_setting,'4.1.01.01' akun UNION ALL SELECT 'PENDAPATAN_INCOMING' kode_setting,'4.1.01.02' akun) d JOIN akun a ON a.no_akun=d.akun WHERE p.inisial='BTU01';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,catatan,source_type)
SELECT 'JR-DMY-BTU01-UMUM',p.id,c.id,'UMUM',CURDATE(),'Piutang outgoing dummy BTU01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' WHERE p.inisial='BTU01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,250000,0,'Piutang outgoing dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.03.01' WHERE j.no_jurnal='JR-DMY-BTU01-UMUM';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,250000,'Piutang outgoing dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='4.1.01.01' WHERE j.no_jurnal='JR-DMY-BTU01-UMUM';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,akun_kas_bank_id,arah,catatan,source_type)
SELECT 'JR-DMY-BTU01-KAS',p.id,c.id,'KAS',CURDATE(),a.id,'D','Terima tunai dummy BTU01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN akun a ON a.no_akun='1.1.01.01' WHERE p.inisial='BTU01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,50000,0,'Terima tunai dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.01.01' WHERE j.no_jurnal='JR-DMY-BTU01-KAS';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,50000,'Terima tunai dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='4.1.01.01' WHERE j.no_jurnal='JR-DMY-BTU01-KAS';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,akun_kas_bank_id,arah,catatan,source_type)
SELECT 'JR-DMY-BTU01-BANK',p.id,c.id,'BANK',CURDATE(),a.id,'D','Terima transfer piutang dummy BTU01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,100000,0,'Terima transfer piutang dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.02.03' WHERE j.no_jurnal='JR-DMY-BTU01-BANK';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,100000,'Terima transfer piutang dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='1.1.03.01' WHERE j.no_jurnal='JR-DMY-BTU01-BANK';
INSERT IGNORE INTO jurnal (no_jurnal,port_id,company_id,tipe,tgl_transaksi,catatan,source_type)
SELECT 'JR-DMY-BTU01-OTO',p.id,c.id,'OTOMATIS',CURDATE(),'Beban SMU otomatis dummy BTU01','DUMMY_SEED'
FROM port p JOIN company c ON c.kode='DUMMY-DMK' WHERE p.inisial='BTU01';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,1,a.id,j.port_id,j.tgl_transaksi,160000,0,'Beban SMU otomatis dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='5.1.01.01' WHERE j.no_jurnal='JR-DMY-BTU01-OTO';
INSERT IGNORE INTO jurnal_detail (jurnal_id,line_no,akun_id,port_id,tgl_transaksi,debit,kredit,deskripsi,reference)
SELECT j.id,2,a.id,j.port_id,j.tgl_transaksi,0,160000,'Beban SMU otomatis dummy BTU01',j.no_jurnal
FROM jurnal j JOIN akun a ON a.no_akun='2.1.01.01' WHERE j.no_jurnal='JR-DMY-BTU01-OTO';
INSERT IGNORE INTO rekonsiliasi_bank (port_id,akun_bank_id,tgl_rekonsiliasi,saldo_awal,total_debit,total_kredit,saldo_akhir,total_outstanding,jumlah_transaksi)
SELECT p.id,a.id,CURDATE(),10000000,100000,160000,9940000,0,2
FROM port p JOIN akun a ON a.no_akun='1.1.02.03' WHERE p.inisial='BTU01';
INSERT IGNORE INTO rekonsiliasi_bank_detail (rekonsiliasi_id,jurnal_detail_id,no_cek_giro,keterangan)
SELECT r.id,jd.id,NULL,'Baris bank dummy BTU01' FROM rekonsiliasi_bank r
JOIN port p ON p.id=r.port_id JOIN jurnal j ON j.no_jurnal='JR-DMY-BTU01-BANK'
JOIN jurnal_detail jd ON jd.jurnal_id=j.id AND jd.line_no=1
WHERE p.inisial='BTU01' AND r.tgl_rekonsiliasi=CURDATE();
INSERT IGNORE INTO shift_roster (employee_id,work_date,shift_id,is_libur)
SELECT e.id,CURDATE(),s.id,0 FROM employee e JOIN shift s ON s.kode='DUMMY-PAGI' WHERE e.nik='DUMMY-BTU01-002';
INSERT IGNORE INTO shift_roster (employee_id,work_date,shift_id,is_libur)
SELECT e.id,DATE_ADD(CURDATE(),INTERVAL 1 DAY),NULL,1 FROM employee e WHERE e.nik='DUMMY-BTU01-002';
INSERT IGNORE INTO attendance (employee_id,work_date,roster_id,shift_id,port_id,check_in_at,check_in_lat,check_in_lng,check_in_jarak_m,check_in_dalam_radius,check_out_at,check_out_lat,check_out_lng,check_out_jarak_m,check_out_dalam_radius,menit_telat,status,is_mock_location,is_rooted,device_info)
SELECT e.id,CURDATE(),r.id,s.id,p.id,CONCAT(CURDATE(),' 07:55:00'),-7.8671000,112.5239000,25,1,CONCAT(CURDATE(),' 17:05:00'),-7.8671000,112.5239000,30,1,0,'HADIR',0,0,'Perangkat dummy BTU01'
FROM employee e JOIN shift_roster r ON r.employee_id=e.id AND r.work_date=CURDATE()
JOIN shift s ON s.kode='DUMMY-PAGI' JOIN port p ON p.inisial='BTU01' WHERE e.nik='DUMMY-BTU01-002';
INSERT INTO approval_request (employee_id,tipe,tgl_dari,tgl_sampai,alasan,status,approver_id,approved_at,catatan_approver)
SELECT e.id,'IZIN',DATE_ADD(CURDATE(),INTERVAL 7 DAY),DATE_ADD(CURDATE(),INTERVAL 7 DAY),'Izin keperluan keluarga [DUMMY]','APPROVED',spv.id,NOW(),'Disetujui [DUMMY]'
FROM employee e JOIN employee spv ON spv.nik='DUMMY-BTU01-001' WHERE e.nik='DUMMY-BTU01-002'
AND NOT EXISTS (SELECT 1 FROM approval_request x WHERE x.employee_id=e.id AND x.alasan LIKE '%[DUMMY]%');

-- ---------- PJKP2U/CIS manual (hanya bila kolom migrasi sudah ada) ----------
-- TT 001 tiap cabang: berat dikenakan 20 kg, manual PJKP2U/CIS 15 kg.
SET @ada_kolom_pjkp2u := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='tt_outgoing' AND COLUMN_NAME='pjkp2u_cis_kg');
SET @sql_pjkp2u := IF(@ada_kolom_pjkp2u>0,
  'UPDATE tt_outgoing SET pjkp2u_cis_kg=15 WHERE no_tt LIKE ''TT-DMY-%-001'' AND pjkp2u_cis_kg IS NULL',
  'SELECT ''Kolom pjkp2u_cis_kg belum ada: lewati, seed tetap sah di skema asal'' AS catatan');
PREPARE stmt_pjkp2u FROM @sql_pjkp2u;
EXECUTE stmt_pjkp2u;
DEALLOCATE PREPARE stmt_pjkp2u;

-- Selesai. Jalankan cek-seed-dummy-3-cabang.sql untuk melihat jumlah
-- baris semua tabel dan contoh data per cabang.

-- =====================================================================
-- DMK ERP - FILE IMPOR DATABASE (MySQL 8.0+ / MariaDB 10.4+)
-- Isi: skema resmi dari atasan (dmk_schema.sql, apa adanya)
--      + tabel backend idempotency_keys + data awal (data_awal.sql).
-- Impor file ini saja sudah cukup (database dmk_erp dibuat otomatis).
-- =====================================================================
CREATE DATABASE IF NOT EXISTS dmk_erp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dmk_erp;

-- ============================================================
-- DMK SYSTEM - KERANGKA DATABASE (MySQL 8.0+)
-- Disusun dari screenshot DMK System v2.2.22.0
-- Status: rekonstruksi, belum diadu dengan DB lama
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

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

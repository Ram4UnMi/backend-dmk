-- =====================================================================
-- SEED CONTOH (kecil) untuk mencoba endpoint setelah impor skema baru
-- (dmk_schema.sql dari atasan). Nilai master diambil dari contoh nyata
-- di screenshot aplikasi DMK; sisanya contoh wajar.
-- Aman dijalankan sekali setelah dmk_erp_mysql.sql.
-- =====================================================================
USE dmk_erp;

-- Kota (id sekarang surrogate; kode tetap unik)
INSERT INTO kota (kode, nama) VALUES
 ('SUB','SURABAYA'), ('LOP','LOMBOK'), ('DPS','DENPASAR'), ('CGK','JAKARTA'),
 ('MLG','MALANG'), ('JOG','YOGYAKARTA'), ('BTH','BATAM'), ('UPG','MAKASSAR')
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Company & Area
INSERT INTO company (kode, nama) VALUES ('DMK','PT. Dian Mega Kurnia')
ON DUPLICATE KEY UPDATE nama = VALUES(nama);
INSERT INTO area (kota_id, kode, nama)
SELECT id, 'SUB-01', 'AREA SURABAYA' FROM kota WHERE kode = 'SUB'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Port (contoh nyata: SUB01 = DMK Juanda, kategori CENTER)
INSERT INTO port (kode, inisial, kategori, company_id, nama, kota_id)
SELECT 'PR00001', 'SUB01', 'CENTER', c.id, 'DMK Juanda', k.id
FROM company c, kota k WHERE c.kode = 'DMK' AND k.kode = 'SUB'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);
INSERT INTO port (kode, inisial, kategori, nama, kota_id)
SELECT 'PR00002', 'MLG01', 'CENTER', 'DMK Malang', id FROM kota WHERE kode = 'MLG'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Jenis Specific Cargo (contoh nyata dari aplikasi)
INSERT INTO jenis_specific_cargo (kode, nama) VALUES
 ('SC-001','LIVE ANIMAL'), ('SC-002','VALUABLE GOOD'), ('SC-003','PERISHABLE GOODS')
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Group Maskapai (brand murni, contoh nyata)
INSERT INTO group_maskapai (kode, nama, tipe_deposit, beli_dari_vendor, divisor_berat_volume) VALUES
 ('MG00001','LION AIR','TANPA_DEPOSIT',1,6000),
 ('MG00002','CITILINK','DEPOSIT_CHECKLIST',0,6000),
 ('MG00003','GARUDA INDONESIA','DEPOSIT_CHECKLIST',0,6000)
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Maskapai (kontekstual per port)
INSERT INTO maskapai (kode, port_id, group_maskapai_id, nama)
SELECT 'MP-001', p.id, g.id, 'CITILINK' FROM port p, group_maskapai g
WHERE p.inisial = 'SUB01' AND g.kode = 'MG00002'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);
INSERT INTO maskapai (kode, port_id, group_maskapai_id, nama)
SELECT 'MP-002', p.id, g.id, 'LION AIR' FROM port p, group_maskapai g
WHERE p.inisial = 'SUB01' AND g.kode = 'MG00001'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Akun / COA (sebagian kecil contoh nyata: 1.1.01.01 KAS BESAR)
-- tipe_akun angka 1-5 (1=Aset, 2=Kewajiban, 3=Ekuitas, 4=Pendapatan, 5=Beban);
-- normal_balance 'D'/'K'; statement 'B' (neraca) / 'I' (laba rugi) — sesuai CHECK di skema.
INSERT INTO akun (no_akun, nama, tipe_akun, normal_balance, statement) VALUES
 ('1.1.01.01','KAS BESAR',1,'D','B'),
 ('1.1.02.01','BANK BCA',1,'D','B'),
 ('5.1.01.14','INSENTIF MASKAPAI',5,'D','I')
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Konsumen & Vendor contoh
INSERT INTO konsumen (kode, port_id, nama, kota_id, telp, pakai_deposit, saldo_awal_deposit)
SELECT 'KS-0001', p.id, 'PT CONTOH SEJAHTERA', k.id, '031-000000', 1, 0
FROM port p, kota k WHERE p.inisial = 'SUB01' AND k.kode = 'SUB'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);
INSERT INTO vendor (kode, port_id, nama, kota_id)
SELECT 'VD-S001', p.id, 'PT VENDOR CONTOH', k.id
FROM port p, kota k WHERE p.inisial = 'SUB01' AND k.kode = 'SUB'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);
INSERT INTO vendor_ra (kode, port_id, nama, kota_id)
SELECT 'VR-S001', p.id, 'RA CONTOH SURABAYA', k.id
FROM port p, kota k WHERE p.inisial = 'SUB01' AND k.kode = 'SUB'
ON DUPLICATE KEY UPDATE nama = VALUES(nama);

-- Satu dokumen TT Outgoing contoh (format nomor nyata: SUB01/2026/2014348)
INSERT INTO tt_outgoing (no_tt, port_id, tgl_outgoing, maskapai_id, no_smu, flight,
                         jenis_cargo, kota_asal_id, kota_tujuan_id,
                         pengirim_nama, penerima_nama, total_koli, berat_dikenakan_kg, grand_total)
SELECT 'SUB01/2026/2014348', p.id, '2026-11-20', m.id, '888 1493 4312', 'QG642',
       'GENERAL', ka.id, kt.id, 'Pengirim Contoh', 'Penerima Contoh', 2, 6, 1466423.96
FROM port p
JOIN maskapai m ON m.kode = 'MP-001'
JOIN kota ka ON ka.kode = 'SUB'
JOIN kota kt ON kt.kode = 'LOP'
WHERE p.inisial = 'SUB01'
ON DUPLICATE KEY UPDATE no_smu = VALUES(no_smu);

-- Dua mutasi deposit contoh (deposit awal + satu pemakaian)
INSERT INTO deposit (no_bukti, port_id, jenis, tipe, tgl_deposit, maskapai_id, jumlah, akun_id)
SELECT 'SUB01/26/DMP/00001', p.id, 'MASKAPAI', 'DEPOSIT', '2026-11-20', m.id, 5000000, a.id
FROM port p, maskapai m, akun a
WHERE p.inisial = 'SUB01' AND m.kode = 'MP-001' AND a.no_akun = '1.1.01.01'
ON DUPLICATE KEY UPDATE jumlah = VALUES(jumlah);
INSERT INTO deposit (no_bukti, port_id, jenis, tipe, tgl_deposit, maskapai_id, jumlah, ref_no_smu, is_pending)
SELECT '888 1493 4312', p.id, 'MASKAPAI', 'PEMAKAIAN_OUTGOING', '2026-11-20', m.id, 1200000, '888 1493 4312', 0
FROM port p, maskapai m
WHERE p.inisial = 'SUB01' AND m.kode = 'MP-001'
ON DUPLICATE KEY UPDATE jumlah = VALUES(jumlah);

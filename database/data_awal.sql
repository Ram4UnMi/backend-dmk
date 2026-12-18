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

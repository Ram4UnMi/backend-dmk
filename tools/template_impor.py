import hashlib
import json
import re
import sys
from datetime import date
from pathlib import Path

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parent.parent
RESOURCES_JS = (ROOT / "src/config/resources.js").read_text(encoding="utf-8")
RES = {r["table"]: r for r in json.loads(re.search(r"module\.exports = (.*);\s*$", RESOURCES_JS, re.S).group(1))}
SKEMA = (ROOT / "database/dmk_schema.sql").read_text(encoding="utf-8")
VERSI = f"{date.today().isoformat()} · {hashlib.sha256(RESOURCES_JS.encode()).hexdigest()[:8]}"
BARIS = 5000

YA_TIDAK = {1: "Ya", 0: "Tidak"}
KONTAK = [
    ("telp", "Telp", {}), ("fax", "Fax", {}), ("kontak_person", "Kontak Person", {}),
    ("email", "E-mail", {"contoh": "nama@contoh.test"}), ("no_hp1", "No. HP 1", {}), ("no_hp2", "No. HP 2", {}),
]
KOTA_TEKS = ("kota", "Kota", {"contoh": "Surabaya", "ket": "teks bebas seperti di desktop, bukan kode rute"})
PORT_REF = ("port_id", "Port Center", {"ref": ("Port", "Inisial"), "contoh": "SUB01", "ket": "isi Inisial port"})
MASKAPAI_REF = ("maskapai_id", "Kode Maskapai", {"ref": ("Maskapai", "Kode"), "contoh": "MP-001"})
KODE_LAMA = {"wajib": True, "ket": "kode lama dari desktop — dipakai apa adanya, tidak dibuat ulang saat impor"}

SHEETS = [
    ("Kota", "kota", [
        ("kode", "Kode Kota", {"contoh": "AAP1", "ket": "kode rute, bukan kota administratif"}),
        ("nama", "Nama Kota", {"contoh": "SAMARINDA"}),
        ("mail_to", "Mail To", {"contoh": "cabang@contoh.test"}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Port", "port", [
        ("kode", "Kode", {**KODE_LAMA, "contoh": "PR00001"}),
        ("inisial", "Inisial", {"contoh": "SUB01"}),
        ("kategori", "Kategori", {"pilihan": {"CENTER": "Port Center", "AGENT": "Port Agent"}}),
        ("head_office_id", "Head Office", {"ref": ("Port", "Inisial"), "contoh": "SUB01",
                                           "ket": "Inisial port induk. Wajib untuk Port Agent dan harus Port Center"}),
        ("nama", "Nama", {"contoh": "DMK Juanda"}),
        ("alamat", "Alamat", {}), KOTA_TEKS, *KONTAK,
        ("zona_waktu", "Zona Waktu", {"pilihan": {"Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT"}}),
        ("is_aktif", "Sts Aktif", {}),
    ]),
    ("Karyawan", "employee", [
        ("nik", "NIK", {"contoh": "K-0001", "ket": "nomor induk karyawan, unik"}),
        ("nama", "Nama", {"contoh": "Nama Karyawan"}),
        ("port_id", "Port", {"ref": ("Port", "Inisial"), "contoh": "SUB01"}),
        ("supervisor_id", "NIK Atasan", {"ref": ("Karyawan", "NIK"), "contoh": "K-0001"}),
        ("jabatan", "Jabatan", {"contoh": "Kasir"}),
        ("no_hp", "No. HP", {}), ("email", "E-mail", {"contoh": "nama@contoh.test"}),
        ("tgl_masuk", "Tanggal Masuk", {}), ("tgl_keluar", "Tanggal Keluar", {}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Area", "area", [
        ("kode", "Kode Area", {"contoh": "SUB-01"}),
        ("nama", "Nama Area", {"contoh": "JUANDA"}),
        ("kota_id", "Kode Kota", {"ref": ("Kota", "Kode Kota"), "contoh": "SUB", "ket": "kota rute tempat area berada"}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Jenis Specific Cargo", "jenis_specific_cargo", [
        ("kode", "Kode", {**KODE_LAMA, "contoh": "SC-001"}),
        ("nama", "Jenis Specific Cargo", {"contoh": "LIVE ANIMAL"}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Group Maskapai", "group_maskapai", [
        ("kode", "Kode", {**KODE_LAMA, "contoh": "MG00001"}),
        ("nama", "Nama Group", {"contoh": "LION AIR"}),
        ("format_smu", "Format SMU", {"contoh": "990 ____ ____", "ket": "garis bawah untuk digit yang diketik"}),
        ("tipe_deposit", "Tipe Deposit", {"pilihan": {
            "TANPA_DEPOSIT": "Tanpa Deposit", "DEPOSIT_CHECKLIST": "Deposit Checklist", "DEPOSIT_PENAGIHAN": "Deposit Penagihan"}}),
        ("beli_dari_vendor", "Beli dari Vendor", {}),
        ("ada_biaya_loading", "Ada Biaya Loading", {}),
        ("divisor_berat_volume", "Perhitungan Berat Volume", {"pilihan": {5000: "5000", 6000: "6000"}}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Maskapai", "maskapai", [
        ("kode", "Kode", {**KODE_LAMA, "contoh": "MP-001"}),
        PORT_REF,
        ("group_maskapai_id", "Kode Group", {"ref": ("Group Maskapai", "Kode"), "contoh": "MG00001"}),
        ("nama", "Nama Maskapai", {"contoh": "CITILINK (ONLINE BOOK) PROJECT"}),
        ("tampilan_report", "Tampilan Report", {"ket": "di desktop sama dengan nama group"}),
        ("format_smu", "Format No. SMU", {"contoh": "888 ____ ____", "ket": "kosong = ikut format group"}),
        ("fs_berat_minim_kg", "Fuel Surcharge - Berat Minim (Kg)", {}),
        ("pembulatan_berat_volume", "Pembulatan Berat Volume", {"pilihan": {
            "ROUND_UP": "Round Up", "ROUND_DOWN": "Round Down", "ROUND_HALF": "Round Half"}}),
        ("penghitungan_surcharge", "Penghitungan Surcharge", {"terlihat": ["Berdasarkan Jml Kg Terbesar"]}),
        ("berat_minim_kg", "Berat Minim Normal (Kg)", {}),
        ("tipe_hitung_smu_per_kg", "Penghitungan Biaya SMU per Kg", {"pilihan": {
            1: "Tipe 1 (tanpa beda range kg)", 2: "Tipe 2 (range kg)", 3: "Tipe 3 (kelas A dan B)"}}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Maskapai - Ketentuan", "maskapai_ketentuan", [
        MASKAPAI_REF,
        ("jenis", "Jenis", {"pilihan": {"DIRECT": "Direct", "TRANSIT": "Transit"},
                            "ket": "setiap maskapai wajib 2 baris: Direct dan Transit"}),
        ("max_koli_per_smu", "Jml. Max Koli per SMU", {"ket": "0 = tanpa batas"}),
        ("berat_max_per_smu_kg", "Berat Max. per SMU (Kg)", {"ket": "0 = tanpa batas"}),
        ("berat_max_per_koli_kg", "Berat Max. per Koli (Kg)", {"ket": "0 = tanpa batas"}),
    ]),
    ("Maskapai - Berat Minim Khusus", "maskapai_berat_minim_khusus", [
        MASKAPAI_REF,
        ("kota_id", "Kode Kota Tujuan", {"ref": ("Kota", "Kode Kota"), "contoh": "AAP"}),
        ("berat_minim_kg", "Berat Minim (Kg)", {}),
    ]),
    ("Maskapai - Range Kg", "maskapai_range_kg", [
        MASKAPAI_REF,
        ("kode", "Kode Range", {"contoh": "+45"}),
        ("range_awal_kg", "Range Awal (Kg)", {"contoh": "45"}),
        ("range_akhir_kg", "Range Akhir (Kg)", {"contoh": "100",
                                                 "ket": "hanya untuk maskapai Tipe 2; rentang boleh bersentuhan, tidak boleh tumpang tindih"}),
    ]),
    ("Maskapai - Surcharge Specific", "maskapai_surcharge_specific", [
        MASKAPAI_REF,
        ("jenis_specific_cargo_id", "Kode Jenis Specific Cargo", {"ref": ("Jenis Specific Cargo", "Kode"), "contoh": "SC-001"}),
        ("surcharge_persen", "Surcharge (%)", {"contoh": "50"}),
    ]),
    ("Maskapai - Surcharge Heavy", "maskapai_surcharge_heavy", [
        MASKAPAI_REF,
        ("berat_min_kg", "Berat Min. (Kg)", {"contoh": "150"}),
        ("berat_max_kg", "Berat Max. (Kg)", {"contoh": "300",
                                             "ket": "rentang boleh bersentuhan, tidak boleh tumpang tindih"}),
        ("surcharge_persen", "Surcharge (%)", {"contoh": "25"}),
    ]),
    ("Konsumen", "konsumen", [
        ("kode", "Kode", {**KODE_LAMA, "contoh": "KS-A001"}),
        PORT_REF,
        ("nama", "Nama", {"contoh": "PT CONTOH JAYA", "ket": "boleh sama dengan konsumen lain (beda kode per jenis tagihan)"}),
        ("nama_tagihan", "Nama Tagihan", {"contoh": "PT CONTOH JAYA"}),
        ("alamat", "Alamat", {}), KOTA_TEKS, *KONTAK,
        ("tipe_konsumen", "Tipe Konsumen", {"terlihat": ["Umum (SMU Hrg Jual)"]}),
        ("kena_harga_minim_outgoing", "Kena Harga Minim Outgoing", {}),
        ("tampilan_tt_outgoing", "Tampilan TT Outgoing", {"terlihat": [
            "SMU, WH, & RA", "SMU", "Warehouse & RA", "Warehouse Saja", "RA Saja"], "daftar": True}),
        ("tampilan_biaya_dok_wh", "Tampilan Biaya Dok. WH", {"terlihat": ["Tampilkan Sendiri"]}),
        ("cetak_tt_incoming", "Cetak Tanda Terima Incoming", {}),
        ("cetak_tt_outgoing", "Cetak Tanda Terima Outgoing", {}),
        ("pisah_tt_oug_smu_wh", "Pisah TT Oug SMU & WH", {}),
        ("input_berat", "Input Berat", {"pilihan": {"RINCI": "Rinci", "GLOBAL": "Global"}}),
        ("batas_max_piutang", "Batas Max. Piutang (Rp)", {"ket": "0 = tanpa batas"}),
        ("ppn_kategori", "Persentase PPN", {"pilihan": {
            "TIDAK_ADA": "Tidak Ada", "BESARAN_TERTENTU": "1 / 1.1%", "UMUM": "10 / 11%"},
            "ket": "tarif sebenarnya ditentukan sistem menurut tanggal transaksi"}),
        ("perhitungan_ppn_outgoing", "Perhitungan PPN Outgoing", {"terlihat": ["Semua"]}),
        ("pph_handling_mode", "Pot. PPh Handling (2%)", {"pilihan": {"TIDAK_ADA": "Tidak Ada", "PERSEN_2": "2%", "MANUAL": "Manual"}}),
        ("perhitungan_pph_outgoing", "Perhitungan PPh Outgoing", {"terlihat": ["Jasa Saja"]}),
        ("update_ra_sesuai_vendor", "Update RA sesuai Vendor", {}),
        ("tampilkan_biaya_ra", "Tampilkan Biaya RA", {}),
        ("perhitungan_ppn_incoming", "Perhitungan PPN Incoming", {"terlihat": ["Jasa + Dok. Jasa"]}),
        ("potong_pph_incoming", "Potongan PPh Incoming", {"pilihan": {0: "Tidak Ada", 1: "2%"}}),
        ("tampilkan_handling_incoming", "Tampilkan Handling Charge Incoming", {}),
        ("disk_admin_wh_incoming", "Diskon Incoming - Biaya Admin Warehouse (Rp)", {}),
        ("disk_wh_per_kg_incoming", "Diskon Incoming - Biaya Warehouse per Kg (Rp)", {}),
        ("disk_smu_per_kg_persen", "Diskon Outgoing - Biaya SMU per Kg (%)", {}),
        ("disk_allin_per_kg", "Diskon Outgoing - Biaya All-In per Kg (Rp)", {}),
        ("disk_khusus_smu_persen", "Diskon Khusus - Biaya SMU per Kg (%)", {}),
        ("pakai_deposit", "Pakai Deposit", {"ket": "saldo awal deposit tidak diisi di template ini"}),
        ("handling_outgoing_persen", "Biaya Handling Outgoing (%)", {}),
        ("handling_outgoing_tampil", "Tampilkan Biaya Handling Outgoing", {}),
        ("pajak_id_tipe", "ID Pajak yang Digunakan", {}),
        ("pajak_id_nomor", "Nomor NPWP / KTP", {}),
        ("pajak_nama", "Nama (Pajak)", {}),
        ("pajak_alamat", "Alamat (Pajak)", {}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Konsumen - Diskon Maskapai", "konsumen_maskapai_diskon", [
        ("konsumen_id", "Kode Konsumen", {"ref": ("Konsumen", "Kode"), "contoh": "KS-A001"}),
        ("maskapai_id", "Kode Maskapai", {"ref": ("Maskapai", "Kode"), "contoh": "MP-001",
                                          "ket": "harus maskapai di port yang sama dengan konsumen"}),
        ("diskon_persen", "Disk. (%)", {"contoh": "5"}),
    ]),
    ("Vendor", "vendor", [
        ("kode", "Kode", {**KODE_LAMA, "contoh": "VD-C005"}),
        PORT_REF,
        ("nama", "Nama", {"contoh": "PT VENDOR CONTOH"}),
        ("alamat", "Alamat", {}), KOTA_TEKS, *KONTAK,
        ("ppn_kategori", "Persentase PPN", {"pilihan": {
            "TIDAK_ADA": "Tidak Ada", "BESARAN_TERTENTU": "1 / 1.1%", "UMUM": "10 / 11%"}}),
        ("is_aktif", "Aktif", {}),
    ]),
    ("Vendor RA", "vendor_ra", [
        ("kode", "Kode", {**KODE_LAMA, "contoh": "VR-S001"}),
        PORT_REF,
        ("nama", "Nama", {"contoh": "RA CONTOH"}),
        ("alamat", "Alamat", {}), KOTA_TEKS, *KONTAK,
        ("is_aktif", "Aktif", {}),
    ]),
    ("Kode Akun", "akun", [
        ("no_akun", "No. Akun", {"contoh": "1.1.01.01", "ket": "sub-akun wajib diawali No. Akun induk + titik"}),
        ("nama", "Nama Akun", {"contoh": "KAS BESAR"}),
        ("parent_id", "No. Akun Induk", {"ref": ("Kode Akun", "No. Akun"), "contoh": "1.1.01",
                                         "ket": "kosong untuk akun teratas (mis. 1.1)"}),
        ("tipe_akun", "Tipe Akun", {"wajib": False,
                                    "pilihan": {1: "1 - Aset", 2: "2 - Kewajiban", 3: "3 - Ekuitas", 4: "4 - Pendapatan", 5: "5 - Beban"},
                                    "ket": "wajib untuk akun teratas; sub-akun mengikuti induknya"}),
        ("is_aktif", "Aktif", {}),
    ]),
]

CARA_MASTER = [
    "1. Isi sheet berurutan dari kiri ke kanan; sheet yang dirujuk (Port, Kota, Group Maskapai, Maskapai, Konsumen) diisi lebih dulu.",
    "2. Satu baris = satu data. Jangan mengubah nama sheet, judul kolom, atau urutan kolom; jangan menambah kolom.",
    "3. Kolom berjudul merah dan bertanda * wajib diisi. Arahkan kursor ke judul kolom untuk melihat cara isi dan contoh.",
    "4. Rujukan ke data lain memakai kodenya (Inisial Port, Kode Kota, Kode Group, Kode Maskapai, Kode Konsumen, No. Akun), bukan nama.",
    "5. Kode lama dari desktop (KS-, VD-, VR-, PR, MG, MP-, SC-) dipakai apa adanya — jangan dibuat ulang.",
    "6. Angka diisi sebagai angka biasa tanpa titik ribuan dan tanpa Rp; persen 0–100; Ya/Tidak dipilih dari daftar.",
    "7. File yang sama boleh dikirim berulang kali; impor memperbarui data berdasarkan kodenya, tidak menggandakan.",
]
ATURAN_MASTER = [
    "• Maskapai: setiap maskapai wajib punya 2 baris di sheet Maskapai - Ketentuan (Direct dan Transit).",
    "• Range Kg hanya diisi untuk maskapai Tipe 2. Rentang Range Kg & Surcharge Heavy boleh bersentuhan (0–45, 45–100) tapi tidak boleh tumpang tindih.",
    "• Surcharge Heavy tidak punya kode: saat impor ulang, semua baris satu maskapai diganti dengan isi file.",
    "• Port Agent wajib punya Head Office berupa Port Center.",
    "• Diskon maskapai konsumen hanya untuk maskapai di port yang sama dengan konsumen.",
    "• Kode Akun: akun teratas (mis. 1.1) isi Tipe Akun tanpa induk; sub-akun isi No. Akun Induk dan nomornya diawali nomor induk.",
    "• Saldo awal (akun, deposit), dokumen, dan Rates tidak diisi di template ini.",
    "• Kolom yang di desktop berupa pilihan tetapi daftar lengkapnya belum kami ketahui (Tipe Konsumen, Tampilan, Perhitungan PPN/PPh, Penghitungan Surcharge): isi persis seperti di desktop.",
]


def rujuk(kolom, label, sheet, kunci, contoh, dari=None, ket=None):
    opsi = {"ref": (sheet, kunci), "luar": True, "contoh": contoh}
    if dari:
        opsi["dari"] = dari
    if ket:
        opsi["ket"] = ket
    return kolom, label, opsi


def r_port(dari=None):
    return rujuk("port_id", "Port Center", "Port", "Inisial", "SUB01", dari)


def r_kota_asal(dari=None):
    return rujuk("kota_asal_id", "Kode Kota Asal", "Kota", "Kode Kota", "SUB", dari)


def r_kota_tujuan():
    return rujuk("kota_id", "Kode Kota Tujuan", "Kota", "Kode Kota", "CGK")


def r_maskapai(dari=None, ket=None):
    return rujuk("maskapai_id", "Kode Maskapai", "Maskapai", "Kode", "MP-001", dari, ket)


def r_group(dari=None):
    return rujuk("group_maskapai_id", "Kode Group", "Group Maskapai", "Kode", "MG00001", dari)


def r_jenis(dari=None):
    return rujuk("jenis_specific_cargo_id", "Kode Jenis Specific Cargo", "Jenis Specific Cargo", "Kode", "SC-001", dari)


def r_konsumen(dari=None):
    return rujuk("konsumen_id", "Kode Konsumen", "Konsumen", "Kode", "KS-A001", dari)


def r_vendor(dari=None):
    return rujuk("vendor_id", "Kode Vendor", "Vendor", "Kode", "VD-C005", dari)


def r_vendor_ra(dari=None):
    return rujuk("vendor_ra_id", "Kode Vendor RA", "Vendor RA", "Kode", "VR-S001", dari)


PPN_SMU = {"TANPA_PPN": "Tanpa PPN", "TANPA_BIAYA_DOKUMEN": "Tanpa Biaya Dokumen", "TERMASUK_BIAYA_DOKUMEN": "Termasuk Biaya Dokumen"}
JENIS_CHARGE = {"CHC": "Cargo Handling Charge", "THC": "Transit Handling Charge", "MY": "MY"}
HJ, JK, RP, LD = ("rate_outgoing_wh_handling_jual", "rate_outgoing_wh_jual_khusus", "rate_ra_pokok", "rate_loading")
POKOK, JUAL, VEN = "rate_maskapai_pokok", "rate_maskapai_jual", "rate_maskapai_vendor"

SHEETS_RATES = [
    ("In WH", "rate_incoming_wh", [
        r_port(),
        ("pokok_biaya_admin", "Harga Pokok - Biaya Admin Warehouse", {}),
        ("pokok_per_kg", "Harga Pokok - Biaya Warehouse per Kg", {}),
        ("pakai_deposit", "Pakai Deposit", {}),
        ("pokok_biaya_print_smu", "Harga Pokok - Biaya Print SMU", {}),
        ("pokok_pjkp2u_per_kg", "Harga Pokok PJKP2U/AP - Biaya per Kg", {}),
        ("jual_biaya_admin", "Harga Jual - Biaya Admin Warehouse", {}),
        ("jual_per_kg", "Harga Jual - Biaya Warehouse (Rp)/Kg", {}),
        ("jual_tarif_berat_minim", "Harga Jual - Tarif Berat Minim (Rp)", {
            "ket": "jika diisi, Biaya Admin Warehouse tidak dihitung untuk total berat ≤ 10 kg"}),
    ]),
    ("In WH - Surcharge", "rate_incoming_wh_surcharge", [
        r_port(), r_jenis(), ("surcharge_persen", "Surcharge (%)", {"contoh": "10"}),
    ]),
    ("In WH - Handling", "rate_incoming_wh_handling", [
        r_port(), r_group(), ("handling_per_kg", "Handling Charge per Kg", {}),
    ]),
    ("Out WH", "rate_outgoing_wh", [
        r_port(),
        ("pokok_biaya_admin", "Harga Pokok WH / Jaster - Biaya Admin", {}),
        ("pokok_per_kg", "Harga Pokok WH / Jaster - Biaya per Kg", {}),
        ("pokok_void_dokumen", "Harga Pokok Void - Void Dokumen", {}),
        ("pokok_void_per_kg", "Harga Pokok Void - Void per Kg", {}),
        ("pokok_pjkp2u_per_kg", "Harga Pokok PJKP2U/AP - Biaya per Kg", {}),
        ("jual_umum_per_kg", "Harga Jual Umum - Biaya Warehouse per Kg", {"ket": "hanya untuk perhitungan Surcharge WH"}),
    ]),
    ("Out WH - Surcharge", "rate_outgoing_wh_surcharge", [
        r_port(), r_jenis(), ("surcharge_persen", "Surcharge (%)", {"contoh": "25"}),
    ]),
    ("Out WH - Handling Pokok", "rate_outgoing_wh_handling_pokok", [
        r_port(), r_group(), ("handling_per_kg", "Handling Charge per Kg", {}),
    ]),
    ("Out WH - Handling Jual", "rate_outgoing_wh_handling_jual", [
        r_port(), r_maskapai(), ("biaya_umum", "Biaya Handling Charge Umum (Rp)", {}),
    ]),
    ("Out WH - Handling Jual Kota", "rate_outgoing_wh_handling_jual_kota", [
        r_port(HJ), r_maskapai(HJ), r_kota_tujuan(), ("handling_per_kg", "Handling Charge per Kg", {}),
    ]),
    ("Out WH - Jual Khusus", "rate_outgoing_wh_jual_khusus", [
        r_port(), r_konsumen(), ("biaya_wh_per_kg", "Biaya WH per Kg", {}),
    ]),
    ("Out WH - Jual Khusus Admin", "rate_outgoing_wh_jual_khusus_admin", [
        r_port(JK), r_konsumen(JK), r_group(), ("biaya_admin", "WH Admin", {"ket": "biaya admin WH konsumen ini untuk group maskapai ini"}),
    ]),
    ("RA Pokok", "rate_ra_pokok", [
        r_port(), r_vendor_ra(),
        ("general_per_kg", "General Cargo - Harga Pokok per Kg", {}),
        ("heavy_per_kg", "Heavy Cargo - Harga Pokok per Kg", {}),
    ]),
    ("RA Pokok - Specific", "rate_ra_pokok_specific", [
        r_port(RP), r_vendor_ra(RP), r_jenis(), ("harga_pokok_per_kg", "Hrg Pokok per Kg", {}),
    ]),
    ("RA Jual", "rate_ra_jual", [
        r_port(),
        ("general_per_kg", "General Cargo - Harga Jual per Kg", {}),
        ("heavy_batas_kg", "Heavy Cargo - Untuk Berat yang Melebihi (Kg)", {"contoh": "10"}),
        ("heavy_per_kg", "Heavy Cargo - Harga Jual per Kg", {}),
    ]),
    ("RA Jual - Specific", "rate_ra_jual_specific", [
        r_port(), r_jenis(), ("harga_jual_per_kg", "Hrg Jual per Kg", {}),
    ]),
    ("Loading", "rate_loading", [
        r_port(), r_group(),
        ("general_per_kg", "General Cargo - Harga Pokok per Kg", {}),
        ("heavy_per_kg", "Heavy Cargo - Harga Pokok per Kg", {}),
    ]),
    ("Loading - Specific", "rate_loading_specific", [
        r_port(LD), r_group(LD), r_jenis(), ("harga_pokok_per_kg", "Hrg Pokok per Kg", {}),
    ]),
    ("Maskapai Pokok", POKOK, [
        r_port(), r_group(),
        ("harga_pokok_dok", "Harga Pokok Dok.", {}),
        ("potongan_persen", "Potongan dari Maskapai (%)", {}),
        ("ppn_smu_persen", "PPN SMU (%)", {}),
        ("ppn_komisi_persen", "PPN Komisi (%)", {}),
        ("pph_komisi_persen", "PPH Komisi (%)", {}),
        ("harga_pokok_void", "Harga Pokok Void", {}),
        ("ppn_smu_mode", "PPN SMU", {"pilihan": PPN_SMU}),
        ("fs_berat_minim_kg", "Fuel Surcharge - Berat Minim (Kg)", {}),
        ("fs_tarif_berat_minim", "Fuel Surcharge - Tarif Berat Minim", {}),
        ("fs_tarif_diatas_per_kg", "Fuel Surcharge - Tarif di atas Berat Minim /Kg", {}),
        ("dg_tarif_per_smu", "Dangerous Goods - Tarif per SMU", {}),
    ]),
    ("Maskapai Pokok - SMU per Kg", "rate_maskapai_pokok_kota", [
        r_port(POKOK), r_group(POKOK), r_kota_tujuan(), ("harga_pokok", "H.Pokok", {}),
    ]),
    ("Maskapai Pokok - Premi", "rate_maskapai_pokok_premi", [
        r_port(POKOK), r_group(POKOK),
        ("range_min", "Range Min. (Rp/Kg)", {}),
        ("range_max", "Range Max. (Rp/Kg)", {"ket": "rentang boleh bersentuhan, tidak boleh tumpang tindih"}),
        ("biaya", "Biaya (Rp)", {}),
    ]),
    ("Maskapai Pokok - Charge", "rate_maskapai_pokok_charge", [
        r_port(POKOK), r_group(POKOK),
        ("jenis", "Jenis", {"pilihan": JENIS_CHARGE, "ket": "paling banyak satu baris per jenis untuk setiap group"}),
        ("perhitungan_berat", "Perhitungan Berat", {"pilihan": {
            "TIDAK_ADA": "Tidak Ada", "BERAT_VOLUME": "Berat Volume (Seperti TT)", "BERAT_ACTUAL": "Berat Actual (Gross Weight)"}}),
        ("biaya_outgoing", "Outgoing (Rp)", {}),
        ("biaya_incoming", "Incoming (Rp)", {"ket": "hanya untuk Cargo Handling Charge"}),
        ("ada_ppn_smu", "PPN SMU", {"pilihan": {1: "Ada", 0: "Tidak Ada"}, "ket": "hanya untuk Transit Handling Charge dan MY"}),
    ]),
    ("Maskapai Pokok - Charge Kota", "rate_maskapai_pokok_charge_kota", [
        r_port(POKOK), r_group(POKOK),
        ("jenis", "Jenis", {"dari": "rate_maskapai_pokok_charge", "pilihan": JENIS_CHARGE,
                            "ket": "kota yang dikenakan Cargo / Transit Handling Charge; MY tidak punya daftar kota"}),
        r_kota_tujuan(),
    ]),
    ("Maskapai Pokok - Surcharge", "rate_maskapai_pokok_surcharge_kota", [
        r_port(POKOK), r_group(POKOK), r_jenis("rate_maskapai_pokok_surcharge"), r_kota_tujuan(),
        ("harga_minim", "H.Minim", {}),
        ("harga_normal", "H.Normal", {}),
    ]),
    ("Maskapai Jual", JUAL, [
        r_port(), r_kota_asal(), r_maskapai(),
        ("harga_pokok_dok", "Harga Pokok Dok.", {}),
        ("harga_jual_dok", "Harga Jual Dok.", {}),
        ("potongan_persen", "Potongan dari Maskapai (%)", {}),
        ("ppn_smu_persen", "PPN SMU (%)", {}),
        ("ppn_komisi_persen", "PPN Komisi (%)", {}),
        ("pph_komisi_persen", "PPH Komisi (%)", {}),
        ("harga_pokok_void", "Harga Pokok Void", {}),
        ("harga_jual_void", "Harga Jual Void", {}),
        ("ppn_smu_mode", "PPN Harga Pokok SMU", {"pilihan": PPN_SMU}),
        ("fs_pokok_tarif_minim", "Fuel Surcharge Harga Pokok - Tarif Berat Minim", {}),
        ("fs_pokok_tarif_diatas", "Fuel Surcharge Harga Pokok - Tarif di atas /Kg", {}),
        ("fs_jual_tarif_minim", "Fuel Surcharge Harga Jual - Tarif Berat Minim", {}),
        ("fs_jual_tarif_diatas", "Fuel Surcharge Harga Jual - Tarif di atas /Kg", {}),
    ]),
    ("Maskapai Jual - SMU per Kg", "rate_maskapai_jual_kota", [
        r_port(JUAL), r_kota_asal(JUAL), r_maskapai(JUAL), r_kota_tujuan(),
        rujuk("range_kg_id", "Kode Range", "Maskapai - Range Kg", "Kode Range", "+45",
              ket="hanya maskapai Tipe 2: kode range milik maskapai ini; Tipe 1 dan 3 kosong"),
        ("kelas", "Kelas", {"pilihan": {"A": "A", "B": "B"}, "ket": "hanya maskapai Tipe 3; Tipe 1 dan 2 kosong"}),
        ("harga_pokok", "H.Pokok", {}),
        ("harga_jual_allin", "H.Jual All-In", {}),
        ("harga_minimum", "H.Minimum", {}),
    ]),
    ("Maskapai Jual - Surcharge", "rate_maskapai_jual_surcharge", [
        r_port(JUAL), r_kota_asal(JUAL), r_maskapai(JUAL), r_jenis(), r_kota_tujuan(),
        ("harga_pokok_minim", "H.Pokok Minim", {}),
        ("harga_pokok_normal", "H.Pokok Normal", {}),
        ("harga_jual_minim", "H.Jual Minim", {}),
        ("harga_jual_normal", "H.Jual Normal", {}),
    ]),
    ("Maskapai Vendor", VEN, [
        r_port(), r_kota_asal(), r_vendor(),
        r_maskapai(ket="hanya maskapai yang group-nya Beli dari Vendor"),
        ("harga_pokok_dok", "Harga Pokok Dok.", {}),
        ("harga_pokok_void", "Harga Pokok Void", {}),
    ]),
    ("Maskapai Vendor - SMU per Kg", "rate_maskapai_vendor_kota", [
        r_port(VEN), r_kota_asal(VEN), r_vendor(VEN), r_maskapai(VEN), r_kota_tujuan(),
        ("harga_pokok", "H.Pokok", {}),
    ]),
]

CARA_RATES = [
    "1. Isi template master (template_impor_dmk.xlsx) lebih dulu: semua kode yang dirujuk di sini (Port, Kota, Group Maskapai, Maskapai, Range Kg, Konsumen, Vendor, Vendor RA, Jenis Specific Cargo) harus ada di sana.",
    "2. Satu sheet = satu tabel tarif di desktop; satu baris = satu data. Jangan mengubah nama sheet, judul kolom, atau urutan kolom; jangan menambah kolom.",
    "3. Kolom berjudul merah dan bertanda * wajib diisi. Arahkan kursor ke judul kolom untuk melihat cara isi dan contoh.",
    "4. Rujukan memakai kode, bukan nama. Kolom kode di file ini tidak punya daftar pilihan — ketik persis seperti di template master; kode diperiksa saat impor.",
    "5. Baris rincian mengulang kunci induknya (mis. Port Center + Kode Kota Asal + Kode Maskapai di setiap baris Maskapai Jual - SMU per Kg). Isi baris induknya di sheet induk; rincian tanpa induk ditolak saat impor.",
    "6. Angka diisi sebagai angka biasa tanpa titik ribuan dan tanpa Rp; tidak boleh negatif; persen 0–100.",
    "7. File yang sama boleh dikirim berulang kali; impor memperbarui data berdasarkan kuncinya, tidak menggandakan, dan tidak menghapus baris yang tidak ada di file (kecuali Premi).",
]
ATURAN_RATES = [
    "• Maskapai, konsumen, vendor, dan vendor RA yang dirujuk harus milik Port Center yang sama dengan baris tarif.",
    "• Maskapai Jual - SMU per Kg: Kode Range hanya untuk maskapai Tipe 2 (kode dari sheet Maskapai - Range Kg di template master, milik maskapai yang sama); Kelas hanya untuk Tipe 3; untuk Tipe 1 keduanya kosong.",
    "• Maskapai Pokok - SMU per Kg berlaku per group maskapai, tanpa range dan kelas.",
    "• Maskapai Pokok - Premi tidak punya kode: saat impor ulang, semua baris satu group diganti dengan isi file. Rentang boleh bersentuhan, tidak boleh tumpang tindih.",
    "• Maskapai Pokok - Charge: paling banyak 3 baris per group (Cargo Handling Charge, Transit Handling Charge, MY). Charge Kota = kota tujuan yang dikenakan; MY tanpa daftar kota.",
    "• Maskapai Pokok - Surcharge: cukup isi baris per kota; induk per jenis specific cargo dibuat otomatis.",
    "• Maskapai Vendor hanya untuk maskapai yang group-nya Beli dari Vendor.",
    "• Tidak diisi di template ini: Promo Outgoing Maskapai (tidak dipakai sejak 2014), Ambil/Kirim ke Door (kosong di desktop), dan kolom yang tidak punya isian di layar desktop (per koli Loading; % dan harga per kg Surcharge Maskapai Pokok).",
]

TIDAK_DI_TEMPLATE = {
    "port": {"company_id", "lat", "lng", "radius_m"},
    "employee": {"foto_path"},
    "konsumen": {"saldo_awal_deposit"},
    "akun": {"normal_balance", "statement", "level", "is_postable"},
    "rate_loading": {"general_per_koli", "heavy_per_koli"},
    "rate_loading_specific": {"harga_pokok_per_koli"},
    "rate_maskapai_pokok_kota": {"range_kg_id", "kelas"},
}
KOLOM_SISTEM = {"created_at", "updated_at", "created_by", "updated_by"}

TEMPLATE = {
    "master": ("TEMPLATE IMPOR DATA MASTER — DMK System (web)", SHEETS, CARA_MASTER, ATURAN_MASTER),
    "rates": ("TEMPLATE IMPOR RATES — DMK System (web)", SHEETS_RATES, CARA_RATES, ATURAN_RATES),
}


def kolom_skema(table, col):
    blok = re.search(rf"CREATE TABLE {table} \((.*?)\n\) ENGINE", SKEMA, re.S).group(1)
    baris = re.search(rf"^\s+{col}\s+(.*?),?$", blok, re.M).group(1)
    panjang = re.match(r"(?:VAR)?CHAR\((\d+)\)", baris)
    bawaan = re.search(r"DEFAULT\s+'?([^'\s,]+)'?", baris)
    return (int(panjang.group(1)) if panjang else None), (bawaan.group(1) if bawaan else None)


def label_sheet(sheets):
    return {s: {label for _, label, _ in cols} for s, _, cols in sheets}


def periksa_konfigurasi(sheets):
    lokal, master = label_sheet(sheets), label_sheet(SHEETS)
    for sheet, table, cols in sheets:
        assert len(sheet) <= 31, f"{sheet}: nama sheet Excel maks. 31 karakter"
        fields = {f["name"]: f for f in RES[table]["fields"]}
        induk = {o["dari"] for _, _, o in cols if "dari" in o}
        dipakai = {c for c, _, o in cols if "dari" not in o}
        assert dipakai <= set(fields), f"{sheet}: kolom tidak ada di skema {dipakai - set(fields)}"
        tertutup = {n for n, f in fields.items() if f.get("fk") in induk}
        wajib_ada = ({n for n, f in fields.items() if not f["auto"] and n not in KOLOM_SISTEM}
                     - TIDAK_DI_TEMPLATE.get(table, set()) - tertutup)
        assert wajib_ada <= dipakai, f"{sheet}: kolom skema belum ada di template {wajib_ada - dipakai}"
        for c, _, o in cols:
            f = next((x for x in RES[o.get("dari", table)]["fields"] if x["name"] == c), None)
            assert f, f"{sheet}.{c}: kolom tidak ada di {o.get('dari', table)}"
            if f.get("fk"):
                assert "ref" in o, f"{sheet}.{c}: kolom FK wajib punya ref"
            if f.get("enum") and "pilihan" in o:
                assert set(map(str, o["pilihan"])) == set(f["enum"]), f"{sheet}.{c}: label ENUM tidak sama dengan skema"
            if "ref" in o:
                tujuan, kolom_tujuan = o["ref"]
                ada = (master if o.get("luar") else lokal).get(tujuan, set())
                assert kolom_tujuan in ada, f"{sheet}.{c}: rujukan {tujuan} / {kolom_tujuan} tidak ada"


def spesifikasi(table, kolom, opsi):
    table = opsi.get("dari", table)
    f = next(x for x in RES[table]["fields"] if x["name"] == kolom)
    panjang, bawaan = kolom_skema(table, kolom)
    wajib = opsi.get("wajib", f["required"] and not f.get("server"))
    pilihan = opsi.get("pilihan") or ({n: n for n in f["enum"]} if f.get("enum") else None)
    if pilihan is None and f["type"] == "boolean":
        pilihan = YA_TIDAK
    if "ref" in opsi and opsi.get("luar"):
        isian = (f"kode dari template master, sheet {opsi['ref'][0]} (kolom {opsi['ref'][1]}) — "
                 "tanpa daftar pilihan, diperiksa saat impor")
    elif "ref" in opsi:
        isian = f"kode dari sheet {opsi['ref'][0]} (kolom {opsi['ref'][1]})"
    elif pilihan:
        isian = "pilih: " + " | ".join(pilihan.values())
    elif f["type"] == "decimal":
        isian = "angka 0–100" if kolom.endswith("_persen") else "angka ≥ 0 (tanpa titik ribuan, tanpa Rp)"
    elif f["type"] == "integer":
        isian = "bilangan bulat ≥ 0"
    elif f["type"] == "date":
        isian = "tanggal dd/mm/yyyy"
    else:
        isian = f"teks, maks {panjang} karakter" if panjang else "teks"
    if "terlihat" in opsi:
        isian = "teks, isi persis seperti di desktop"
    if bawaan is not None and not wajib:
        label_bawaan = (pilihan or {}).get(int(bawaan) if bawaan.isdigit() else bawaan, bawaan)
        isian += f" · kosong = {label_bawaan}"
    ket = opsi.get("ket", "")
    if "terlihat" in opsi:
        ket = (ket + " · " if ket else "") + "nilai yang terlihat di desktop: " + " · ".join(opsi["terlihat"])
    contoh = opsi.get("contoh") or (next(iter(pilihan.values())) if pilihan else "")
    return {"f": f, "wajib": wajib, "pilihan": pilihan, "panjang": panjang, "isian": isian, "ket": ket, "contoh": contoh}


JUDUL = Font(bold=True, color="FFFFFF")
ISI_JUDUL = PatternFill("solid", fgColor="1F4E78")
ISI_WAJIB = PatternFill("solid", fgColor="C00000")


def validasi(ws, sqref, **kw):
    dv = DataValidation(allow_blank=True, showErrorMessage=True, **kw)
    dv.add(sqref)
    ws.add_data_validation(dv)


def bangun(keluaran, jenis="master"):
    judul, sheets, cara, aturan = TEMPLATE[jenis]
    periksa_konfigurasi(sheets)
    wb = Workbook()
    petunjuk = wb.active
    petunjuk.title = "Petunjuk"
    daftar = wb.create_sheet("Daftar")
    daftar.sheet_state = "hidden"
    letak_kolom = {}
    for sheet, table, cols in sheets:
        for i, (_, label, _) in enumerate(cols, start=1):
            letak_kolom[(sheet, label)] = get_column_letter(i)

    kamus = []
    n_daftar = 0
    for sheet, table, cols in sheets:
        ws = wb.create_sheet(sheet)
        ws.freeze_panes = "A2"
        for i, (kolom, label, opsi) in enumerate(cols, start=1):
            s = spesifikasi(table, kolom, opsi)
            huruf = get_column_letter(i)
            rentang = f"{huruf}2:{huruf}{BARIS}"
            sel = ws.cell(row=1, column=i, value=label + (" *" if s["wajib"] else ""))
            sel.font = JUDUL
            sel.fill = ISI_WAJIB if s["wajib"] else ISI_JUDUL
            sel.alignment = Alignment(wrap_text=True, vertical="top")
            catatan = "\n".join(x for x in [("WAJIB" if s["wajib"] else "Opsional") + " · " + s["isian"], s["ket"],
                                            f"Contoh: {s['contoh']}" if s["contoh"] else ""] if x)
            sel.comment = Comment(catatan, "DMK", width=320, height=140)
            ws.column_dimensions[huruf].width = max(14, min(40, len(label) + 4))
            jenis = s["f"]["type"]
            if "ref" in opsi:
                if not opsi.get("luar"):
                    tujuan, kolom_tujuan = opsi["ref"]
                    h = letak_kolom[(tujuan, kolom_tujuan)]
                    validasi(ws, rentang, type="list", formula1=f"='{tujuan}'!${h}$2:${h}${BARIS}",
                             errorStyle="warning", error=f"Isi dengan kode yang ada di sheet {tujuan}.")
            elif s["pilihan"] or opsi.get("daftar"):
                nilai = list(s["pilihan"].values()) if s["pilihan"] else opsi["terlihat"]
                n_daftar += 1
                kd = get_column_letter(n_daftar)
                daftar[f"{kd}1"] = f"{sheet}.{label}"
                for r, v in enumerate(nilai, start=2):
                    daftar[f"{kd}{r}"] = int(v) if v.isdigit() else v
                validasi(ws, rentang, type="list", formula1=f"=Daftar!${kd}$2:${kd}${len(nilai) + 1}",
                         errorStyle="stop" if s["pilihan"] else "warning", error="Pilih salah satu dari daftar.")
            elif jenis == "decimal":
                atas = 100 if kolom.endswith("_persen") else 1e15
                validasi(ws, rentang, type="decimal", operator="between", formula1="0", formula2=str(atas),
                         error=s["isian"])
            elif jenis == "integer":
                validasi(ws, rentang, type="whole", operator="greaterThanOrEqual", formula1="0", error=s["isian"])
            elif jenis == "date":
                validasi(ws, rentang, type="date", operator="greaterThan", formula1="1", error=s["isian"])
                ws.column_dimensions[huruf].number_format = "dd/mm/yyyy"
            if "ref" in opsi or (jenis == "string" and not s["pilihan"]):
                ws.column_dimensions[huruf].number_format = "@"
                if s["panjang"] and "ref" not in opsi and not opsi.get("daftar"):
                    validasi(ws, rentang, type="textLength", operator="lessThanOrEqual", formula1=str(s["panjang"]),
                             error=s["isian"])
            kamus.append([sheet, label, "Ya" if s["wajib"] else "", s["isian"], s["contoh"], s["ket"]])

    baris = [
        [judul], [f"Versi template: {VERSI}"], [],
        ["Cara mengisi"], *([x] for x in cara), [],
        ["Aturan khusus"], *([x] for x in aturan), [],
        ["Kamus kolom"], ["Sheet", "Kolom", "Wajib", "Cara isi", "Contoh", "Keterangan"], *kamus,
    ]
    for r in baris:
        petunjuk.append(r)
    tebal = [1] + [i for i, r in enumerate(baris, start=1) if r and r[0] in ("Cara mengisi", "Aturan khusus", "Kamus kolom")]
    for r in tebal:
        petunjuk.cell(row=r, column=1).font = Font(bold=True, size=13 if r == 1 else 11)
    for c in range(1, 7):
        petunjuk.cell(row=tebal[-1] + 1, column=c).font = JUDUL
        petunjuk.cell(row=tebal[-1] + 1, column=c).fill = ISI_JUDUL
    for huruf, lebar in zip("ABCDEF", (28, 34, 8, 48, 26, 70)):
        petunjuk.column_dimensions[huruf].width = lebar
    wb.move_sheet("Daftar", offset=len(wb.sheetnames))
    wb.save(keluaran)
    print(f"wrote {keluaran} ({len(sheets)} sheet data, {len(kamus)} kolom, versi {VERSI})")


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3) or sys.argv[2:] and sys.argv[2] not in TEMPLATE:
        sys.exit("pakai: python tools/template_impor.py <keluaran.xlsx> [master|rates]")
    bangun(*sys.argv[1:])

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ANAK_TERBUKA = exports.AKSES_RESOURCE = void 0;
exports.diRoute = diRoute;
const resources_1 = __importDefault(require("./resources"));
exports.AKSES_RESOURCE = {
    kota: { menu: 'MD.KOTA' },
    area: { menu: 'MD.AREA' },
    port: { menu: 'MD.PORT' },
    company: { menu: 'SYS.COMPANY' },
    employee: { menu: 'SYS.KARYAWAN' },
    menu: { menu: 'SYS.ROLE' },
    aksi: { menu: 'SYS.ROLE' },
    app_role: { menu: 'SYS.ROLE' },
    role_permission: { menu: 'SYS.ROLE' },
    app_user: { menu: 'SYS.PENGGUNA' },
    user_port_access: { menu: 'SYS.PENGGUNA' },
    jenis_specific_cargo: { menu: 'MD.JENIS_SPECIFIC_CARGO' },
    group_maskapai: { menu: 'MD.GROUP_MASKAPAI' },
    maskapai: { menu: 'MD.MASKAPAI' },
    konsumen: { menu: 'MD.KONSUMEN' },
    vendor: { menu: 'MD.VENDOR' },
    vendor_ra: { menu: 'MD.VENDOR_RA' },
    akun: { menu: 'MD.AKUN' },
    rate_incoming_wh: { menu: 'RT.IN.WAREHOUSE' },
    rate_outgoing_wh: { menu: 'RT.OUT.WAREHOUSE' },
    rate_ra_pokok: { menu: 'RT.OUT.RA_POKOK' },
    rate_ra_jual: { menu: 'RT.OUT.RA_JUAL' },
    rate_loading: { menu: 'RT.OUT.LOADING' },
    rate_maskapai_pokok: { menu: 'RT.OUT.MASKAPAI_POKOK' },
    rate_maskapai_jual: { menu: 'RT.OUT.MASKAPAI_JUAL' },
    rate_maskapai_vendor: { menu: 'RT.OUT.MASKAPAI_VENDOR' },
    promo_maskapai: { menu: 'RT.OUT.PROMO' },
    rate_door_ambil: { menu: 'RT.DOOR.AMBIL' },
    rate_door_kirim: { menu: 'RT.DOOR.KIRIM' },
    stok_smu_batch: { menu: 'CG.OUT.STOK_SMU' },
    stok_smu: { menu: 'CG.OUT.STOK_SMU' },
    tt_outgoing: { menu: 'CG.OUT.TT' },
    tt_incoming: { menu: 'CG.IN.TT' },
    checklist_incoming: { menu: 'CG.IN.CHECKLIST' },
    pembayaran_tunai: { menu: 'FN.TUNAI' },
    penagihan: {
        kolom: 'jenis',
        menu: {
            PIUTANG_OUTGOING: 'FN.TAGIH_PIUTANG.OUTGOING',
            PIUTANG_SMU: 'FN.TAGIH_PIUTANG.SMU',
            PIUTANG_WH_INCOMING: 'FN.TAGIH_PIUTANG.WH_INCOMING',
            PIUTANG_WH_OUTGOING: 'FN.TAGIH_PIUTANG.WH_OUTGOING',
            HUTANG_MASKAPAI: 'FN.TAGIH_HUTANG.MASKAPAI',
            HUTANG_VENDOR: 'FN.TAGIH_HUTANG.VENDOR',
            HUTANG_LOADING: 'FN.TAGIH_HUTANG.LOADING',
        },
    },
    pembayaran: {
        kolom: 'jenis',
        menu: {
            PIUTANG: 'FN.BAYAR_PIUTANG.KONSUMEN',
            HUTANG: ['FN.BAYAR_HUTANG.MASKAPAI', 'FN.BAYAR_HUTANG.VENDOR', 'FN.BAYAR_HUTANG.LOADING'],
        },
    },
    deposit: {
        kolom: 'jenis',
        menu: {
            KONSUMEN: 'FN.DEPOSIT.KONSUMEN',
            MASKAPAI: 'FN.DEPOSIT.MASKAPAI',
            WAREHOUSE: 'FN.DEPOSIT.WAREHOUSE',
            RA: 'FN.DEPOSIT.RA',
        },
    },
    checklist_maskapai: { menu: 'FN.DEPOSIT.CHECKLIST_MASKAPAI' },
    checklist_do: {
        kolom: 'jenis',
        menu: {
            INCOMING: 'FN.DEPOSIT.CHECKLIST_DO_IN',
            OUTGOING: 'FN.DEPOSIT.CHECKLIST_DO_OUT',
            RA: 'FN.DEPOSIT.CHECKLIST_DO_RA',
        },
    },
    jurnal: {
        kolom: 'tipe',
        menu: { KAS: 'AC.KAS', BANK: 'AC.BANK', UMUM: 'AC.JURNAL_UMUM', OTOMATIS: 'AC.HISTORY_AKUN' },
    },
    rekonsiliasi_bank: { menu: 'AC.REKONSILIASI' },
    default_akun: { menu: 'PF.DEFAULT_AKUN' },
    default_akun_kas_bank: { menu: 'PF.DEFAULT_AKUN' },
    shift: { menu: 'ABS.SHIFT' },
    shift_roster: { menu: 'ABS.ROSTER' },
    attendance: { menu: 'ABS.ABSENSI' },
    approval_request: { menu: 'ABS.APPROVAL' },
};
exports.ANAK_TERBUKA = new Set(['shift_roster']);
const TABEL_ANAK = new Set(resources_1.default.flatMap((r) => r.children.map((c) => c.table)));
function diRoute(table) {
    return !TABEL_ANAK.has(table) || exports.ANAK_TERBUKA.has(table);
}

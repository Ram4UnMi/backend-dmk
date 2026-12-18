const resources = require('./resources');
const { AKSES_RESOURCE, diRoute } = require('./akses');

const byTable = new Map(resources.map((r) => [r.table, r]));

const TYPE_MAP = {
  integer: { type: 'integer', format: 'int64' },
  decimal: { type: 'string', format: 'decimal', example: '1500000.0000' },
  boolean: { type: 'boolean' },
  date: { type: 'string', format: 'date' },
  datetime: { type: 'string', description: 'UTC, format YYYY-MM-DD HH:mm:ss', example: '2026-12-10 11:22:43' },
  string: { type: 'string' },
};

function fieldSchema(field) {
  const s = { ...(TYPE_MAP[field.type] || { type: 'string' }) };
  if (field.fk) s.description = `FK -> ${field.fk}`;
  if (field.immutable) s.description = [s.description, 'diisi saat tambah, diabaikan saat ubah'].filter(Boolean).join('; ');
  if (field.auto || field.server) s.readOnly = true;
  if (field.enum) s.enum = field.enum;
  if (field.nullable) s.nullable = true;
  return s;
}

function recordSchema(resource) {
  const tersembunyi = new Set(resource.sensitive || []);
  const fields = resource.fields.filter((f) => !tersembunyi.has(f.name));
  const properties = Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)]));
  for (const child of resource.children || []) {
    properties[child.key] = {
      type: 'array',
      description: `Baris detail ${child.table} — hanya ada bila ?include=children`,
      items: { $ref: `#/components/schemas/${child.table}` },
    };
  }
  return { type: 'object', required: fields.map((f) => f.name), properties };
}

function bodySchema(resource, { forUpdate = false, ubah = false } = {}) {
  const properties = {};
  const required = [];
  for (const f of resource.fields) {
    if (f.auto || f.server || (ubah && f.immutable)) continue;
    properties[f.name] = fieldSchema(f);
    if (f.required && !forUpdate && !(ubah && f.immutable)) required.push(f.name);
  }
  if (ubah && resource.fields.some((f) => f.name === 'updated_at')) {
    properties.updated_at = {
      type: 'string', nullable: true,
      description: 'Opsional: updated_at yang dibaca klien. Bila data sudah berubah → 409 UPDATE_CONFLICT',
    };
  }
  for (const child of resource.children || []) {
    const childRes = byTable.get(child.table);
    if (!childRes) continue;
    properties[child.key] = {
      type: 'array',
      description: `Baris detail ${child.table} (dikirim bersama header, disimpan dalam satu transaksi)`,
      items: bodySchema(childRes),
    };
  }
  return { type: 'object', properties, ...(required.length ? { required } : {}) };
}

const envelopeList = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: true },
    data: { type: 'array', items: { type: 'object' } },
    meta: {
      type: 'object',
      properties: {
        page: { type: 'integer' }, limit: { type: 'integer' },
        total: { type: 'integer' }, totalPages: { type: 'integer' },
      },
    },
    requestId: { type: 'string' },
  },
};
const envelopeItem = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: true },
    data: { type: 'object' },
    requestId: { type: 'string' },
  },
};
const envelopeError = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: false },
    error: {
      type: 'object',
      properties: {
        code: { type: 'string', example: 'VALIDATION_ERROR' },
        message: { type: 'string' },
        details: {},
      },
    },
    requestId: { type: 'string' },
  },
};
const itemOf = (data) => ({
  type: 'object',
  required: ['success', 'data', 'requestId'],
  properties: { ...envelopeItem.properties, data },
});
const ref = (nama) => ({ $ref: `#/components/schemas/${nama}` });

const responsUbah = (r) => ({
  200: { description: 'Terupdate', content: { 'application/json': { schema: itemOf(ref(r.table)) } } },
  409: { description: 'Data sudah diubah pengguna lain (UPDATE_CONFLICT) / duplikat', content: { 'application/json': { schema: envelopeError } } },
  422: { description: 'Validasi gagal / FK tidak ditemukan', content: { 'application/json': { schema: envelopeError } } },
});
const listOf = (item) => ({
  type: 'object',
  required: ['success', 'data', 'meta', 'requestId'],
  properties: {
    ...envelopeList.properties,
    data: { type: 'array', items: item },
    meta: { ...envelopeList.properties.meta, required: ['page', 'limit', 'total', 'totalPages'] },
  },
});
const terhapus = {
  type: 'object',
  required: ['deleted', 'id'],
  properties: { deleted: { type: 'boolean' }, id: { type: 'string' } },
};
const skemaAppUser = recordSchema(byTable.get('app_user'));
const schemas = {
  PortAkses: {
    type: 'object',
    required: ['id', 'kode', 'inisial', 'nama', 'zona_waktu'],
    properties: {
      id: { type: 'integer' },
      kode: { type: 'string', example: 'PR00001' },
      inisial: { type: 'string', example: 'SUB01' },
      nama: { type: 'string', example: 'DMK Juanda' },
      zona_waktu: { type: 'string', example: 'Asia/Jakarta' },
    },
  },
  MenuRingkas: {
    type: 'object',
    required: ['kode', 'nama', 'induk', 'modul', 'urutan'],
    properties: {
      kode: { type: 'string', example: 'SYS.PENGGUNA' },
      nama: { type: 'string', example: 'Pengguna' },
      induk: { type: 'string', nullable: true, example: 'SYS' },
      modul: { type: 'string', example: 'sistem' },
      urutan: { type: 'integer' },
    },
  },
  PenggunaLogin: {
    type: 'object',
    required: ['id', 'username', 'nama', 'port_id', 'is_head_office', 'must_change_password', 'role', 'port_akses', 'izin', 'menu'],
    properties: {
      id: { type: 'integer' },
      username: { type: 'string' },
      nama: { type: 'string', nullable: true, description: 'Nama karyawan; null bila pengguna tidak terhubung ke karyawan' },
      port_id: { type: 'integer' },
      is_head_office: { type: 'boolean' },
      must_change_password: { type: 'boolean' },
      role: {
        type: 'object', nullable: true,
        required: ['id', 'kode', 'nama'],
        properties: { id: { type: 'integer' }, kode: { type: 'string' }, nama: { type: 'string' } },
      },
      port_akses: { type: 'array', items: ref('PortAkses'), description: 'Semua port dalam cakupan: port sendiri, port di bawahnya (head office), dan port tambahan' },
      izin: {
        type: 'object',
        additionalProperties: { type: 'array', items: { type: 'string' } },
        example: { 'MD.KOTA': ['VIEW', 'ADD'] },
      },
      menu: { type: 'array', items: ref('MenuRingkas'), description: 'Menu ber-izin VIEW beserta induknya' },
    },
  },
  Sesi: {
    type: 'object',
    required: ['access_token', 'token_type', 'expires_in', 'user'],
    properties: {
      access_token: { type: 'string' },
      token_type: { type: 'string', enum: ['Bearer'] },
      expires_in: { type: 'integer', example: 900, description: 'Umur access token (detik)' },
      user: ref('PenggunaLogin'),
    },
  },
  RoleRingkas: {
    type: 'object',
    required: ['id', 'kode', 'nama', 'is_aktif'],
    properties: { id: { type: 'integer' }, kode: { type: 'string', example: 'ADMIN' }, nama: { type: 'string' }, is_aktif: { type: 'boolean' } },
  },
  AksiMatriks: {
    type: 'object',
    required: ['kode', 'nama', 'diizinkan'],
    properties: { kode: { type: 'string', example: 'VIEW' }, nama: { type: 'string' }, diizinkan: { type: 'boolean' } },
  },
  MatriksHakAkses: {
    type: 'object',
    required: ['role', 'menu'],
    properties: {
      role: ref('RoleRingkas'),
      menu: {
        type: 'array',
        description: 'Semua menu urut `urutan`; menu grup punya `aksi` kosong',
        items: ref('MenuMatriks'),
      },
    },
  },
  Pengguna: {
    type: 'object',
    required: [...skemaAppUser.required, 'port_akses'],
    properties: {
      ...skemaAppUser.properties,
      port_akses: { type: 'array', items: { type: 'integer' }, description: 'id port tambahan di luar port sendiri' },
    },
  },
  HasilSimpanIzin: {
    type: 'object',
    required: ['role', 'jumlah_izin'],
    properties: { role: ref('RoleRingkas'), jumlah_izin: { type: 'integer' } },
  },
  PasswordSementara: {
    type: 'object',
    required: ['password_sementara'],
    properties: { password_sementara: { type: 'string', description: 'Ditampilkan sekali; tidak bisa diambil lagi' } },
  },
  PenggunaBaru: {
    type: 'object',
    required: ['pengguna', 'password_sementara'],
    properties: {
      pengguna: ref('Pengguna'),
      password_sementara: { type: 'string', description: 'Ditampilkan sekali; tidak bisa diambil lagi' },
    },
  },
  AuditLog: {
    type: 'object',
    required: ['id', 'waktu', 'kategori', 'aksi', 'user_id', 'username', 'port_id', 'tabel', 'record_id', 'sebelum', 'sesudah', 'request_id', 'ip'],
    properties: {
      id: { type: 'integer' },
      waktu: { type: 'string', description: 'UTC dengan milidetik, format YYYY-MM-DD HH:mm:ss.SSS', example: '2026-12-11 03:04:05.678' },
      kategori: { type: 'string', enum: ['DATA', 'AUTH'] },
      aksi: { type: 'string', example: 'UBAH', description: 'TAMBAH, UBAH, HAPUS, LOGIN, LOGIN_GAGAL, LOGIN_TERKUNCI, LOGIN_NONAKTIF, LOGOUT, REFRESH_DIPAKAI_ULANG, GANTI_PASSWORD, RESET_PASSWORD' },
      user_id: { type: 'integer', nullable: true, description: 'Pelaku' },
      username: { type: 'string', nullable: true, description: 'Username pelaku saat kejadian' },
      port_id: { type: 'integer', nullable: true },
      tabel: { type: 'string', nullable: true },
      record_id: { type: 'string', nullable: true, description: 'Target; PK komposit digabung koma' },
      sebelum: { nullable: true, description: 'Snapshot JSON sebelum perubahan (objek, atau daftar untuk role_permission)' },
      sesudah: { nullable: true, description: 'Snapshot JSON sesudah perubahan' },
      request_id: { type: 'string', nullable: true },
      ip: { type: 'string', nullable: true },
    },
  },
};
schemas.MenuMatriks = {
  type: 'object',
  required: [...schemas.MenuRingkas.required, 'aksi'],
  properties: { ...schemas.MenuRingkas.properties, aksi: { type: 'array', items: ref('AksiMatriks') } },
};

const paginationParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Nomor halaman' },
  { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 }, description: 'Jumlah per halaman (maks 100)' },
  { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Pencarian teks bebas pada kolom teks' },
  { name: 'sort', in: 'query', schema: { type: 'string' }, description: 'Kolom pengurutan (nama field apa pun)' },
  { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' } },
];
const idempotencyParam = {
  name: 'Idempotency-Key', in: 'header', required: false,
  schema: { type: 'string' },
  description: 'Kunci unik per aksi (UUID). Request ulang dengan key & body sama mengembalikan respons yang sama tanpa efek ganda.',
};
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Primary key record' };

const des = { type: 'string', example: '0.0000' };
const int = { type: 'integer' };
const str = { type: 'string' };
const nstr = { type: 'string', nullable: true };
const nint = { type: 'integer', nullable: true };
const bool = { type: 'boolean' };
const obj = (properties, required = []) => ({ type: 'object', properties, ...(required.length ? { required } : {}) });
const arr = (items) => ({ type: 'array', items });
const PIHAK = ['nama', 'alamat', 'telp', 'hp', 'email'];
const pihak = (sisi) => Object.fromEntries(PIHAK.map((k) => [`${sisi}_${k}`, nstr]));
const STATUS_WH = ['IN_PROGRESS', 'BERANGKAT', 'TUNDA', 'GAGAL_BERANGKAT'];

Object.assign(schemas, {
  IsianTtOutgoing: obj({
    port_id: int, tgl_outgoing: { ...nstr, format: 'date', description: 'kosong = hari ini (zona port); tidak boleh masa depan' },
    konsumen_id: { ...nint, description: 'kosong = UMUM' }, maskapai_id: int, no_smu: str, flight: nstr,
    beli_dari_vendor: bool, vendor_id: nint, jenis_cargo: { type: 'string', enum: ['GENERAL', 'SPECIFIC'] },
    jenis_specific_cargo_id: nint, layanan_pengiriman: nstr, kota_asal_id: int, area_asal_id: nint,
    kota_tujuan_id: int, area_tujuan_id: nint, is_transit: bool, ...pihak('pengirim'), ...pihak('penerima'), catatan: nstr,
    barang: arr(obj({
      jumlah_koli: int, jenis_barang: str, panjang_cm: des, lebar_cm: des, tinggi_cm: des, berat_kg: des,
      sc_heavy_persen: des, keterangan: nstr,
    }, ['jumlah_koli', 'jenis_barang', 'panjang_cm', 'lebar_cm', 'tinggi_cm', 'berat_kg'])),
    tambahan: arr(obj({ komponen: { type: 'string', enum: ['PACKING', 'EXTRA_LOADING', 'DOOR', 'KARANTINA', 'LOADING', 'LAYANAN', 'LAIN'] }, qty: des, tarif: des }, ['komponen', 'qty', 'tarif'])),
    manual: arr(obj({ komponen: { type: 'string', enum: ['PPN_SMU', 'PREMI', 'DG', 'IHC', 'SC_HEAVY'] }, jual: des, pokok: des }, ['komponen'])),
    diskon: des, is_pph_dipotong: bool,
  }, ['port_id', 'maskapai_id', 'no_smu', 'jenis_cargo', 'kota_asal_id', 'kota_tujuan_id', 'pengirim_hp', 'barang']),
  HasilTtOutgoing: obj({
    barang: arr(obj({ kg_per_koli: str, jumlah_kg: str }, ['kg_per_koli', 'jumlah_kg'])),
    total_koli: int, total_berat_kg: str, berat_dikenakan_kg: str, tarif_per_kg: des, surcharge_persen: des,
    surcharge_wh_persen: des,
    biaya: arr(obj({ komponen: str, qty: str, tarif: des, nilai_pokok: des, nilai_jual: des }, ['komponen', 'qty', 'tarif', 'nilai_pokok', 'nilai_jual'])),
    sub_total: des, diskon: des, ppn_persen: des, ppn: des, pph_jasa: des, grand_total: des,
  }, ['barang', 'total_koli', 'total_berat_kg', 'berat_dikenakan_kg', 'tarif_per_kg', 'surcharge_persen', 'surcharge_wh_persen',
    'biaya', 'sub_total', 'diskon', 'ppn_persen', 'ppn', 'pph_jasa', 'grand_total']),
  TtOutgoingLengkap: {
    allOf: [ref('tt_outgoing'), obj({
      barang: arr(ref('tt_outgoing_barang')), biaya: arr(ref('tt_outgoing_biaya')),
      checklist: arr(ref('tt_outgoing_checklist')), warehouse: arr(ref('tt_outgoing_warehouse')),
    }, ['barang', 'biaya', 'checklist', 'warehouse'])],
  },
  UbahTtOutgoing: obj({
    updated_at: { ...nstr, description: 'versi yang dibuka (null bila belum pernah diubah)' },
    flight: nstr, area_asal_id: nint, area_tujuan_id: nint, catatan: nstr, no_smu: { ...str, description: 'Chg SMU' },
    ...pihak('pengirim'), ...pihak('penerima'),
  }, ['updated_at']),
  Void: obj({ alasan: str }, ['alasan']),
  IsianTtIncoming: obj({
    port_id: int, tgl_incoming: { ...nstr, format: 'date' }, ...pihak('penerima'), catatan: nstr, is_pph_dipotong: bool,
    smu: arr(obj({
      checklist_incoming_id: int, pengirim_nama: str, pengirim_alamat: str, print_smu: bool,
      jasa_door_qty: des, jasa_door_tarif: des, jasa_tampung_qty: des, jasa_tampung_tarif: des, jasa_lain_qty: des, jasa_lain_tarif: des,
    }, ['checklist_incoming_id', 'pengirim_nama', 'pengirim_alamat'])),
  }, ['port_id', 'penerima_nama', 'penerima_hp', 'smu']),
  HasilTtIncoming: obj({
    jml_smu: int, total_koli: int, total_berat_kg: str, biaya_admin_qty_smu: int, biaya_admin_tarif: des, biaya_admin: des,
    biaya_qty_koli: int, biaya_qty_kg: str, biaya_tarif_per_kg: des, biaya_dikenakan: des, surcharge_wh_persen: des,
    surcharge_wh: des, handling_charge: des, total_biaya_print_smu: des, total_jasa_door: des, total_jasa_tampung: des,
    total_jasa_lain: des, ppn_persen: des, ppn: des, pph: des, grand_total: des, pokok_warehouse: des,
    smu: arr(obj({ biaya_print_smu: des }, ['biaya_print_smu'])),
  }, ['jml_smu', 'total_koli', 'total_berat_kg', 'biaya_admin', 'biaya_dikenakan', 'handling_charge', 'total_biaya_print_smu',
    'total_jasa_door', 'total_jasa_tampung', 'total_jasa_lain', 'ppn_persen', 'ppn', 'pph', 'grand_total', 'pokok_warehouse', 'smu']),
  TtIncomingLengkap: { allOf: [ref('tt_incoming'), obj({ smu: arr(ref('tt_incoming_smu')) }, ['smu'])] },
  UbahTtIncoming: obj({ updated_at: nstr, ...pihak('penerima'), catatan: nstr }, ['updated_at']),
  BarisChecklistOutgoing: obj({
    tt_outgoing_id: int, no_tt: str, tgl_outgoing: str, port_id: int, no_smu: str, maskapai_id: int, maskapai_nama: str,
    is_void: bool, pengirim_nama: nstr, kota_tujuan_id: int, kota_tujuan_kode: str, total_koli: int, berat_dikenakan_kg: str,
    status_outgoing: { type: 'string', enum: ['IN_PROGRESS', 'COMPLETE'] }, complete_outgoing: bool,
    tgl_checklist_outgoing: nstr, tgl_update_outgoing: nstr, keterangan_outgoing: nstr,
    status_warehouse: { type: 'string', enum: STATUS_WH }, complete_warehouse: bool, tgl_update_warehouse: nstr,
    keterangan_warehouse: nstr,
  }, ['tt_outgoing_id', 'no_tt', 'tgl_outgoing', 'port_id', 'no_smu', 'maskapai_id', 'maskapai_nama', 'is_void',
    'kota_tujuan_id', 'kota_tujuan_kode', 'total_koli', 'berat_dikenakan_kg', 'status_outgoing', 'complete_outgoing',
    'status_warehouse', 'complete_warehouse']),
  SimpanChecklistOutgoing: obj({
    baris: arr(obj({ tt_outgoing_id: int, is_complete: bool, keterangan: nstr, tgl_update: { ...nstr, description: 'versi (tgl_update_outgoing)' } },
      ['tt_outgoing_id', 'is_complete', 'tgl_update'])),
  }, ['baris']),
  SimpanChecklistWarehouse: obj({
    baris: arr(obj({ tt_outgoing_id: int, status: { type: 'string', enum: STATUS_WH }, keterangan: nstr, tgl_update: nstr },
      ['tt_outgoing_id', 'status', 'tgl_update'])),
  }, ['baris']),
  BarisRateOutgoing: obj({
    port_id: int, maskapai_id: int, maskapai_nama: str, kota_asal_id: int, kota_asal_kode: str, kota_tujuan_id: int,
    kota_tujuan_kode: str, range_kg_kode: nstr, harga_jual_allin: des, harga_minimum: des, harga_jual_dok: des, harga_jual_void: des,
  }, ['port_id', 'maskapai_id', 'maskapai_nama', 'kota_asal_id', 'kota_asal_kode', 'kota_tujuan_id', 'kota_tujuan_kode',
    'harga_jual_allin', 'harga_minimum', 'harga_jual_dok', 'harga_jual_void']),
  IsianStokSmu: obj({
    port_id: int, tanggal: { ...nstr, format: 'date' }, maskapai_id: int,
    format_input: { ...str, description: 'tanda # = nomor urut, contoh "126 1467 ###"' }, maks_poin: nint,
    nilai_awal: int, nilai_akhir: { ...nint, description: 'isi ini ATAU jumlah' }, jumlah: { ...nint, description: 'maks. 1.000' },
  }, ['port_id', 'maskapai_id', 'format_input', 'nilai_awal']),
  BarisStokSmu: obj({
    id: int, no_smu: str, status: { type: 'string', enum: ['TERSEDIA', 'TERPAKAI', 'VOID'] }, maskapai_id: int,
    maskapai_nama: str, batch_id: int, tanggal: str, tt_outgoing_id: nint, no_tt: nstr, username: nstr, created_at: str,
  }, ['id', 'no_smu', 'status', 'maskapai_id', 'maskapai_nama', 'batch_id', 'tanggal', 'created_at']),
});

function tambahCargo(paths, itemResponse, errorResponse, json) {
  const tag = ['cargo'];
  const galat = {
    409: errorResponse('Konflik: SMU dipakai TT aktif / sudah void / sudah ditagih / versi basi'),
    422: errorResponse('Validasi gagal, TARIF_TIDAK_ADA, DEFAULT_AKUN_BELUM_DIATUR, PERIODE_TERTUTUP, dst.'),
  };
  const q = (name, schema = str) => ({ name, in: 'query', schema });
  const daftar = (summary, item, extra) => ({
    get: {
      tags: tag, summary, parameters: [...paginationParams, ...extra],
      responses: { 200: { description: 'Daftar', content: { 'application/json': { schema: listOf(ref(item)) } } } },
    },
  });
  for (const [slug, nama, isian, hasil, lengkap, ubah] of [
    ['tt-outgoing', 'TT Outgoing', 'IsianTtOutgoing', 'HasilTtOutgoing', 'TtOutgoingLengkap', 'UbahTtOutgoing'],
    ['tt-incoming', 'TT Incoming', 'IsianTtIncoming', 'HasilTtIncoming', 'TtIncomingLengkap', 'UbahTtIncoming'],
  ]) {
    const base = `/api/v1/${slug}`;
    paths[`${base}/hitung`] = {
      post: { tags: tag, summary: `Hitung ${nama} tanpa menyimpan (F8 Set Rate / Ref. Rate)`, requestBody: json(ref(isian)),
        responses: { 200: itemResponse('Hasil mesin tarif', ref(hasil)), 422: galat[422] } },
    };
    Object.assign(paths[base], {
      post: { tags: tag, summary: `Simpan ${nama}: nomor, tarif, snapshot, jurnal dalam satu transaksi`, parameters: [idempotencyParam],
        requestBody: json(ref(isian)), responses: { 201: itemResponse('Tersimpan', ref(lengkap)), ...galat } },
    });
    Object.assign(paths[`${base}/{id}`], {
      patch: { tags: tag, summary: `Ubah isian non-uang ${nama}; field lain → 422`, parameters: [idParam, idempotencyParam],
        requestBody: json(ref(ubah)), responses: { 200: itemResponse('Terubah', ref(lengkap)), ...galat } },
    });
    paths[`${base}/{id}/void`] = {
      post: { tags: tag, summary: `Void ${nama} (jurnal pembalik)`, parameters: [idParam, idempotencyParam],
        requestBody: json(ref('Void')), responses: { 200: itemResponse('Ter-void', ref(lengkap)), ...galat } },
    };
  }
  const filterOutgoing = [q('dari'), q('sampai'), q('no_smu'), q('maskapai_id', int),
    q('status_outgoing', { type: 'string', enum: ['IN_PROGRESS', 'COMPLETE'] }),
    q('status_warehouse', { type: 'string', enum: [...STATUS_WH, 'COMPLETE', 'TERBUKA'] })];
  for (const [slug, nama, simpan] of [
    ['checklist-outgoing', 'Checklist Outgoing', 'SimpanChecklistOutgoing'],
    ['checklist-warehouse', 'Checklist Warehouse', 'SimpanChecklistWarehouse'],
  ]) {
    paths[`/api/v1/${slug}`] = {
      ...daftar(`Daftar ${nama}`, 'BarisChecklistOutgoing', filterOutgoing),
      put: { tags: tag, summary: `Simpan grid ${nama} (maks. 500 baris, satu transaksi)`, parameters: [idempotencyParam],
        requestBody: json(ref(simpan)),
        responses: { 200: itemResponse('Tersimpan', arr(ref(slug === 'checklist-outgoing' ? 'tt_outgoing_checklist' : 'tt_outgoing_warehouse'))), ...galat } },
    };
  }
  paths['/api/v1/monitoring-outgoing'] = daftar('Monitoring Outgoing', 'BarisChecklistOutgoing', filterOutgoing);
  paths['/api/v1/list-rates-outgoing'] = daftar('List Rates Outgoing (Maskapai Jual per kota)', 'BarisRateOutgoing',
    [q('maskapai_id', int), q('kota_asal_id', int), q('kota_tujuan_id', int), q('q')]);
  paths['/api/v1/daftar-stok-smu'] = daftar('Daftar Stok SMU', 'BarisStokSmu',
    [q('dari'), q('sampai'), q('status', { type: 'string', enum: ['TERSEDIA', 'TERPAKAI', 'VOID'] }), q('maskapai_id', int), q('q')]);
  Object.assign(paths['/api/v1/stok-smu'], {
    post: { tags: tag, summary: 'Buat batch Stok SMU (Range atau Jumlah, maks. 1.000)', parameters: [idempotencyParam],
      requestBody: json(ref('IsianStokSmu')), responses: { 201: itemResponse('Batch tersimpan', ref('stok_smu_batch')), ...galat } },
  });
  Object.assign(paths['/api/v1/stok-smu/{id}'], {
    delete: { tags: tag, summary: 'Hapus satu SMU stok (hanya yang Tersedia)', parameters: [idParam, idempotencyParam],
      responses: { 200: itemResponse('Terhapus', terhapus), 409: errorResponse('SMU sudah terpakai atau void') } },
  });
}

function buildSpec() {
  const paths = {
    '/health': {
      get: { tags: ['Umum'], summary: 'Cek status server & database', security: [], responses: { 200: { description: 'OK' } } },
    },
  };
  const json = (schema) => ({ required: true, content: { 'application/json': { schema } } });
  const itemResponse = (description, data) => ({ description, content: { 'application/json': { schema: data ? itemOf(data) : envelopeItem } } });
  const errorResponse = (description) => ({ description, content: { 'application/json': { schema: envelopeError } } });
  const cookieNote = 'Memakai cookie httpOnly `dmk_refresh` (Path=/api/v1/auth) dan header `Origin` harus termasuk `CORS_ORIGIN`.';
  paths['/api/v1/auth/login'] = {
    post: {
      tags: ['auth'], summary: 'Login — mengembalikan access token (15 menit) dan memasang cookie refresh (12 jam)',
      security: [],
      requestBody: json({
        type: 'object', required: ['username', 'password'],
        properties: { username: { type: 'string' }, password: { type: 'string', format: 'password' } },
      }),
      responses: {
        200: itemResponse('Berhasil — cookie refresh dipasang', ref('Sesi')),
        401: errorResponse('Username/password salah, akun nonaktif, atau terkunci (pesan sengaja sama)'),
      },
    },
  };
  paths['/api/v1/auth/refresh'] = {
    post: {
      tags: ['auth'], summary: 'Perpanjang sesi: rotasi cookie refresh + access token baru', description: cookieNote,
      security: [],
      responses: { 200: itemResponse('Sesi baru — cookie refresh dirotasi', ref('Sesi')), 401: errorResponse('Sesi berakhir'), 403: errorResponse('Origin tidak diizinkan') },
    },
  };
  paths['/api/v1/auth/logout'] = {
    post: {
      tags: ['auth'], summary: 'Logout — mencabut sesi dari cookie refresh', description: cookieNote,
      security: [], responses: { 200: itemResponse('Logout') },
    },
  };
  paths['/api/v1/auth/me'] = {
    get: { tags: ['auth'], summary: 'Data pengguna yang sedang login', responses: { 200: itemResponse('Pengguna yang sedang login', ref('PenggunaLogin')) } },
  };
  paths['/api/v1/auth/ganti-password'] = {
    post: {
      tags: ['auth'], summary: 'Ganti password (wajib setelah password sementara)',
      requestBody: json({
        type: 'object', required: ['password_lama', 'password_baru'],
        properties: { password_lama: { type: 'string', format: 'password' }, password_baru: { type: 'string', format: 'password', minLength: 12 } },
      }),
      responses: { 200: itemResponse('Berhasil'), 422: errorResponse('Password lama salah / password baru tidak memenuhi aturan') },
    },
  };
  const penggunaBody = (forCreate) => ({
    type: 'object', ...(forCreate ? { required: ['username', 'port_id'] } : {}),
    properties: {
      ...(forCreate ? { username: { type: 'string' } } : {}),
      port_id: { type: 'integer' }, role_id: { type: 'integer' }, employee_id: { type: 'integer' },
      is_head_office: { type: 'boolean' }, ...(forCreate ? {} : { is_aktif: { type: 'boolean' } }),
      port_akses: { type: 'array', items: { type: 'integer' }, description: 'port tambahan di luar port sendiri; menggantikan daftar lama' },
    },
  });
  paths['/api/v1/pengguna'] = {
    post: {
      tags: ['sistem'], summary: 'Buat pengguna — password sementara acak dikembalikan sekali, wajib diganti saat login pertama',
      requestBody: json(penggunaBody(true)),
      responses: { 201: itemResponse('Pengguna baru + password sementara', ref('PenggunaBaru')), 409: errorResponse('Username sudah dipakai') },
    },
  };
  paths['/api/v1/pengguna/{id}'] = {
    patch: {
      tags: ['sistem'], summary: 'Ubah port/role/karyawan/status pengguna (role & status akun sendiri tidak bisa diubah)',
      parameters: [idParam], requestBody: json(penggunaBody(false)),
      responses: { 200: itemResponse('Pengguna', ref('Pengguna')) },
    },
  };
  paths['/api/v1/pengguna/{id}/reset-password'] = {
    post: {
      tags: ['sistem'], summary: 'Reset password — password sementara baru, semua sesi pengguna dicabut',
      parameters: [idParam], responses: { 200: itemResponse('Password sementara baru', ref('PasswordSementara')) },
    },
  };
  paths['/api/v1/saldo/deposit'] = {
    get: {
      tags: ['finance'],
      summary: 'Ringkasan saldo deposit (ledger gabungan: DEPOSIT - PEMAKAIAN + KOREKSI, pending ditampilkan terpisah)',
      parameters: [
        { name: 'jenis', in: 'query', schema: { type: 'string', enum: ['KONSUMEN', 'MASKAPAI', 'WAREHOUSE', 'RA'] } },
        { name: 'port_id', in: 'query', schema: { type: 'integer' } },
        { name: 'maskapai_id', in: 'query', schema: { type: 'integer' } },
        { name: 'vendor_ra_id', in: 'query', schema: { type: 'integer' } },
        { name: 'konsumen_id', in: 'query', schema: { type: 'integer' } },
      ],
      responses: { 200: { description: 'Saldo', content: { 'application/json': { schema: envelopeItem } } } },
    },
  };
  paths['/api/v1/audit-log'] = {
    get: {
      tags: ['sistem'], summary: 'Jejak audit (baca-saja, menu SYS.AUDIT_LOG) — disaring cakupan port; baris tanpa port terlihat oleh semua pemegang menu',
      parameters: [
        { name: 'kategori', in: 'query', schema: { type: 'string' }, description: 'DATA atau AUTH' }, { name: 'aksi', in: 'query', schema: { type: 'string' }, description: 'TAMBAH, UBAH, HAPUS, LOGIN, LOGIN_GAGAL, ...' }, { name: 'tabel', in: 'query', schema: { type: 'string' }, description: '' }, { name: 'record_id', in: 'query', schema: { type: 'string' }, description: '' }, { name: 'user_id', in: 'query', schema: { type: 'string' }, description: 'pelaku' },
        { name: 'dari', in: 'query', schema: { type: 'string' }, description: 'waktu UTC >=' }, { name: 'sampai', in: 'query', schema: { type: 'string' }, description: 'waktu UTC <' },
        { name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer', maximum: 100 } },
      ],
      responses: {
        200: { description: 'Daftar kejadian, terbaru dulu', content: { 'application/json': { schema: listOf(ref('AuditLog')) } } },
        403: errorResponse('Tanpa izin'),
      },
    },
  };
  paths['/api/v1/hak-akses/matriks'] = {
    get: {
      tags: ['sistem'], summary: 'Matriks hak akses satu role: semua menu beserta aksi yang tersedia & yang diizinkan',
      parameters: [{ name: 'role_id', in: 'query', required: true, schema: { type: 'integer' } }],
      responses: { 200: itemResponse('Matriks role', ref('MatriksHakAkses')), 404: errorResponse('Role tidak ditemukan') },
    },
  };
  paths['/api/v1/hak-akses/role/{id}'] = {
    put: {
      tags: ['sistem'], summary: 'Ganti seluruh izin satu role (role sendiri tidak bisa diubah)',
      parameters: [idParam],
      requestBody: json({
        type: 'object', required: ['izin'],
        properties: { izin: { type: 'object', additionalProperties: { type: 'array', items: { type: 'string' } }, example: { 'MD.KOTA': ['VIEW', 'ADD'] } } },
      }),
      responses: {
        200: itemResponse('Izin tersimpan', ref('HasilSimpanIzin')),
        422: errorResponse('Menu/aksi tidak dikenal, tanpa VIEW, atau role sendiri'),
      },
    },
  };

  for (const r of resources) {
    if (!diRoute(r.table) || !AKSES_RESOURCE[r.table]) continue;
    const base = `/api/v1/${r.slug}`;
    const tag = r.module;
    const listDesc = 'Filter: tambahkan query param nama kolom apa pun untuk filter exact (contoh ?kode=SUB), ' +
      'atau suffix __gte, __lte, __gt, __lt, __ne, __like (contoh ?grand_total_biaya__gte=1000000).';
    paths[base] = {
      get: {
        tags: [tag],
        summary: `Daftar ${r.table} (pagination)${r.readOnly ? ' — baca-saja, penulisan lewat service khusus' : ''}`,
        description: listDesc,
        parameters: paginationParams,
        responses: {
          200: { description: 'Daftar data', content: { 'application/json': { schema: listOf(ref(r.table)) } } },
          429: { description: 'Rate limit tercapai', content: { 'application/json': { schema: envelopeError } } },
        },
      },
    };
    if (!r.readOnly) paths[base].post = {
      tags: [tag], summary: `Buat ${r.table} baru`,
      parameters: [idempotencyParam],
      requestBody: { required: true, content: { 'application/json': { schema: bodySchema(r) } } },
      responses: {
        201: { description: 'Terbuat', content: { 'application/json': { schema: itemOf(ref(r.table)) } } },
        409: { description: 'Duplikat / konflik idempotency', content: { 'application/json': { schema: envelopeError } } },
        422: { description: 'Validasi gagal / FK tidak ditemukan', content: { 'application/json': { schema: envelopeError } } },
      },
    };
    if (!r.pk) continue;
    const idDesc = Array.isArray(r.pk)
      ? { ...idParam, description: `Primary key komposit: gabungan nilai ${r.pk.join(', ')} dipisah koma, contoh ${r.pk.map(() => '1').join(',')}` }
      : idParam;
    paths[`${base}/{id}`] = {
      get: {
        tags: [tag], summary: `Detail ${r.table}`,
        parameters: [idDesc, ...(r.children && r.children.length
          ? [{ name: 'include', in: 'query', schema: { type: 'string', enum: ['children'] }, description: 'Sertakan baris detail anak' }] : [])],
        responses: {
          200: { description: 'Detail data', content: { 'application/json': { schema: itemOf(ref(r.table)) } } },
          404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: envelopeError } } },
        },
      },
    };
    if (r.readOnly) continue;
    Object.assign(paths[`${base}/{id}`], {
      put: {
        tags: [tag],
        summary: `Ganti seluruh ${r.table} (array detail: baris ber-id diubah, tanpa id ditambah, yang tidak dikirim dihapus)`,
        parameters: [idDesc, idempotencyParam],
        requestBody: { required: true, content: { 'application/json': { schema: bodySchema(r, { ubah: true }) } } },
        responses: responsUbah(r),
      },
      patch: {
        tags: [tag], summary: `Update sebagian ${r.table}`,
        parameters: [idDesc, idempotencyParam],
        requestBody: { required: true, content: { 'application/json': { schema: bodySchema(r, { forUpdate: true, ubah: true }) } } },
        responses: responsUbah(r),
      },
      delete: {
        tags: [tag], summary: `Hapus ${r.table}`,
        parameters: [idDesc, idempotencyParam],
        responses: {
          200: { description: 'Terhapus', content: { 'application/json': { schema: itemOf(terhapus) } } },
          409: { description: 'Masih dirujuk data lain', content: { 'application/json': { schema: envelopeError } } },
        },
      },
    });
  }

  tambahCargo(paths, itemResponse, errorResponse, json);

  return {
    openapi: '3.0.3',
    info: {
      title: 'DMK ERP API',
      version: '1.0.0',
      description:
        'Backend ERP PT. Dian Mega Kurnia (DMK System), mengikuti skema resmi atasan (dmk_schema.sql): Sistem, Master Data, Rates, Cargo, Finance, Accounting, Absensi.\n\n' +
        '**Standar respons:** semua endpoint mengembalikan `{ success, data, meta?, requestId }`; error `{ success:false, error:{code,message,details}, requestId }`.\n\n' +
        '**CRUD per modul** mengikuti tombol di aplikasi: Add = POST, list/Search = GET, Edit = PUT/PATCH, Delete = DELETE. ' +
        'Dokumen header-detail (TT, Penagihan, Pembayaran) menerima array detail dalam satu request dan disimpan dalam satu transaksi.\n\n' +
        '**Rate limit:** global & tulis per IP (header RateLimit-*). **Idempotency:** kirim header `Idempotency-Key` pada POST/PUT/PATCH/DELETE agar aman dari dobel submit.',
    },
    servers: [{ url: '/', description: 'Server ini' }],
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: { ...schemas, ...Object.fromEntries(resources.map((r) => [r.table, recordSchema(r)])) },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Umum' }, { name: 'auth' }, { name: 'sistem' }, { name: 'master-data' }, { name: 'rates' },
      { name: 'cargo' }, { name: 'finance' }, { name: 'accounting' }, { name: 'absensi' },
    ],
    paths,
  };
}

module.exports = { buildSpec };

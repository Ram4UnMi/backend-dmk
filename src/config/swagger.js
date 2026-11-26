const resources = require('./resources');

const byTable = new Map(resources.map((r) => [r.table, r]));

const TYPE_MAP = {
  integer: { type: 'integer', format: 'int64' },
  decimal: { type: 'number' },
  boolean: { type: 'boolean' },
  date: { type: 'string', format: 'date' },
  datetime: { type: 'string', format: 'date-time' },
  string: { type: 'string' },
};

function fieldSchema(field) {
  const s = { ...(TYPE_MAP[field.type] || { type: 'string' }) };
  if (field.fk) s.description = `FK -> ${field.fk}`;
  if (field.auto) s.readOnly = true;
  if (field.enum) s.enum = field.enum;
  return s;
}

function bodySchema(resource, { forUpdate = false } = {}) {
  const properties = {};
  const required = [];
  for (const f of resource.fields) {
    if (f.auto) continue;
    properties[f.name] = fieldSchema(f);
    if (f.required && !forUpdate) required.push(f.name);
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

function buildSpec() {
  const paths = {
    '/health': {
      get: { tags: ['Umum'], summary: 'Cek status server & database', responses: { 200: { description: 'OK' } } },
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
  paths['/api/v1/document-counter/next'] = {
    post: {
      tags: ['sistem'],
      summary: 'Ambil nomor dokumen berikutnya (atomik) dari document_counter',
      parameters: [idempotencyParam],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['port_id', 'doc_type', 'periode_key'],
              properties: {
                port_id: { type: 'integer' },
                doc_type: { type: 'string', example: 'PNG' },
                periode_key: { type: 'string', example: '2026-11' },
              },
            },
          },
        },
      },
      responses: { 201: { description: 'Nomor berikutnya', content: { 'application/json': { schema: envelopeItem } } } },
    },
  };

  for (const r of resources) {
    const base = `/api/v1/${r.slug}`;
    const tag = r.module;
    const listDesc = 'Filter: tambahkan query param nama kolom apa pun untuk filter exact (contoh ?kode=SUB), ' +
      'atau suffix __gte, __lte, __gt, __lt, __ne, __like (contoh ?grand_total_biaya__gte=1000000).';
    paths[base] = {
      get: {
        tags: [tag], summary: `Daftar ${r.table} (pagination)`, description: listDesc,
        parameters: paginationParams,
        responses: {
          200: { description: 'Daftar data', content: { 'application/json': { schema: envelopeList } } },
          429: { description: 'Rate limit tercapai', content: { 'application/json': { schema: envelopeError } } },
        },
      },
    };
    if (r.readOnly) continue;
    paths[base].post = {
      tags: [tag], summary: `Buat ${r.table} baru`,
      parameters: [idempotencyParam],
      requestBody: { required: true, content: { 'application/json': { schema: bodySchema(r) } } },
      responses: {
        201: { description: 'Terbuat', content: { 'application/json': { schema: envelopeItem } } },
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
          200: { description: 'Detail data', content: { 'application/json': { schema: envelopeItem } } },
          404: { description: 'Tidak ditemukan', content: { 'application/json': { schema: envelopeError } } },
        },
      },
      put: {
        tags: [tag], summary: `Ganti seluruh ${r.table} (array detail anak yang dikirim menggantikan yang lama)`,
        parameters: [idDesc, idempotencyParam],
        requestBody: { required: true, content: { 'application/json': { schema: bodySchema(r) } } },
        responses: { 200: { description: 'Terupdate', content: { 'application/json': { schema: envelopeItem } } } },
      },
      patch: {
        tags: [tag], summary: `Update sebagian ${r.table}`,
        parameters: [idDesc, idempotencyParam],
        requestBody: { required: true, content: { 'application/json': { schema: bodySchema(r, { forUpdate: true }) } } },
        responses: { 200: { description: 'Terupdate', content: { 'application/json': { schema: envelopeItem } } } },
      },
      delete: {
        tags: [tag], summary: `Hapus ${r.table}`,
        parameters: [idDesc, idempotencyParam],
        responses: {
          200: { description: 'Terhapus', content: { 'application/json': { schema: envelopeItem } } },
          409: { description: 'Masih dirujuk data lain', content: { 'application/json': { schema: envelopeError } } },
        },
      },
    };
  }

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
    tags: [
      { name: 'Umum' }, { name: 'sistem' }, { name: 'master-data' }, { name: 'rates' },
      { name: 'cargo' }, { name: 'finance' }, { name: 'accounting' }, { name: 'absensi' },
    ],
    paths,
  };
}

module.exports = { buildSpec };

"use strict";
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
    if (field.fk)
        s.description = `FK -> ${field.fk}`;
    if (field.immutable)
        s.description = [s.description, 'diisi saat tambah, diabaikan saat ubah'].filter(Boolean).join('; ');
    if (field.auto || field.server)
        s.readOnly = true;
    if (field.enum)
        s.enum = field.enum;
    if (field.nullable)
        s.nullable = true;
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
        if (f.auto || f.server || (ubah && f.immutable))
            continue;
        properties[f.name] = fieldSchema(f);
        if (f.required && !forUpdate && !(ubah && f.immutable))
            required.push(f.name);
    }
    if (ubah && resource.fields.some((f) => f.name === 'updated_at')) {
        properties.updated_at = {
            type: 'string', nullable: true,
            description: 'Opsional: updated_at yang dibaca klien. Bila data sudah berubah → 409 UPDATE_CONFLICT',
        };
    }
    for (const child of resource.children || []) {
        const childRes = byTable.get(child.table);
        if (!childRes)
            continue;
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
        if (!diRoute(r.table) || !AKSES_RESOURCE[r.table])
            continue;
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
        if (!r.readOnly)
            paths[base].post = {
                tags: [tag], summary: `Buat ${r.table} baru`,
                parameters: [idempotencyParam],
                requestBody: { required: true, content: { 'application/json': { schema: bodySchema(r) } } },
                responses: {
                    201: { description: 'Terbuat', content: { 'application/json': { schema: itemOf(ref(r.table)) } } },
                    409: { description: 'Duplikat / konflik idempotency', content: { 'application/json': { schema: envelopeError } } },
                    422: { description: 'Validasi gagal / FK tidak ditemukan', content: { 'application/json': { schema: envelopeError } } },
                },
            };
        if (!r.pk)
            continue;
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
        if (r.readOnly)
            continue;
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
    return {
        openapi: '3.0.3',
        info: {
            title: 'DMK ERP API',
            version: '1.0.0',
            description: 'Backend ERP PT. Dian Mega Kurnia (DMK System), mengikuti skema resmi atasan (dmk_schema.sql): Sistem, Master Data, Rates, Cargo, Finance, Accounting, Absensi.\n\n' +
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

"use strict";
// AUTO-GENERATED oleh tools/generate.py dari database/dmk_schema.sql — jangan edit manual.
module.exports = [
    {
        "slug": "kota",
        "table": "kota",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "mail_to",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama"
        ],
        "children": []
    },
    {
        "slug": "area",
        "table": "area",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "kota",
                "nullable": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama"
        ],
        "children": []
    },
    {
        "slug": "company",
        "table": "company",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "npwp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "npwp"
        ],
        "children": []
    },
    {
        "slug": "port",
        "table": "port",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "inisial",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "kategori",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "CENTER",
                    "AGENT"
                ]
            },
            {
                "name": "head_office_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "port",
                "nullable": true
            },
            {
                "name": "company_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "company",
                "nullable": true
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kota",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "telp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "fax",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kontak_person",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp1",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp2",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "lat",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "lng",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "radius_m",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "zona_waktu",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "Asia/Jakarta",
                    "Asia/Makassar",
                    "Asia/Jayapura"
                ]
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "inisial",
            "kategori",
            "nama",
            "kota",
            "telp",
            "fax",
            "kontak_person",
            "email",
            "no_hp1",
            "no_hp2",
            "zona_waktu"
        ],
        "children": []
    },
    {
        "slug": "employee",
        "table": "employee",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "nik",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "supervisor_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "employee",
                "nullable": true
            },
            {
                "name": "jabatan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tgl_masuk",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tgl_keluar",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "foto_path",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "nik",
            "nama",
            "jabatan",
            "no_hp",
            "email",
            "foto_path"
        ],
        "children": []
    },
    {
        "slug": "menu",
        "table": "menu",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "parent_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "menu",
                "nullable": true
            },
            {
                "name": "modul",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "urutan",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "modul"
        ],
        "children": [
            {
                "key": "aksi",
                "table": "menu_aksi",
                "fk": "menu_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "aksi",
        "table": "aksi",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "kode",
        "fields": [
            {
                "name": "kode",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": true
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "urutan",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "kode",
            "nama"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "menu-aksi",
        "table": "menu_aksi",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": [
            "menu_id",
            "aksi_kode"
        ],
        "fields": [
            {
                "name": "menu_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "menu"
            },
            {
                "name": "aksi_kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "aksi"
            }
        ],
        "searchable": [
            "aksi_kode"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "app-role",
        "table": "app_role",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama"
        ],
        "children": []
    },
    {
        "slug": "role-permission",
        "table": "role_permission",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": [
            "role_id",
            "menu_id",
            "aksi_kode"
        ],
        "fields": [
            {
                "name": "role_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "app_role"
            },
            {
                "name": "menu_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "menu"
            },
            {
                "name": "aksi_kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "aksi"
            }
        ],
        "searchable": [
            "aksi_kode"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "app-user",
        "table": "app_user",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "employee_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "employee",
                "nullable": true
            },
            {
                "name": "role_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "app_role",
                "nullable": true
            },
            {
                "name": "username",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "password_hash",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "password_changed_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "must_change_password",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "failed_login_count",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "locked_until",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "is_head_office",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "last_login_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "username",
            "password_hash"
        ],
        "children": [],
        "readOnly": true,
        "sensitive": [
            "password_hash"
        ]
    },
    {
        "slug": "user-port-access",
        "table": "user_port_access",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": [
            "user_id",
            "port_id"
        ],
        "fields": [
            {
                "name": "user_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "app_user"
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "port"
            }
        ],
        "searchable": [],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "document-counter",
        "table": "document_counter",
        "module": "sistem",
        "section": "SISTEM, LOKASI, PENGGUNA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "doc_type",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "periode_key",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "last_number",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            }
        ],
        "searchable": [
            "doc_type",
            "periode_key"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "jenis-specific-cargo",
        "table": "jenis_specific_cargo",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama"
        ],
        "children": []
    },
    {
        "slug": "group-maskapai",
        "table": "group_maskapai",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "format_smu",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tipe_deposit",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TANPA_DEPOSIT",
                    "DEPOSIT_PENAGIHAN",
                    "DEPOSIT_CHECKLIST"
                ],
                "nullable": true
            },
            {
                "name": "beli_dari_vendor",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ada_biaya_loading",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "divisor_berat_volume",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "format_smu",
            "tipe_deposit"
        ],
        "children": []
    },
    {
        "slug": "maskapai",
        "table": "maskapai",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "group_maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "group_maskapai"
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "tampilan_report",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "format_smu",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "fs_berat_minim_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pembulatan_berat_volume",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "ROUND_UP",
                    "ROUND_DOWN",
                    "ROUND_HALF"
                ],
                "nullable": true
            },
            {
                "name": "penghitungan_surcharge",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "berat_minim_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tipe_hitung_smu_per_kg",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "tampilan_report",
            "format_smu",
            "pembulatan_berat_volume",
            "penghitungan_surcharge"
        ],
        "children": [
            {
                "key": "berat_minim_khusus",
                "table": "maskapai_berat_minim_khusus",
                "fk": "maskapai_id"
            },
            {
                "key": "ketentuan",
                "table": "maskapai_ketentuan",
                "fk": "maskapai_id"
            },
            {
                "key": "range_kg",
                "table": "maskapai_range_kg",
                "fk": "maskapai_id"
            },
            {
                "key": "surcharge_heavy",
                "table": "maskapai_surcharge_heavy",
                "fk": "maskapai_id"
            },
            {
                "key": "surcharge_specific",
                "table": "maskapai_surcharge_specific",
                "fk": "maskapai_id"
            }
        ]
    },
    {
        "slug": "maskapai-ketentuan",
        "table": "maskapai_ketentuan",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "DIRECT",
                    "TRANSIT"
                ]
            },
            {
                "name": "max_koli_per_smu",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "berat_max_per_smu_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "berat_max_per_koli_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "jenis"
        ],
        "children": []
    },
    {
        "slug": "maskapai-berat-minim-khusus",
        "table": "maskapai_berat_minim_khusus",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "berat_minim_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "maskapai-range-kg",
        "table": "maskapai_range_kg",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "range_awal_kg",
                "type": "decimal",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "range_akhir_kg",
                "type": "decimal",
                "required": true,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "kode"
        ],
        "children": []
    },
    {
        "slug": "maskapai-surcharge-specific",
        "table": "maskapai_surcharge_specific",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "surcharge_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "maskapai-surcharge-heavy",
        "table": "maskapai_surcharge_heavy",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "berat_min_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "berat_max_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "konsumen",
        "table": "konsumen",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama_tagihan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kota",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "telp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "fax",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kontak_person",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp1",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp2",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tipe_konsumen",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kena_harga_minim_outgoing",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tampilan_tt_outgoing",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tampilan_biaya_dok_wh",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "cetak_tt_incoming",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "cetak_tt_outgoing",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pisah_tt_oug_smu_wh",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "input_berat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "RINCI",
                    "GLOBAL"
                ],
                "nullable": true
            },
            {
                "name": "batas_max_piutang",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_kategori",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TIDAK_ADA",
                    "BESARAN_TERTENTU",
                    "UMUM"
                ]
            },
            {
                "name": "perhitungan_ppn_outgoing",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pph_handling_mode",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TIDAK_ADA",
                    "PERSEN_2",
                    "MANUAL"
                ]
            },
            {
                "name": "perhitungan_pph_outgoing",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "update_ra_sesuai_vendor",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tampilkan_biaya_ra",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "perhitungan_ppn_incoming",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "potong_pph_incoming",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tampilkan_handling_incoming",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "disk_admin_wh_incoming",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "disk_wh_per_kg_incoming",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "disk_smu_per_kg_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "disk_allin_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "disk_khusus_smu_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pakai_deposit",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "saldo_awal_deposit",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "handling_outgoing_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "handling_outgoing_tampil",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pajak_id_tipe",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "NPWP",
                    "KTP"
                ],
                "nullable": true
            },
            {
                "name": "pajak_id_nomor",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pajak_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pajak_alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "nama_tagihan",
            "kota",
            "telp",
            "fax",
            "kontak_person",
            "email",
            "no_hp1",
            "no_hp2",
            "tipe_konsumen",
            "tampilan_tt_outgoing",
            "tampilan_biaya_dok_wh",
            "input_berat",
            "ppn_kategori",
            "perhitungan_ppn_outgoing",
            "pph_handling_mode",
            "perhitungan_pph_outgoing",
            "perhitungan_ppn_incoming",
            "pajak_id_tipe",
            "pajak_id_nomor",
            "pajak_nama"
        ],
        "children": [
            {
                "key": "maskapai_diskon",
                "table": "konsumen_maskapai_diskon",
                "fk": "konsumen_id"
            }
        ]
    },
    {
        "slug": "konsumen-maskapai-diskon",
        "table": "konsumen_maskapai_diskon",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "konsumen"
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "diskon_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "vendor",
        "table": "vendor",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kota",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "telp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "fax",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kontak_person",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp1",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp2",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "ppn_kategori",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TIDAK_ADA",
                    "BESARAN_TERTENTU",
                    "UMUM"
                ]
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "kota",
            "telp",
            "fax",
            "kontak_person",
            "email",
            "no_hp1",
            "no_hp2",
            "ppn_kategori"
        ],
        "children": []
    },
    {
        "slug": "vendor-ra",
        "table": "vendor_ra",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kota",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "telp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "fax",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kontak_person",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp1",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_hp2",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "kota",
            "telp",
            "fax",
            "kontak_person",
            "email",
            "no_hp1",
            "no_hp2"
        ],
        "children": []
    },
    {
        "slug": "akun",
        "table": "akun",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_akun",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "immutable": true
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "parent_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "immutable": true,
                "fk": "akun",
                "nullable": true
            },
            {
                "name": "tipe_akun",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "immutable": true
            },
            {
                "name": "normal_balance",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "statement",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "level",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "is_postable",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "no_akun",
            "nama",
            "normal_balance",
            "statement"
        ],
        "children": []
    },
    {
        "slug": "akun-saldo-awal",
        "table": "akun_saldo_awal",
        "module": "master-data",
        "section": "MASTER DATA",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "akun"
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tahun",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "tanggal",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "debit",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "kredit",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-incoming-wh",
        "table": "rate_incoming_wh",
        "module": "rates",
        "section": "RATES - INCOMING",
        "pk": "port_id",
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": true,
                "fk": "port"
            },
            {
                "name": "pokok_biaya_admin",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pokok_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pakai_deposit",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pokok_biaya_print_smu",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pokok_pjkp2u_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jual_biaya_admin",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jual_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jual_tarif_berat_minim",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "handling",
                "table": "rate_incoming_wh_handling",
                "fk": "port_id"
            },
            {
                "key": "surcharge",
                "table": "rate_incoming_wh_surcharge",
                "fk": "port_id"
            }
        ]
    },
    {
        "slug": "rate-incoming-wh-surcharge",
        "table": "rate_incoming_wh_surcharge",
        "module": "rates",
        "section": "RATES - INCOMING",
        "pk": [
            "port_id",
            "jenis_specific_cargo_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_incoming_wh"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "surcharge_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-incoming-wh-handling",
        "table": "rate_incoming_wh_handling",
        "module": "rates",
        "section": "RATES - INCOMING",
        "pk": [
            "port_id",
            "group_maskapai_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_incoming_wh"
            },
            {
                "name": "group_maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "group_maskapai"
            },
            {
                "name": "handling_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-outgoing-wh",
        "table": "rate_outgoing_wh",
        "module": "rates",
        "section": "RATES - OUTGOING WAREHOUSE",
        "pk": "port_id",
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": true,
                "fk": "port"
            },
            {
                "name": "pokok_biaya_admin",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pokok_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pokok_void_dokumen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pokok_void_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pokok_pjkp2u_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jual_umum_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "handling_jual",
                "table": "rate_outgoing_wh_handling_jual",
                "fk": "port_id"
            },
            {
                "key": "handling_pokok",
                "table": "rate_outgoing_wh_handling_pokok",
                "fk": "port_id"
            },
            {
                "key": "jual_khusus",
                "table": "rate_outgoing_wh_jual_khusus",
                "fk": "port_id"
            },
            {
                "key": "surcharge",
                "table": "rate_outgoing_wh_surcharge",
                "fk": "port_id"
            }
        ]
    },
    {
        "slug": "rate-outgoing-wh-surcharge",
        "table": "rate_outgoing_wh_surcharge",
        "module": "rates",
        "section": "RATES - OUTGOING WAREHOUSE",
        "pk": [
            "port_id",
            "jenis_specific_cargo_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_outgoing_wh"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "surcharge_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-outgoing-wh-handling-pokok",
        "table": "rate_outgoing_wh_handling_pokok",
        "module": "rates",
        "section": "RATES - OUTGOING WAREHOUSE",
        "pk": [
            "port_id",
            "group_maskapai_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_outgoing_wh"
            },
            {
                "name": "group_maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "group_maskapai"
            },
            {
                "name": "handling_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-outgoing-wh-handling-jual",
        "table": "rate_outgoing_wh_handling_jual",
        "module": "rates",
        "section": "RATES - OUTGOING WAREHOUSE",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_outgoing_wh"
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "biaya_umum",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "kota",
                "table": "rate_outgoing_wh_handling_jual_kota",
                "fk": "handling_jual_id"
            }
        ]
    },
    {
        "slug": "rate-outgoing-wh-handling-jual-kota",
        "table": "rate_outgoing_wh_handling_jual_kota",
        "module": "rates",
        "section": "RATES - OUTGOING WAREHOUSE",
        "pk": [
            "handling_jual_id",
            "kota_id"
        ],
        "fields": [
            {
                "name": "handling_jual_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_outgoing_wh_handling_jual"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "kota"
            },
            {
                "name": "handling_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-outgoing-wh-jual-khusus",
        "table": "rate_outgoing_wh_jual_khusus",
        "module": "rates",
        "section": "RATES - OUTGOING WAREHOUSE",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_outgoing_wh"
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "konsumen"
            },
            {
                "name": "biaya_wh_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "admin",
                "table": "rate_outgoing_wh_jual_khusus_admin",
                "fk": "jual_khusus_id"
            }
        ]
    },
    {
        "slug": "rate-outgoing-wh-jual-khusus-admin",
        "table": "rate_outgoing_wh_jual_khusus_admin",
        "module": "rates",
        "section": "RATES - OUTGOING WAREHOUSE",
        "pk": [
            "jual_khusus_id",
            "group_maskapai_id"
        ],
        "fields": [
            {
                "name": "jual_khusus_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_outgoing_wh_jual_khusus"
            },
            {
                "name": "group_maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "group_maskapai"
            },
            {
                "name": "biaya_admin",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-ra-pokok",
        "table": "rate_ra_pokok",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "vendor_ra_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "vendor_ra"
            },
            {
                "name": "general_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "heavy_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "specific",
                "table": "rate_ra_pokok_specific",
                "fk": "rate_id"
            }
        ]
    },
    {
        "slug": "rate-ra-pokok-specific",
        "table": "rate_ra_pokok_specific",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": [
            "rate_id",
            "jenis_specific_cargo_id"
        ],
        "fields": [
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_ra_pokok"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "harga_pokok_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-ra-jual",
        "table": "rate_ra_jual",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "port_id",
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": true,
                "fk": "port"
            },
            {
                "name": "general_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "heavy_batas_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "heavy_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "specific",
                "table": "rate_ra_jual_specific",
                "fk": "port_id"
            }
        ]
    },
    {
        "slug": "rate-ra-jual-specific",
        "table": "rate_ra_jual_specific",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": [
            "port_id",
            "jenis_specific_cargo_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_ra_jual"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "harga_jual_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-loading",
        "table": "rate_loading",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "group_maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "group_maskapai"
            },
            {
                "name": "general_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "general_per_koli",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "heavy_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "heavy_per_koli",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "specific",
                "table": "rate_loading_specific",
                "fk": "rate_id"
            }
        ]
    },
    {
        "slug": "rate-loading-specific",
        "table": "rate_loading_specific",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": [
            "rate_id",
            "jenis_specific_cargo_id"
        ],
        "fields": [
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_loading"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "harga_pokok_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_pokok_per_koli",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-maskapai-pokok",
        "table": "rate_maskapai_pokok",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "group_maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "group_maskapai"
            },
            {
                "name": "harga_pokok_dok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "potongan_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_smu_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_komisi_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pph_komisi_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_pokok_void",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_smu_mode",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TANPA_PPN",
                    "TANPA_BIAYA_DOKUMEN",
                    "TERMASUK_BIAYA_DOKUMEN"
                ],
                "nullable": true
            },
            {
                "name": "fs_berat_minim_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "fs_tarif_berat_minim",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "fs_tarif_diatas_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "dg_tarif_per_smu",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "ppn_smu_mode"
        ],
        "children": [
            {
                "key": "charge",
                "table": "rate_maskapai_pokok_charge",
                "fk": "rate_id"
            },
            {
                "key": "kota",
                "table": "rate_maskapai_pokok_kota",
                "fk": "rate_id"
            },
            {
                "key": "premi",
                "table": "rate_maskapai_pokok_premi",
                "fk": "rate_id"
            },
            {
                "key": "surcharge",
                "table": "rate_maskapai_pokok_surcharge",
                "fk": "rate_id"
            }
        ]
    },
    {
        "slug": "rate-maskapai-pokok-kota",
        "table": "rate_maskapai_pokok_kota",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_maskapai_pokok"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "range_kg_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "maskapai_range_kg",
                "nullable": true
            },
            {
                "name": "kelas",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "harga_pokok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "range_kg_key",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": false
            },
            {
                "name": "kelas_key",
                "type": "string",
                "required": false,
                "auto": true,
                "pk": false
            }
        ],
        "searchable": [
            "kelas",
            "kelas_key"
        ],
        "children": []
    },
    {
        "slug": "rate-maskapai-pokok-premi",
        "table": "rate_maskapai_pokok_premi",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_maskapai_pokok"
            },
            {
                "name": "range_min",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "range_max",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-maskapai-pokok-charge",
        "table": "rate_maskapai_pokok_charge",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_maskapai_pokok"
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "CHC",
                    "THC",
                    "MY"
                ]
            },
            {
                "name": "perhitungan_berat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TIDAK_ADA",
                    "BERAT_VOLUME",
                    "BERAT_ACTUAL"
                ]
            },
            {
                "name": "biaya_outgoing",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_incoming",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ada_ppn_smu",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "jenis",
            "perhitungan_berat"
        ],
        "children": [
            {
                "key": "kota",
                "table": "rate_maskapai_pokok_charge_kota",
                "fk": "charge_id"
            }
        ]
    },
    {
        "slug": "rate-maskapai-pokok-charge-kota",
        "table": "rate_maskapai_pokok_charge_kota",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": [
            "charge_id",
            "kota_id"
        ],
        "fields": [
            {
                "name": "charge_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_maskapai_pokok_charge"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "kota"
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-maskapai-pokok-surcharge",
        "table": "rate_maskapai_pokok_surcharge",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_maskapai_pokok"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "surcharge_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_pokok_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "kota",
                "table": "rate_maskapai_pokok_surcharge_kota",
                "fk": "surcharge_id"
            }
        ]
    },
    {
        "slug": "rate-maskapai-pokok-surcharge-kota",
        "table": "rate_maskapai_pokok_surcharge_kota",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": [
            "surcharge_id",
            "kota_id"
        ],
        "fields": [
            {
                "name": "surcharge_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_maskapai_pokok_surcharge"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "kota"
            },
            {
                "name": "harga_minim",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_normal",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-maskapai-jual",
        "table": "rate_maskapai_jual",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "kota_asal_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "harga_pokok_dok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_jual_dok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "potongan_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_smu_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_komisi_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pph_komisi_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_pokok_void",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_jual_void",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_smu_mode",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TANPA_PPN",
                    "TANPA_BIAYA_DOKUMEN",
                    "TERMASUK_BIAYA_DOKUMEN"
                ],
                "nullable": true
            },
            {
                "name": "fs_pokok_tarif_minim",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "fs_pokok_tarif_diatas",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "fs_jual_tarif_minim",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "fs_jual_tarif_diatas",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "ppn_smu_mode"
        ],
        "children": [
            {
                "key": "kota",
                "table": "rate_maskapai_jual_kota",
                "fk": "rate_id"
            },
            {
                "key": "surcharge",
                "table": "rate_maskapai_jual_surcharge",
                "fk": "rate_id"
            }
        ]
    },
    {
        "slug": "rate-maskapai-jual-kota",
        "table": "rate_maskapai_jual_kota",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_maskapai_jual"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "range_kg_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "maskapai_range_kg",
                "nullable": true
            },
            {
                "name": "kelas",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "harga_pokok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_jual_allin",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_minimum",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "range_kg_key",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": false
            },
            {
                "name": "kelas_key",
                "type": "string",
                "required": false,
                "auto": true,
                "pk": false
            }
        ],
        "searchable": [
            "kelas",
            "kelas_key"
        ],
        "children": []
    },
    {
        "slug": "rate-maskapai-jual-surcharge",
        "table": "rate_maskapai_jual_surcharge",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rate_maskapai_jual"
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "harga_pokok_minim",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_pokok_normal",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_jual_minim",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_jual_normal",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-maskapai-vendor",
        "table": "rate_maskapai_vendor",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "kota_asal_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "vendor_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "vendor"
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "harga_pokok_dok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_pokok_void",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "kota",
                "table": "rate_maskapai_vendor_kota",
                "fk": "rate_id"
            }
        ]
    },
    {
        "slug": "rate-maskapai-vendor-kota",
        "table": "rate_maskapai_vendor_kota",
        "module": "rates",
        "section": "RATES - RA (REGULATED AGENT) & LOADING",
        "pk": [
            "rate_id",
            "kota_id"
        ],
        "fields": [
            {
                "name": "rate_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "rate_maskapai_vendor"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "kota"
            },
            {
                "name": "harga_pokok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "promo-maskapai",
        "table": "promo_maskapai",
        "module": "rates",
        "section": "RATES - PROMO & DOOR",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_promo",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "kota_asal_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "tgl_pembuatan",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "periode_awal",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "periode_akhir",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "jenis_cargo",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "GENERAL",
                    "SPECIFIC"
                ]
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo",
                "nullable": true
            },
            {
                "name": "nama_promo",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_flight",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_promo",
            "jenis_cargo",
            "nama_promo",
            "no_flight"
        ],
        "children": [
            {
                "key": "kota",
                "table": "promo_maskapai_kota",
                "fk": "promo_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "promo-maskapai-kota",
        "table": "promo_maskapai_kota",
        "module": "rates",
        "section": "RATES - PROMO & DOOR",
        "pk": [
            "promo_id",
            "kota_id"
        ],
        "fields": [
            {
                "name": "promo_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "promo_maskapai"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "kota"
            },
            {
                "name": "harga_pokok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_minimum",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "rate-door-ambil",
        "table": "rate_door_ambil",
        "module": "rates",
        "section": "RATES - PROMO & DOOR",
        "pk": [
            "port_id",
            "area_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "port"
            },
            {
                "name": "area_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "area"
            },
            {
                "name": "harga_pokok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_jual",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "rate-door-kirim",
        "table": "rate_door_kirim",
        "module": "rates",
        "section": "RATES - PROMO & DOOR",
        "pk": [
            "port_id",
            "kota_id",
            "area_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "port"
            },
            {
                "name": "kota_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "kota"
            },
            {
                "name": "area_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "area"
            },
            {
                "name": "harga_pokok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_jual",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "stok-smu-batch",
        "table": "stok_smu_batch",
        "module": "cargo",
        "section": "CARGO - STOK SMU",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tanggal",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "format_database",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "format_input",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "maks_poin",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "nilai_awal",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "nilai_akhir",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "jumlah",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "format_database",
            "format_input",
            "nilai_awal",
            "nilai_akhir"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "stok-smu",
        "table": "stok_smu",
        "module": "cargo",
        "section": "CARGO - STOK SMU",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "batch_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "stok_smu_batch"
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "status",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TERSEDIA",
                    "TERPAKAI",
                    "VOID"
                ]
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "no_smu",
            "status"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "biaya-komponen",
        "table": "biaya_komponen",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA OUTGOING",
        "pk": "kode",
        "fields": [
            {
                "name": "kode",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": true
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "grup",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "arah",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "OUTGOING",
                    "INCOMING",
                    "KEDUANYA"
                ]
            },
            {
                "name": "urutan",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "grup",
            "arah"
        ],
        "children": []
    },
    {
        "slug": "tt-outgoing",
        "table": "tt_outgoing",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA OUTGOING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_tt",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "company_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "company",
                "nullable": true
            },
            {
                "name": "tgl_outgoing",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "is_umum",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "stok_smu_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "stok_smu",
                "nullable": true
            },
            {
                "name": "flight",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "beli_dari_vendor",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "vendor_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "vendor",
                "nullable": true
            },
            {
                "name": "jenis_cargo",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "GENERAL",
                    "SPECIFIC"
                ]
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo",
                "nullable": true
            },
            {
                "name": "layanan_pengiriman",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "kota_asal_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "area_asal_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "area",
                "nullable": true
            },
            {
                "name": "pengirim_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pengirim_alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pengirim_telp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pengirim_hp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pengirim_email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "kota_tujuan_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "kota"
            },
            {
                "name": "area_tujuan_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "area",
                "nullable": true
            },
            {
                "name": "is_transit",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "penerima_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_telp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_hp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "total_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_berat_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "berat_dikenakan_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tarif_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge_wh_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "sub_total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "diskon",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_pph_dipotong",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pph_jasa",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "grand_total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "catatan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "sts_pembayaran",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "BELUM",
                    "DITAGIH",
                    "LUNAS",
                    "SEBAGIAN"
                ]
            },
            {
                "name": "is_void",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tgl_void",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "void_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "app_user",
                "nullable": true
            },
            {
                "name": "void_alasan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_tt",
            "no_smu",
            "flight",
            "jenis_cargo",
            "layanan_pengiriman",
            "pengirim_nama",
            "pengirim_telp",
            "pengirim_hp",
            "pengirim_email",
            "penerima_nama",
            "penerima_telp",
            "penerima_hp",
            "penerima_email",
            "sts_pembayaran"
        ],
        "children": [
            {
                "key": "barang",
                "table": "tt_outgoing_barang",
                "fk": "tt_outgoing_id"
            },
            {
                "key": "biaya",
                "table": "tt_outgoing_biaya",
                "fk": "tt_outgoing_id"
            },
            {
                "key": "checklist",
                "table": "tt_outgoing_checklist",
                "fk": "tt_outgoing_id"
            },
            {
                "key": "warehouse",
                "table": "tt_outgoing_warehouse",
                "fk": "tt_outgoing_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "tt-outgoing-barang",
        "table": "tt_outgoing_barang",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA OUTGOING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "tt_outgoing"
            },
            {
                "name": "line_no",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "jumlah_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jenis_barang",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "panjang_cm",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "lebar_cm",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tinggi_cm",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "berat_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jumlah_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "sc_heavy_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "jenis_barang"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "tt-outgoing-biaya",
        "table": "tt_outgoing_biaya",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA OUTGOING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "tt_outgoing"
            },
            {
                "name": "komponen",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "biaya_komponen"
            },
            {
                "name": "qty",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai_pokok",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai_jual",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "komponen"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "tt-outgoing-checklist",
        "table": "tt_outgoing_checklist",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA OUTGOING",
        "pk": "tt_outgoing_id",
        "fields": [
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": true,
                "fk": "tt_outgoing"
            },
            {
                "name": "status",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "IN_PROGRESS",
                    "COMPLETE"
                ]
            },
            {
                "name": "is_complete",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tgl_checklist",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tgl_update",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "checked_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "app_user",
                "nullable": true
            },
            {
                "name": "checked_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "status"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "tt-outgoing-warehouse",
        "table": "tt_outgoing_warehouse",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA OUTGOING",
        "pk": "tt_outgoing_id",
        "fields": [
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": true,
                "fk": "tt_outgoing"
            },
            {
                "name": "status",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "IN_PROGRESS",
                    "BERANGKAT",
                    "TUNDA",
                    "GAGAL_BERANGKAT"
                ]
            },
            {
                "name": "is_complete",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tgl_update",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "status"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "tt-incoming",
        "table": "tt_incoming",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA INCOMING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_tt",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "company_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "company",
                "nullable": true
            },
            {
                "name": "tgl_incoming",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "is_umum",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "penerima_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_telp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_hp",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "penerima_email",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "jenis_cargo",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "GENERAL",
                    "SPECIFIC"
                ],
                "nullable": true
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo",
                "nullable": true
            },
            {
                "name": "jml_smu",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_berat_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_admin_qty_smu",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_admin_tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_admin",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_qty_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_qty_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_tarif_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_dikenakan",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge_wh_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge_wh",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "handling_charge",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_biaya_print_smu",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_jasa_door",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_jasa_tampung",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_jasa_lain",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_pph_dipotong",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pph",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "grand_total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "catatan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "sts_pembayaran",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "BELUM",
                    "DITAGIH",
                    "LUNAS",
                    "SEBAGIAN"
                ]
            },
            {
                "name": "is_void",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tgl_void",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "void_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "app_user",
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_tt",
            "penerima_nama",
            "penerima_telp",
            "penerima_hp",
            "penerima_email",
            "jenis_cargo",
            "sts_pembayaran"
        ],
        "children": [
            {
                "key": "smu",
                "table": "tt_incoming_smu",
                "fk": "tt_incoming_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "tt-incoming-smu",
        "table": "tt_incoming_smu",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA INCOMING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "tt_incoming_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "tt_incoming"
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "flight",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pengirim_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "pengirim_alamat",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "jenis_cargo",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "GENERAL",
                    "SPECIFIC"
                ],
                "nullable": true
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo",
                "nullable": true
            },
            {
                "name": "jumlah_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jumlah_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "print_smu",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_print_smu",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_door_qty",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_door_tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_tampung_qty",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_tampung_tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_lain_qty",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_lain_tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "no_smu",
            "flight",
            "pengirim_nama",
            "jenis_cargo"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "checklist-incoming",
        "table": "checklist_incoming",
        "module": "cargo",
        "section": "CARGO - TANDA TERIMA INCOMING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tanggal",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "flight",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "kota_asal_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "kota",
                "nullable": true
            },
            {
                "name": "penerima_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "jenis_cargo",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "GENERAL",
                    "SPECIFIC"
                ],
                "nullable": true
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo",
                "nullable": true
            },
            {
                "name": "jml_koli_manifest",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_koli_fisik",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_kg_manifest",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_kg_fisik",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tt_incoming_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_incoming",
                "nullable": true
            },
            {
                "name": "sts_tt",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_smu",
            "flight",
            "penerima_nama",
            "jenis_cargo",
            "sts_tt"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "pembayaran-tunai",
        "table": "pembayaran_tunai",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_nota",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tgl_nota",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "cara_pembayaran",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TUNAI",
                    "DEBIT",
                    "TRANSFER",
                    "CEK_GIRO"
                ]
            },
            {
                "name": "penerima_pengirim",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "akun",
                "nullable": true
            },
            {
                "name": "total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_void",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_nota",
            "cara_pembayaran",
            "penerima_pengirim"
        ],
        "children": [
            {
                "key": "detail",
                "table": "pembayaran_tunai_detail",
                "fk": "pembayaran_tunai_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "pembayaran-tunai-detail",
        "table": "pembayaran_tunai_detail",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "pembayaran_tunai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "pembayaran_tunai"
            },
            {
                "name": "arah",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "IN",
                    "OUT"
                ]
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_outgoing",
                "nullable": true
            },
            {
                "name": "tt_incoming_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_incoming",
                "nullable": true
            },
            {
                "name": "jml_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_biaya",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "arah"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "penagihan",
        "table": "penagihan",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_penagihan",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "company_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "company",
                "nullable": true
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "PIUTANG_OUTGOING",
                    "PIUTANG_SMU",
                    "PIUTANG_WH_INCOMING",
                    "PIUTANG_WH_OUTGOING",
                    "HUTANG_MASKAPAI",
                    "HUTANG_VENDOR",
                    "HUTANG_LOADING"
                ]
            },
            {
                "name": "tgl_penagihan",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "periode_dari",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "periode_sampai",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "week",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "maskapai",
                "nullable": true
            },
            {
                "name": "vendor_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "vendor",
                "nullable": true
            },
            {
                "name": "vendor_ra_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "vendor_ra",
                "nullable": true
            },
            {
                "name": "no_invoice",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "sub_total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pph",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_terbayar",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "lebih_tagih",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_void",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_penagihan",
            "jenis",
            "no_invoice"
        ],
        "children": [
            {
                "key": "detail",
                "table": "penagihan_detail",
                "fk": "penagihan_id"
            },
            {
                "key": "koreksi",
                "table": "penagihan_koreksi",
                "fk": "penagihan_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "penagihan-detail",
        "table": "penagihan_detail",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "penagihan_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "penagihan"
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_outgoing",
                "nullable": true
            },
            {
                "name": "tt_incoming_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_incoming",
                "nullable": true
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tgl_smu",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "maskapai",
                "nullable": true
            },
            {
                "name": "kota_asal_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "kota",
                "nullable": true
            },
            {
                "name": "kota_tujuan_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "kota",
                "nullable": true
            },
            {
                "name": "jml_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_per_koli",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "sub_total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "diskon",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_jasa",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_ditagih",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_tidak_ditagih",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "checklist_ra",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "BELUM",
                    "SUDAH"
                ],
                "nullable": true
            }
        ],
        "searchable": [
            "no_smu",
            "checklist_ra"
        ],
        "children": [
            {
                "key": "biaya",
                "table": "penagihan_detail_biaya",
                "fk": "penagihan_detail_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "penagihan-detail-biaya",
        "table": "penagihan_detail_biaya",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "penagihan_detail_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "penagihan_detail"
            },
            {
                "name": "komponen",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "biaya_komponen"
            },
            {
                "name": "qty",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "komponen"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "penagihan-koreksi",
        "table": "penagihan_koreksi",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_koreksi",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "penagihan_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "penagihan"
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tgl_koreksi",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai_semula",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai_koreksi",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "selisih",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "alasan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_koreksi"
        ],
        "children": [
            {
                "key": "detail",
                "table": "penagihan_koreksi_detail",
                "fk": "koreksi_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "penagihan-koreksi-detail",
        "table": "penagihan_koreksi_detail",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "koreksi_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "penagihan_koreksi"
            },
            {
                "name": "penagihan_detail_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "penagihan_detail",
                "nullable": true
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "nilai_semula",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai_koreksi",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "no_smu"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "pembayaran",
        "table": "pembayaran",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_pembayaran",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "PIUTANG",
                    "HUTANG"
                ]
            },
            {
                "name": "tgl_pembayaran",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "maskapai",
                "nullable": true
            },
            {
                "name": "vendor_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "vendor",
                "nullable": true
            },
            {
                "name": "vendor_ra_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "vendor_ra",
                "nullable": true
            },
            {
                "name": "cara_pembayaran",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "TUNAI",
                    "DEBIT",
                    "TRANSFER",
                    "CEK_GIRO"
                ]
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "akun",
                "nullable": true
            },
            {
                "name": "total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_penyesuaian",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "diskon",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "grand_total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_sisa",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_void",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_pembayaran",
            "jenis",
            "cara_pembayaran"
        ],
        "children": [
            {
                "key": "detail",
                "table": "pembayaran_detail",
                "fk": "pembayaran_id"
            },
            {
                "key": "rincian",
                "table": "pembayaran_rincian",
                "fk": "pembayaran_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "pembayaran-rincian",
        "table": "pembayaran_rincian",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "pembayaran_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "pembayaran"
            },
            {
                "name": "cara_pembayaran",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "TUNAI",
                    "DEBIT",
                    "TRANSFER",
                    "CEK_GIRO"
                ]
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "akun",
                "nullable": true
            },
            {
                "name": "no_cek_giro",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tgl_jatuh_tempo",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "nilai",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "cara_pembayaran",
            "no_cek_giro"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "pembayaran-detail",
        "table": "pembayaran_detail",
        "module": "finance",
        "section": "FINANCE - PEMBAYARAN TUNAI, PENAGIHAN, PEMBAYARAN",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "pembayaran_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "pembayaran"
            },
            {
                "name": "penagihan_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "penagihan"
            },
            {
                "name": "penagihan_detail_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "penagihan_detail",
                "nullable": true
            },
            {
                "name": "nilai_penagihan",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nilai_pembayaran",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "penyesuaian",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "terbayar",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "sisa",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "deposit",
        "table": "deposit",
        "module": "finance",
        "section": "FINANCE - DEPOSIT & CHECKLIST",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_bukti",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "KONSUMEN",
                    "MASKAPAI",
                    "WAREHOUSE",
                    "RA"
                ]
            },
            {
                "name": "tipe",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "DEPOSIT",
                    "PEMAKAIAN_INCOMING",
                    "PEMAKAIAN_OUTGOING",
                    "KOREKSI"
                ]
            },
            {
                "name": "tgl_deposit",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "maskapai",
                "nullable": true
            },
            {
                "name": "vendor_ra_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "vendor_ra",
                "nullable": true
            },
            {
                "name": "jumlah",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "akun",
                "nullable": true
            },
            {
                "name": "akun_insentif_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "akun",
                "nullable": true
            },
            {
                "name": "ref_no_smu",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_outgoing",
                "nullable": true
            },
            {
                "name": "tt_incoming_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_incoming",
                "nullable": true
            },
            {
                "name": "is_pending",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_bukti",
            "jenis",
            "tipe",
            "ref_no_smu"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "checklist-maskapai",
        "table": "checklist_maskapai",
        "module": "finance",
        "section": "FINANCE - DEPOSIT & CHECKLIST",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tgl_checklist",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_outgoing",
                "nullable": true
            },
            {
                "name": "tgl_tt",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "maskapai"
            },
            {
                "name": "flight",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "kota_tujuan_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "kota",
                "nullable": true
            },
            {
                "name": "penerima_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "jml_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "harga_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_dok_smu",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ins_premi",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ohc",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ihc",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "thc",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_my",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "fuel_surcharge",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "komisi",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "ppn_komisi",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pph_komisi",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "nta",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "status",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "PENDING",
                    "SUDAH_PROSES"
                ]
            },
            {
                "name": "tgl_proses",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            }
        ],
        "searchable": [
            "no_smu",
            "flight",
            "penerima_nama",
            "status"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "checklist-do",
        "table": "checklist_do",
        "module": "finance",
        "section": "FINANCE - DEPOSIT & CHECKLIST",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "INCOMING",
                    "OUTGOING",
                    "RA"
                ]
            },
            {
                "name": "tgl_checklist",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "no_smu",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "tgl_smu",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "tt_outgoing_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_outgoing",
                "nullable": true
            },
            {
                "name": "tt_incoming_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "tt_incoming",
                "nullable": true
            },
            {
                "name": "tgl_tt",
                "type": "date",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "maskapai_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "maskapai",
                "nullable": true
            },
            {
                "name": "flight",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "konsumen_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "konsumen",
                "nullable": true
            },
            {
                "name": "vendor_ra_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "vendor_ra",
                "nullable": true
            },
            {
                "name": "kota_asal_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "kota",
                "nullable": true
            },
            {
                "name": "kota_tujuan_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "kota",
                "nullable": true
            },
            {
                "name": "penerima_nama",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "jenis_specific_cargo_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "jenis_specific_cargo",
                "nullable": true
            },
            {
                "name": "berat_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "berat_tt_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "tarif_per_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jml_koli",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_admin",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge_wh_persen",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "surcharge_wh",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "handling_kg",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "handling_tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "handling_charge",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "biaya_print_smu",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_timbun_hari",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jasa_timbun_biaya",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pjkp2u_qty",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pjkp2u_tarif",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "pjkp2u_biaya",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_biaya",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_pending",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "jenis",
            "no_smu",
            "flight",
            "penerima_nama"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "periode-akuntansi",
        "table": "periode_akuntansi",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tahun",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "bulan",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "status",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "OPEN",
                    "CLOSED"
                ]
            },
            {
                "name": "closed_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "closed_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "status"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "jurnal",
        "table": "jurnal",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "no_jurnal",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "company_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "company",
                "nullable": true
            },
            {
                "name": "tipe",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "KAS",
                    "BANK",
                    "UMUM",
                    "OTOMATIS"
                ]
            },
            {
                "name": "tgl_transaksi",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "akun_kas_bank_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "akun",
                "nullable": true
            },
            {
                "name": "arah",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "catatan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "source_type",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "source_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_void",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "reversal_of_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "jurnal",
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [
            "no_jurnal",
            "tipe",
            "arah",
            "source_type"
        ],
        "children": [
            {
                "key": "detail",
                "table": "jurnal_detail",
                "fk": "jurnal_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "jurnal-detail",
        "table": "jurnal_detail",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "jurnal_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "jurnal"
            },
            {
                "name": "line_no",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "akun"
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "tgl_transaksi",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "debit",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "kredit",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "deskripsi",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "reference",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "reference"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "rekonsiliasi-bank",
        "table": "rekonsiliasi_bank",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "akun_bank_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "akun"
            },
            {
                "name": "tgl_rekonsiliasi",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "saldo_awal",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_debit",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_kredit",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "saldo_akhir",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "total_outstanding",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "jumlah_transaksi",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            },
            {
                "name": "updated_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [],
        "children": [
            {
                "key": "detail",
                "table": "rekonsiliasi_bank_detail",
                "fk": "rekonsiliasi_id"
            }
        ],
        "readOnly": true
    },
    {
        "slug": "rekonsiliasi-bank-detail",
        "table": "rekonsiliasi_bank_detail",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "rekonsiliasi_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "rekonsiliasi_bank"
            },
            {
                "name": "jurnal_detail_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "jurnal_detail"
            },
            {
                "name": "no_cek_giro",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "no_cek_giro"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "default-akun",
        "table": "default_akun",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": [
            "port_id",
            "kode_setting"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "port"
            },
            {
                "name": "kode_setting",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": true
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "akun"
            }
        ],
        "searchable": [
            "kode_setting"
        ],
        "children": []
    },
    {
        "slug": "default-akun-kas-bank",
        "table": "default_akun_kas_bank",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": [
            "port_id",
            "jenis",
            "akun_id"
        ],
        "fields": [
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "port"
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": true,
                "enum": [
                    "KAS",
                    "BANK"
                ]
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "akun"
            },
            {
                "name": "urutan",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "jenis"
        ],
        "children": []
    },
    {
        "slug": "laporan-grup",
        "table": "laporan_grup",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "jenis",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "NERACA",
                    "LABA_RUGI"
                ]
            },
            {
                "name": "kode_grup",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "urutan",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "jenis",
            "kode_grup",
            "nama"
        ],
        "children": [
            {
                "key": "akun",
                "table": "laporan_grup_akun",
                "fk": "grup_id"
            }
        ]
    },
    {
        "slug": "laporan-grup-akun",
        "table": "laporan_grup_akun",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": [
            "grup_id",
            "akun_id"
        ],
        "fields": [
            {
                "name": "grup_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "laporan_grup"
            },
            {
                "name": "akun_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": true,
                "fk": "akun"
            },
            {
                "name": "urutan",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "akun-eliminasi",
        "table": "akun_eliminasi",
        "module": "accounting",
        "section": "ACCOUNTING",
        "pk": "akun_id",
        "fields": [
            {
                "name": "akun_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": true,
                "fk": "akun"
            },
            {
                "name": "keterangan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            }
        ],
        "searchable": [
            "keterangan"
        ],
        "children": []
    },
    {
        "slug": "shift",
        "table": "shift",
        "module": "absensi",
        "section": "ABSENSI",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "kode",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "nama",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "jam_masuk",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "jam_pulang",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "toleransi_telat_menit",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "lintas_hari",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "is_aktif",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            }
        ],
        "searchable": [
            "kode",
            "nama",
            "jam_masuk",
            "jam_pulang"
        ],
        "children": [
            {
                "key": "roster",
                "table": "shift_roster",
                "fk": "shift_id"
            }
        ]
    },
    {
        "slug": "shift-roster",
        "table": "shift_roster",
        "module": "absensi",
        "section": "ABSENSI",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "employee_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "employee"
            },
            {
                "name": "work_date",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "shift_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "shift",
                "nullable": true
            },
            {
                "name": "is_libur",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "created_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "fk": "app_user",
                "nullable": true
            }
        ],
        "searchable": [],
        "children": []
    },
    {
        "slug": "attendance",
        "table": "attendance",
        "module": "absensi",
        "section": "ABSENSI",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "employee_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "employee"
            },
            {
                "name": "work_date",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "roster_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "shift_roster",
                "nullable": true
            },
            {
                "name": "shift_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "shift",
                "nullable": true
            },
            {
                "name": "port_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "port"
            },
            {
                "name": "check_in_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_in_lat",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_in_lng",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_in_jarak_m",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_in_dalam_radius",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_in_foto",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_out_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_out_lat",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_out_lng",
                "type": "decimal",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_out_jarak_m",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_out_dalam_radius",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "check_out_foto",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "menit_telat",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "menit_pulang_cepat",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "status",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "HADIR",
                    "TELAT",
                    "ALPHA",
                    "IZIN",
                    "SAKIT",
                    "LIBUR",
                    "DINAS_LUAR"
                ]
            },
            {
                "name": "is_mock_location",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_rooted",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "device_info",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "is_manual",
                "type": "boolean",
                "required": false,
                "auto": false,
                "pk": false
            },
            {
                "name": "manual_by",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "app_user",
                "nullable": true
            },
            {
                "name": "manual_alasan",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            },
            {
                "name": "updated_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true,
                "nullable": true
            }
        ],
        "searchable": [
            "check_in_foto",
            "check_out_foto",
            "status",
            "device_info"
        ],
        "children": [],
        "readOnly": true
    },
    {
        "slug": "approval-request",
        "table": "approval_request",
        "module": "absensi",
        "section": "ABSENSI",
        "pk": "id",
        "fields": [
            {
                "name": "id",
                "type": "integer",
                "required": false,
                "auto": true,
                "pk": true
            },
            {
                "name": "employee_id",
                "type": "integer",
                "required": true,
                "auto": false,
                "pk": false,
                "fk": "employee"
            },
            {
                "name": "tipe",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false,
                "enum": [
                    "IZIN",
                    "IZIN_TELAT",
                    "SAKIT",
                    "DINAS_LUAR"
                ]
            },
            {
                "name": "attendance_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "attendance",
                "nullable": true
            },
            {
                "name": "tgl_dari",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "tgl_sampai",
                "type": "date",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "alasan",
                "type": "string",
                "required": true,
                "auto": false,
                "pk": false
            },
            {
                "name": "lampiran_path",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "status",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "enum": [
                    "PENDING",
                    "APPROVED",
                    "REJECTED",
                    "CANCELLED"
                ]
            },
            {
                "name": "approver_id",
                "type": "integer",
                "required": false,
                "auto": false,
                "pk": false,
                "fk": "employee",
                "nullable": true
            },
            {
                "name": "approved_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "catatan_approver",
                "type": "string",
                "required": false,
                "auto": false,
                "pk": false,
                "nullable": true
            },
            {
                "name": "created_at",
                "type": "datetime",
                "required": false,
                "auto": false,
                "pk": false,
                "server": true
            }
        ],
        "searchable": [
            "tipe",
            "lampiran_path",
            "status"
        ],
        "children": [],
        "readOnly": true
    }
];

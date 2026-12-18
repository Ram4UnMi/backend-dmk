#!/usr/bin/env python3
"""Generate Express resource config + file database gabungan dari skema
   MySQL resmi atasan: database/dmk_schema.sql
   Run: python tools/generate.py"""
import re, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "database/dmk_schema.sql"
raw = SRC.read_text(encoding="utf-8")

# ---------- modul dari header seksi skema ----------
SECTION_MODULE = {
    1: "sistem", 2: "master-data",
    3: "rates", 4: "rates", 5: "rates", 6: "rates", 7: "rates", 8: "rates",
    9: "cargo", 10: "cargo", 11: "cargo",
    12: "finance", 13: "finance",
    14: "accounting", 15: "absensi",
}
table_section = {}   # table -> (nomor seksi, label seksi)
current_section = (0, "")
for m in re.finditer(r"--\s*(\d+)\.\s*([A-Z][A-Z0-9 \-&,()]+)\s*\n|CREATE TABLE (\w+)", raw):
    if m.group(1):
        current_section = (int(m.group(1)), m.group(2).strip())
    elif m.group(3):
        table_section[m.group(3)] = current_section

# ---------- strip komentar -- (quote-aware) ----------
lines = []
for line in raw.split("\n"):
    inq, cut = False, len(line)
    for i, ch in enumerate(line):
        if ch == "'":
            inq = not inq
        if not inq and ch == "-" and i + 1 < len(line) and line[i + 1] == "-":
            cut = i
            break
    lines.append(line[:cut])
sql = "\n".join(lines)

def split_top(s):
    parts, depth, cur, in_str = [], 0, "", False
    for ch in s:
        if ch == "'":
            in_str = not in_str
        if not in_str:
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
            elif ch == "," and depth == 0:
                parts.append(cur.strip()); cur = ""; continue
        cur += ch
    if cur.strip():
        parts.append(cur.strip())
    return parts

tables = {}
order = []
for m in re.finditer(r"CREATE TABLE (\w+) \((.*?)\n\) ENGINE", sql, re.S):
    name, body = m.group(1), m.group(2)
    t = {"columns": [], "pk": [], "fks": {}}
    for item in split_top(body):
        if item.startswith("PRIMARY KEY"):
            t["pk"] = [c.strip().strip("`") for c in re.search(r"\(([^)]+)\)", item).group(1).split(",")]
            continue
        if item.startswith(("FOREIGN KEY", "CONSTRAINT")):
            fm = re.search(r"FOREIGN KEY\s*\((\w+)\)\s+REFERENCES\s+(\w+)\((\w+)\)(\s+ON DELETE CASCADE)?", item)
            if fm:
                t["fks"][fm.group(1)] = {"ref_table": fm.group(2), "ref_col": fm.group(3), "cascade": bool(fm.group(4))}
            continue
        if item.startswith(("UNIQUE", "KEY", "INDEX", "CHECK", "FULLTEXT")):
            continue
        cm = re.match(r"`?(\w+)`?\s+(BIGINT|INT|SMALLINT|TINYINT|DECIMAL|VARCHAR|CHAR|TEXT|DATETIME|TIMESTAMP|DATE|TIME|ENUM|JSON)\s*(\((?:[^()]|\([^()]*\))*\))?(.*)$", item, re.S)
        if not cm:
            print("SKIP:", name, item[:70]); continue
        col, typ, args, rest = cm.group(1), cm.group(2), cm.group(3) or "", cm.group(4) or ""
        c = {"name": col, "mysql_type": typ, "args": args,
             "not_null": "NOT NULL" in rest,
             "auto": "AUTO_INCREMENT" in rest or " STORED" in rest or " VIRTUAL" in rest,
             "has_default": "DEFAULT" in rest,
             "pk": "PRIMARY KEY" in rest,
             "enum": None}
        if typ == "ENUM":
            c["enum"] = re.findall(r"'([^']*)'", args)
        if c["pk"]:
            t["pk"] = [col]
        if col in t["fks"] or True:
            pass
        t["columns"].append(c)
    # FK juga bisa tertulis inline di kolom? skema ini memakai baris FOREIGN KEY terpisah.
    for c in t["columns"]:
        if c["name"] in t["fks"]:
            c["fk"] = t["fks"][c["name"]]["ref_table"]
    tables[name] = t
    order.append(name)

print(f"parsed {len(tables)} tables")

# ---------- resources.js ----------
def js_type(c):
    t = c["mysql_type"]
    if t in ("BIGINT", "INT", "SMALLINT"):
        return "integer"
    if t == "TINYINT":
        return "boolean" if c["args"] == "(1)" else "integer"
    if t == "DECIMAL":
        return "decimal"
    if t == "DATE":
        return "date"
    if t in ("DATETIME", "TIMESTAMP"):
        return "datetime"
    return "string"

# relasi anak: FK ke parent + nama diawali nama parent + '_' + PK parent tunggal
BUKAN_ANAK = {"akun_saldo_awal", "akun_eliminasi"}
children_of = {n: [] for n in order}
for child_name in order:
    if child_name in BUKAN_ANAK:
        continue
    ct = tables[child_name]
    for col, fk in ct["fks"].items():
        parent = fk["ref_table"]
        if parent == child_name or parent not in tables:
            continue
        if not child_name.startswith(parent + "_"):
            continue
        if len(tables[parent]["pk"]) != 1 or tables[parent]["pk"][0] != fk["ref_col"]:
            continue
        key = child_name[len(parent) + 1:]
        children_of[parent].append({"key": key, "table": child_name, "fk": col})

SERVER_FIELDS = {"created_at", "updated_at", "created_by", "updated_by"}
SERVER_FIELDS_BY_TABLE = {
    "app_user": {"failed_login_count", "locked_until", "last_login_at", "password_changed_at"},
    "konsumen": {"kode", "saldo_awal_deposit"},
    "vendor": {"kode"}, "vendor_ra": {"kode"}, "port": {"kode"}, "group_maskapai": {"kode"},
    "maskapai": {"kode"}, "jenis_specific_cargo": {"kode"},
    "akun": {"normal_balance", "statement", "level", "is_postable"},
    "checklist_incoming": {"tt_incoming_id"},
}
IMMUTABLE_BY_TABLE = {
    "akun": {"no_akun", "parent_id", "tipe_akun"},
}
READ_ONLY_TABLES = {
    "document_counter",
    "promo_maskapai", "promo_maskapai_kota",
    "stok_smu_batch", "stok_smu", "tt_outgoing", "tt_outgoing_barang", "tt_outgoing_biaya",
    "tt_outgoing_checklist", "tt_outgoing_warehouse", "tt_incoming", "tt_incoming_smu",
    "pembayaran_tunai", "pembayaran_tunai_detail", "penagihan", "penagihan_detail", "penagihan_detail_biaya",
    "penagihan_koreksi", "penagihan_koreksi_detail", "pembayaran", "pembayaran_rincian", "pembayaran_detail",
    "deposit", "checklist_maskapai", "checklist_do",
    "periode_akuntansi", "jurnal", "jurnal_detail", "rekonsiliasi_bank", "rekonsiliasi_bank_detail",
    "attendance", "approval_request",
    "app_user", "menu", "aksi", "menu_aksi", "role_permission", "user_port_access",
}
INTERNAL_TABLES = {"auth_refresh_token", "audit_log"}
missing = (READ_ONLY_TABLES | INTERNAL_TABLES | BUKAN_ANAK | set(SERVER_FIELDS_BY_TABLE) | set(IMMUTABLE_BY_TABLE)) - set(tables)
assert not missing, f"tabel tidak ada di skema: {missing}"

resources = []
for n in order:
    if n in INTERNAL_TABLES:
        continue
    t = tables[n]
    sec_num, sec_label = table_section.get(n, (0, ""))
    fields = []
    for c in t["columns"]:
        f = {"name": c["name"], "type": js_type(c),
             "required": bool(c["not_null"] and not c["auto"] and not c["has_default"]),
             "auto": c["auto"], "pk": c["name"] in t["pk"]}
        if c["name"] in SERVER_FIELDS or c["name"] in SERVER_FIELDS_BY_TABLE.get(n, set()):
            f["server"] = True
        if c["name"] in IMMUTABLE_BY_TABLE.get(n, set()):
            f["immutable"] = True
        if c.get("fk"):
            f["fk"] = c["fk"]
        if c["enum"]:
            f["enum"] = c["enum"]
        if not (c["not_null"] or c["name"] in t["pk"] or c["auto"]):
            f["nullable"] = True
        fields.append(f)
    r = {
        "slug": n.replace("_", "-"), "table": n,
        "module": SECTION_MODULE.get(sec_num, "lainnya"),
        "section": sec_label,
        "pk": t["pk"][0] if len(t["pk"]) == 1 else (t["pk"] or None),
        "fields": fields,
        "searchable": [c["name"] for c in t["columns"] if js_type(c) == "string" and c["mysql_type"] != "TEXT"],
        "children": sorted(children_of[n], key=lambda x: x["key"]),
    }
    if n in READ_ONLY_TABLES:
        r["readOnly"] = True
    sens = [c["name"] for c in t["columns"] if c["name"] == "password_hash"]
    if sens:
        r["sensitive"] = sens
    resources.append(r)

js = "// AUTO-GENERATED oleh tools/generate.py dari database/dmk_schema.sql — jangan edit manual.\n"
js += "module.exports = " + json.dumps(resources, indent=1) + ";\n"
(ROOT / "src/config/resources.js").write_text(js, encoding="utf-8")
n_children = sum(len(r["children"]) for r in resources)
print(f"wrote src/config/resources.js ({len(resources)} resources, {n_children} relasi anak)")

# ---------- file database gabungan ----------
combined = """-- =====================================================================
-- DMK ERP - FILE IMPOR DATABASE (MySQL 8.0+ / MariaDB 10.4+)
-- Isi: skema resmi dari atasan (dmk_schema.sql, apa adanya)
--      + tabel backend idempotency_keys + data awal (data_awal.sql).
-- Impor file ini saja sudah cukup (database dmk_erp dibuat otomatis).
-- =====================================================================
CREATE DATABASE IF NOT EXISTS dmk_erp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dmk_erp;

"""
combined += raw
if not combined.endswith("\n"):
    combined += "\n"
combined += """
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
"""
combined += "\n" + (ROOT / "database/data_awal.sql").read_text(encoding="utf-8")
(ROOT / "database/dmk_erp_mysql.sql").write_text(combined, encoding="utf-8")
(ROOT / "database/dmk_schema.sql").write_text(raw, encoding="utf-8")
print("wrote database/dmk_erp_mysql.sql + database/dmk_schema.sql")

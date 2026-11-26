const { pool, withTransaction } = require('../config/db');
const { ApiError } = require('../utils/http');
const { pickFields, parsePagination, buildWhere, buildOrder, coerce } = require('../utils/query');
const resources = require('../config/resources');

const byTable = new Map(resources.map((r) => [r.table, r]));

function pkCols(resource) {
  if (!resource.pk) return [];
  return Array.isArray(resource.pk) ? resource.pk : [resource.pk];
}

/** Ubah parameter :id menjadi pasangan kolom PK. PK komposit: nilai digabung koma
 *  sesuai urutan kolom PK, contoh role-permission/1,2,VIEW. */
function parseId(resource, raw) {
  const cols = pkCols(resource);
  const parts = String(raw).split(',');
  if (parts.length !== cols.length) {
    throw new ApiError(422, 'VALIDATION_ERROR',
      `Resource ini punya primary key ${cols.length} kolom (${cols.join(', ')}); kirim id sebagai nilai yang digabung koma.`);
  }
  const fieldMap = new Map(resource.fields.map((f) => [f.name, f]));
  return cols.map((col, i) => ({ col, value: coerce(fieldMap.get(col), parts[i]) }));
}

function pkWhere(resource, raw) {
  const pairs = parseId(resource, raw);
  return {
    clause: pairs.map((p) => `\`${p.col}\` = ?`).join(' AND '),
    params: pairs.map((p) => p.value),
    pairs,
  };
}

function stripSensitive(resource, row) {
  if (!row || !resource.sensitive) return row;
  const copy = { ...row };
  for (const f of resource.sensitive) delete copy[f];
  return copy;
}

async function list(resource, query) {
  const { page, limit, offset } = parsePagination(query);
  const { where, params } = buildWhere(resource, query);
  const order = buildOrder(resource, query);
  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM \`${resource.table}\`${where}`, params);
  const [rows] = await pool.query(
    `SELECT * FROM \`${resource.table}\`${where}${order} LIMIT ? OFFSET ?`,
    [...params, limit, offset]);
  const total = Number(countRow.total);
  return {
    rows: rows.map((r) => stripSensitive(resource, r)),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function getChildren(conn, resource, parentPkValue) {
  const out = {};
  for (const child of resource.children || []) {
    const [rows] = await conn.query(
      `SELECT * FROM \`${child.table}\` WHERE \`${child.fk}\` = ?`, [parentPkValue]);
    const childResource = byTable.get(child.table);
    out[child.key] = rows.map((r) => stripSensitive(childResource, r));
  }
  return out;
}

async function getById(resource, id, include) {
  const { clause, params } = pkWhere(resource, id);
  const [rows] = await pool.query(
    `SELECT * FROM \`${resource.table}\` WHERE ${clause}`, params);
  if (!rows.length) throw new ApiError(404, 'NOT_FOUND', `Data ${resource.slug} dengan id ${id} tidak ditemukan.`);
  const row = stripSensitive(resource, rows[0]);
  if (include === 'children' && (resource.children || []).length && pkCols(resource).length === 1) {
    Object.assign(row, await getChildren(pool, resource, rows[0][resource.pk]));
  }
  return row;
}

async function insertChildren(conn, resource, parentPkValue, body) {
  for (const child of resource.children || []) {
    const items = body[child.key];
    if (!Array.isArray(items)) continue;
    const childResource = byTable.get(child.table);
    for (const item of items) {
      // FK anak diisi dari parent — ikutkan sejak validasi agar tidak dianggap kurang.
      const data = pickFields(childResource, { ...item, [child.fk]: parentPkValue });
      data[child.fk] = parentPkValue;
      const cols = Object.keys(data);
      if (!cols.length) continue;
      const [result] = await conn.query(
        `INSERT INTO \`${child.table}\` (${cols.map((c) => `\`${c}\``).join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
        cols.map((c) => data[c]));
      // Cucu (detail dari detail, mis. penagihan_detail_biaya) ikut disimpan rekursif.
      const childPkCols = pkCols(childResource);
      if (childPkCols.length === 1 && (childResource.children || []).length) {
        const childPkValue = data[childPkCols[0]] !== undefined ? data[childPkCols[0]] : result.insertId;
        await insertChildren(conn, childResource, childPkValue, item);
      }
    }
  }
}

async function fetchRow(conn, resource, pkValueOrRaw) {
  if (pkCols(resource).length === 1) {
    const [rows] = await conn.query(
      `SELECT * FROM \`${resource.table}\` WHERE \`${resource.pk}\` = ?`, [pkValueOrRaw]);
    return rows[0];
  }
  const { clause, params } = pkWhere(resource, pkValueOrRaw);
  const [rows] = await conn.query(
    `SELECT * FROM \`${resource.table}\` WHERE ${clause}`, params);
  return rows[0];
}

async function create(resource, body) {
  const data = pickFields(resource, body || {});
  return withTransaction(async (conn) => {
    const cols = Object.keys(data);
    if (!cols.length && !(resource.children || []).length)
      throw new ApiError(422, 'VALIDATION_ERROR', 'Tidak ada field yang dikirim.');
    let pkRaw = null;
    if (cols.length) {
      const [result] = await conn.query(
        `INSERT INTO \`${resource.table}\` (${cols.map((c) => `\`${c}\``).join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
        cols.map((c) => data[c]));
      if (pkCols(resource).length === 1) {
        pkRaw = data[resource.pk] !== undefined ? data[resource.pk] : result.insertId;
      } else {
        pkRaw = pkCols(resource).map((c) => data[c]).join(',');
      }
    }
    if (pkCols(resource).length === 1)
      await insertChildren(conn, resource, pkRaw, body || {});
    const row = stripSensitive(resource, await fetchRow(conn, resource, pkRaw));
    if (row && (resource.children || []).length && pkCols(resource).length === 1)
      Object.assign(row, await getChildren(conn, resource, pkRaw));
    return row;
  });
}

async function update(resource, id, body, { partial = false } = {}) {
  const data = pickFields(resource, body || {}, { partial });
  return withTransaction(async (conn) => {
    const { clause, params } = pkWhere(resource, id);
    const [existing] = await conn.query(
      `SELECT * FROM \`${resource.table}\` WHERE ${clause}`, params);
    if (!existing.length) throw new ApiError(404, 'NOT_FOUND', `Data ${resource.slug} dengan id ${id} tidak ditemukan.`);
    const pkSet = new Set(pkCols(resource));
    const setCols = Object.keys(data).filter((c) => !pkSet.has(c));
    if (setCols.length) {
      await conn.query(
        `UPDATE \`${resource.table}\` SET ${setCols.map((c) => `\`${c}\` = ?`).join(',')} WHERE ${clause}`,
        [...setCols.map((c) => data[c]), ...params]);
    }
    // Bila array anak dikirim, anak lama diganti seluruhnya (replace semantics).
    if (pkCols(resource).length === 1) {
      for (const child of resource.children || []) {
        if (Array.isArray((body || {})[child.key])) {
          await conn.query(`DELETE FROM \`${child.table}\` WHERE \`${child.fk}\` = ?`, [existing[0][resource.pk]]);
        }
      }
      await insertChildren(conn, resource, existing[0][resource.pk], body || {});
    }
    const row = stripSensitive(resource, await fetchRow(conn, resource, id));
    if (row && (resource.children || []).length && pkCols(resource).length === 1)
      Object.assign(row, await getChildren(conn, resource, existing[0][resource.pk]));
    return row;
  });
}

async function remove(resource, id) {
  const { clause, params } = pkWhere(resource, id);
  const [result] = await pool.query(
    `DELETE FROM \`${resource.table}\` WHERE ${clause}`, params);
  if (!result.affectedRows) throw new ApiError(404, 'NOT_FOUND', `Data ${resource.slug} dengan id ${id} tidak ditemukan.`);
  return { deleted: true, id };
}

module.exports = { list, getById, create, update, remove };

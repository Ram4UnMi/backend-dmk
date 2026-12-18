"use strict";
const mysql = require('mysql2/promise');
const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'dmk_erp',
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL_LIMIT || 10),
    queueLimit: 100,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    decimalNumbers: false, // DECIMAL dikembalikan sebagai string agar presisi uang aman
    dateStrings: true, // DATE/DATETIME dikembalikan sebagai string 'YYYY-MM-DD'
    typeCast(field, next) {
        if (field.type === 'TINY' && field.length === 1) {
            const v = field.string();
            return v === null ? null : v === '1';
        }
        return next();
    },
});
pool.on('connection', (conn) => {
    conn.query("SET time_zone = '+00:00'", (err) => {
        if (err)
            conn.destroy();
    });
});
/** Jalankan fn(conn) di dalam satu transaksi; commit bila sukses, rollback bila error. */
async function withTransaction(fn) {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const result = await fn(conn);
        await conn.commit();
        return result;
    }
    catch (err) {
        await conn.rollback();
        throw err;
    }
    finally {
        conn.release();
    }
}
module.exports = { pool, withTransaction };

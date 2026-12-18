"use strict";
const app = require('./app');
const { pool } = require('./config/db');
const PORT = Number(process.env.PORT || 3000);
const server = app.listen(PORT, () => {
    console.log(`DMK ERP API jalan di http://localhost:${PORT}`);
    console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});
async function shutdown(signal) {
    console.log(`${signal} diterima, menutup server...`);
    server.close(async () => {
        await pool.end();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

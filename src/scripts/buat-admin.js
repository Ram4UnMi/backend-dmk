"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const db_1 = require("../config/db");
const pengguna_1 = require("../auth/pengguna");
async function main() {
    const [username, portInisial] = process.argv.slice(2);
    if (!username || !portInisial) {
        console.error('Pemakaian: npm run buat-admin -- <username> <inisial_port>   contoh: npm run buat-admin -- admin SUB01');
        process.exitCode = 1;
        return;
    }
    try {
        const { password_sementara } = await (0, pengguna_1.buatAdmin)(username, portInisial);
        console.log(`Admin "${username}" dibuat.`);
        console.log(`Password sementara (hanya ditampilkan sekali, wajib diganti saat login pertama): ${password_sementara}`);
    }
    catch (err) {
        const e = err;
        console.error(e.message, e.details ? JSON.stringify(e.details) : '');
        process.exitCode = 1;
    }
    finally {
        await db_1.pool.end();
    }
}
main();

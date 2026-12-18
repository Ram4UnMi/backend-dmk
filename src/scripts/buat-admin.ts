import 'dotenv/config';
import { pool } from '../config/db';
import { buatAdmin } from '../auth/pengguna';

async function main() {
  const [username, portInisial] = process.argv.slice(2);
  if (!username || !portInisial) {
    console.error('Pemakaian: npm run buat-admin -- <username> <inisial_port>   contoh: npm run buat-admin -- admin SUB01');
    process.exitCode = 1;
    return;
  }
  try {
    const { password_sementara } = await buatAdmin(username, portInisial);
    console.log(`Admin "${username}" dibuat.`);
    console.log(`Password sementara (hanya ditampilkan sekali, wajib diganti saat login pertama): ${password_sementara}`);
  } catch (err) {
    const e = err as { message: string; details?: unknown };
    console.error(e.message, e.details ? JSON.stringify(e.details) : '');
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();

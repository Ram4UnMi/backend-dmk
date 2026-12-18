"use strict";
const rateLimit = require('express-rate-limit');
// ============================================================================
// Rate Limit DMK ERP — 4 lapis (semua bisa diatur dari .env):
//   1. globalLimiter : semua request /api            (default 1000 / 15 menit)
//   2. writeLimiter  : POST/PUT/PATCH/DELETE saja    (default  300 / 15 menit)
//   3. strictLimiter : endpoint sensitif             (default   30 / 1 menit)
//                      -> dipasang di app.js pada /api/v1/document-counter
//   4. authLimiter   : percobaan login GAGAL saja    (default   20 / 15 menit)
//                      -> siap pasang saat endpoint login dibuat:
//                         app.use('/api/v1/auth', authLimiter);
// Penyimpanan hitungan: memori proses (bawaan express-rate-limit) — cukup
// untuk satu instance Laragon/localhost. Untuk produksi multi-instance,
// ganti store-nya ke Redis (package rate-limit-redis) tanpa mengubah kode lain.
// ============================================================================
const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 900000); // 15 menit
// Kunci penghitung: per user bila request sudah terautentikasi (req.user
// diisi middleware auth), selain itu per IP. Alamat IPv6 dikelompokkan per
// subnet /64 (4 grup pertama) agar satu pengguna tidak bisa menghindari
// batas hanya dengan berganti alamat di subnet yang sama.
function keyGenerator(req) {
    if (req.user && req.user.id != null)
        return `user:${req.user.id}`;
    let ip = req.ip || 'unknown';
    if (ip.startsWith('::ffff:'))
        ip = ip.slice(7); // IPv4 yang terbungkus IPv6
    if (ip.includes(':'))
        ip = `${ip.split(':').slice(0, 4).join(':')}::/64`;
    return `ip:${ip}`;
}
// Respons 429 mengikuti format envelope backend + membawa requestId,
// dan pelanggaran dicatat ke log server.
function makeHandler(max, windowLabel) {
    return (req, res) => {
        console.warn(`[rate-limit] ${req.method} ${req.originalUrl} dari ${req.ip} melewati batas ${max} per ${windowLabel}`);
        res.status(429).json({
            success: false,
            error: {
                code: 'RATE_LIMITED',
                message: `Terlalu banyak permintaan (maks ${max} per ${windowLabel}). Coba lagi nanti.`,
            },
            requestId: req.id,
        });
    };
}
const base = {
    standardHeaders: 'draft-7', // header RateLimit-Limit / -Remaining / -Reset
    legacyHeaders: false,
    keyGenerator,
};
/** 1) Limiter global: semua request ke /api. */
const globalLimiter = rateLimit({
    ...base,
    windowMs,
    limit: Number(process.env.RATE_LIMIT_GLOBAL || 1000),
    handler: makeHandler(Number(process.env.RATE_LIMIT_GLOBAL || 1000), '15 menit'),
});
/** 2) Limiter operasi tulis: hanya POST/PUT/PATCH/DELETE yang dihitung. */
const writeLimiter = rateLimit({
    ...base,
    windowMs,
    limit: Number(process.env.RATE_LIMIT_WRITE || 300),
    skip: (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
    handler: makeHandler(Number(process.env.RATE_LIMIT_WRITE || 300), '15 menit'),
});
/** 3) Limiter ketat per menit: endpoint sensitif (document-counter/next, dll). */
const strictLimiter = rateLimit({
    ...base,
    windowMs: 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_STRICT || 30),
    handler: makeHandler(Number(process.env.RATE_LIMIT_STRICT || 30), '1 menit'),
});
/** 4) Limiter login: hanya percobaan yang GAGAL yang dihitung (anti brute force). */
const authLimiter = rateLimit({
    ...base,
    windowMs,
    limit: Number(process.env.RATE_LIMIT_AUTH || 20),
    skipSuccessfulRequests: true,
    handler: makeHandler(Number(process.env.RATE_LIMIT_AUTH || 20), '15 menit'),
});
module.exports = { globalLimiter, writeLimiter, strictLimiter, authLimiter };

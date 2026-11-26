const rateLimit = require('express-rate-limit');

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 900000); // 15 menit

function limitMessage(max) {
  return {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: `Terlalu banyak permintaan (maks ${max} per ${Math.round(windowMs / 60000)} menit per IP). Coba lagi nanti.`,
    },
  };
}

const globalLimiter = rateLimit({
  windowMs,
  limit: Number(process.env.RATE_LIMIT_GLOBAL || 1000),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limitMessage(process.env.RATE_LIMIT_GLOBAL || 1000),
});

/** Limiter lebih ketat khusus operasi tulis (POST/PUT/PATCH/DELETE). */
const writeLimiter = rateLimit({
  windowMs,
  limit: Number(process.env.RATE_LIMIT_WRITE || 300),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
  message: limitMessage(process.env.RATE_LIMIT_WRITE || 300),
});

module.exports = { globalLimiter, writeLimiter };

const crypto = require('crypto');
const { pool } = require('../config/db');
const { ApiError } = require('../utils/http');

/**
 * Idempotency untuk operasi tulis.
 * Frontend mengirim header  Idempotency-Key: <uuid unik per aksi>.
 * - Request pertama diproses normal, responsnya disimpan (24 jam).
 * - Request ulang dengan key + body yang sama -> respons yang sama
 *   diputar ulang (header Idempotent-Replay: true), tanpa efek ganda.
 * - Key yang sama dengan body berbeda -> 409.
 * Tanpa header, middleware ini tidak melakukan apa-apa.
 */
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
let lastCleanup = 0;

async function cleanupExpired() {
  const now = Date.now();
  if (now - lastCleanup < 3600_000) return;
  lastCleanup = now;
  try { await pool.query('DELETE FROM idempotency_keys WHERE expires_at < NOW()'); } catch { /* abaikan */ }
}

async function idempotency(req, res, next) {
  const key = req.get('Idempotency-Key');
  if (!key || !WRITE_METHODS.has(req.method)) return next();
  if (key.length > 100) return next(new ApiError(422, 'VALIDATION_ERROR', 'Idempotency-Key maksimal 100 karakter.'));

  const path = req.originalUrl.split('?')[0];
  const hash = crypto.createHash('sha256')
    .update(req.method + ' ' + path + ' ' + JSON.stringify(req.body || {}))
    .digest('hex');

  try {
    await cleanupExpired();
    const [rows] = await pool.query(
      'SELECT * FROM idempotency_keys WHERE idempotency_key = ? AND method = ? AND path = ? AND expires_at > NOW()',
      [key, req.method, path]);
    if (rows.length) {
      const stored = rows[0];
      if (stored.request_hash !== hash) {
        return next(new ApiError(409, 'IDEMPOTENCY_KEY_REUSED',
          'Idempotency-Key yang sama dipakai untuk request yang berbeda.'));
      }
      if (stored.response_status && stored.response_body) {
        res.set('Idempotent-Replay', 'true');
        return res.status(stored.response_status).type('application/json').send(stored.response_body);
      }
      return next(new ApiError(409, 'IDEMPOTENCY_IN_PROGRESS',
        'Request dengan Idempotency-Key ini sedang diproses.'));
    }

    // Tangkap respons untuk disimpan.
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      const status = res.statusCode;
      if (status < 500) {
        const ttl = Number(process.env.IDEMPOTENCY_TTL_HOURS || 24);
        pool.query(
          `INSERT IGNORE INTO idempotency_keys
             (idempotency_key, method, path, request_hash, response_status, response_body, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))`,
          [key, req.method, path, hash, status, JSON.stringify(body), ttl]
        ).catch(() => { /* abaikan */ });
      }
      return originalJson(body);
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { idempotency };

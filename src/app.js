require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const { pool } = require('./config/db');
const { buildSpec } = require('./config/swagger');
const resources = require('./config/resources');
const { globalLimiter, writeLimiter, strictLimiter } = require('./middleware/rateLimit');
const { idempotency } = require('./middleware/idempotency');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { buildResourceRoutes } = require('./routes/resources');
const saldoRouter = require('./routes/saldo');
const counterRouter = require('./routes/counter');
const { allowedOrigins } = require('./config/origins');
const { authRouter } = require('./auth/routes');
const { requireAuth } = require('./auth/middleware');
const { penggunaRouter } = require('./auth/pengguna');
const { hakAksesRouter } = require('./auth/hak-akses');
const { auditRouter } = require('./auth/audit');
const { tolakSemua } = require('./auth/izin');
const { ttOutgoingRouter, ttIncomingRouter, cargoRouter } = require('./routes/cargo');
const { ratesRouter } = require('./routes/rates');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY || 0));

// Request ID untuk tracing di setiap respons & log
app.use((req, res, next) => {
  req.id = req.get('X-Request-Id') || crypto.randomUUID();
  res.set('X-Request-Id', req.id);
  next();
});

app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Health check (tanpa rate limit)
app.get('/health', async (req, res) => {
  let db = 'up';
  try { await pool.query('SELECT 1'); } catch { db = 'down'; }
  res.status(db === 'up' ? 200 : 503).json({
    success: db === 'up',
    data: { status: 'ok', database: db, uptime_s: Math.round(process.uptime()) },
    requestId: req.id,
  });
});

app.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'DMK ERP API',
      version: '1.0.0',
      docs: '/api-docs',
      health: '/health',
      modules: {
        sistem: '/api/v1/auth/login, /api/v1/pengguna, /api/v1/hak-akses/matriks, /api/v1/app-role, ...',
        'master-data': '/api/v1/kota, /api/v1/port, /api/v1/konsumen, /api/v1/maskapai, ...',
        rates: '/api/v1/rate-maskapai-pokok, /api/v1/rate-maskapai-jual, ...',
        cargo: '/api/v1/tt-outgoing, /api/v1/tt-incoming, /api/v1/stok-smu, ...',
        finance: '/api/v1/penagihan, /api/v1/pembayaran, /api/v1/saldo/deposit, ...',
        accounting: '/api/v1/jurnal, /api/v1/akun, ...',
        absensi: '/api/v1/shift, /api/v1/attendance, ...',
      },
      total_resources: resources.length,
    },
    requestId: req.id,
  });
});

// Dokumentasi Swagger untuk tim frontend
if (process.env.NODE_ENV !== 'production' || process.env.SWAGGER_ENABLED === 'true') {
  const spec = buildSpec();
  app.get('/api-docs.json', (req, res) => res.json(spec));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec, { explorer: true }));
}

// API v1: rate limit global -> rate limit tulis -> auth (publik) -> wajib login -> pengguna -> idempotency -> routes
app.use('/api', globalLimiter, writeLimiter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1', requireAuth);
app.use('/api/v1/pengguna', penggunaRouter);
app.use('/api/v1', idempotency);
app.use('/api/v1/saldo', saldoRouter);
app.use('/api/v1/hak-akses', hakAksesRouter);
app.use('/api/v1/audit-log', auditRouter);
app.use('/api/v1/document-counter', strictLimiter, tolakSemua, counterRouter);
app.use('/api/v1/tt-outgoing', ttOutgoingRouter);
app.use('/api/v1/tt-incoming', ttIncomingRouter);
app.use('/api/v1', cargoRouter);
app.use('/api/v1', ratesRouter);
app.use('/api/v1', buildResourceRoutes());

app.use(notFound);
app.use(errorHandler);

module.exports = app;

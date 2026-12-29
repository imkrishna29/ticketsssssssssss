/**
 * Midnight Event Ticket Booking System
 * DEMO MODE works without MongoDB / Gmail. Production requires full env config.
 */

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');

const { isDemoMode, connectDB, validateProductionEnv } = require('./src/config');
const { ensureDefaultSettings, ensureDefaultAdmin } = require('./src/bootstrap');
const { ensureCsrfToken, csrfProtection } = require('./src/auth');

const publicRoutes = require('./src/public');
const bookingRoutes = require('./src/bookings');
const adminRoutes = require('./src/admin');
const ticketRoutes = require('./src/tickets');

const app = express();
const PORT = process.env.PORT || 3000;

const ticketsDir = path.join(__dirname, 'public', 'tickets');
if (!fs.existsSync(ticketsDir)) {
  fs.mkdirSync(ticketsDir, { recursive: true });
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

app.use(cors({ origin: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many booking attempts. Please wait and try again.' },
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Too many login attempts. Please try again later.' },
});

app.use(generalLimiter);

const sessionSecret =
  process.env.SESSION_SECRET ||
  (isDemoMode()
    ? 'midnight-demo-secret-change-in-production-32chars'
    : null);

if (!sessionSecret) {
  console.error('SESSION_SECRET is required when DEMO_MODE=false');
  process.exit(1);
}

app.use(
  session({
    name: 'midnight.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' && !isDemoMode(),
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
);

app.use(express.static(path.join(__dirname, 'public'), { maxAge: isDemoMode() ? 0 : '1h' }));

app.use((req, res, next) => {
  res.locals.isDemoMode = isDemoMode();
  next();
});

app.use('/', publicRoutes);
app.use('/api/bookings', bookingLimiter, bookingRoutes);
// CSRF applied to admin API after session; login is exempt inside middleware
app.use('/api/admin/login', loginLimiter);
app.use('/api/admin', csrfProtection, adminRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/ticket', ticketRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mode: isDemoMode() ? 'DEMO' : 'PRODUCTION',
    time: new Date().toISOString(),
  });
});

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({ error: 'Invalid security token. Please refresh and try again.' });
  }
  const status = err.status || 500;
  if (req.path.startsWith('/api/')) {
    return res.status(status).json({
      error:
        isDemoMode() || process.env.NODE_ENV !== 'production'
          ? err.message
          : 'Internal server error',
    });
  }
  res.status(status).send('Something went wrong.');
});

async function start() {
  console.log('');
  console.log('═══════════════════════════════════════════════════');
  console.log('  MIDNIGHT EVENT — Ticket Booking System');
  console.log('═══════════════════════════════════════════════════');

  if (isDemoMode()) {
    console.log('  MODE: DEMO (in-memory store, no MongoDB / Gmail required)');
    console.log('  All data is lost on server restart.');
    console.log('  Set DEMO_MODE=false and configure .env for production.');
  } else {
    console.log('  MODE: PRODUCTION');
    validateProductionEnv();
    await connectDB();
  }

  await ensureDefaultSettings();
  await ensureDefaultAdmin();

  app.listen(PORT, () => {
    console.log(`  Server running at http://localhost:${PORT}`);
    console.log(`  Admin login: ${process.env.ADMIN_EMAIL || 'krishnasaxena315@gmail.com'}`);
    console.log('═══════════════════════════════════════════════════');
    console.log('');
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

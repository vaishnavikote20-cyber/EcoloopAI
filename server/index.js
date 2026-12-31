/**
 * Campus Reuse Hub — Express Server
 * Entry point: server/index.js
 *
 * What happens when this file runs:
 *  1. Load environment variables from .env
 *  2. Connect to MongoDB Atlas
 *  3. Set up Express with middleware
 *  4. Register all API routes
 *  5. Start listening on the configured port
 */

require('dotenv').config(); // Must be the very first line

const express    = require('express');
const cors       = require('cors');
const morgan     = require('morgan');
const connectDB  = require('./config/db');
const { getFirebaseAdmin } = require('./config/firebaseAdmin');

// ── Route files ────────────────────────────────────────────
const itemRoutes   = require('./routes/items');
const userRoutes   = require('./routes/users');
const reportRoutes = require('./routes/reports');
const orderRoutes  = require('./routes/orders');
const chatRoutes   = require('./routes/chat');
const adminRoutes  = require('./routes/admin');

// ── Create Express app ─────────────────────────────────────
const app = express();

// ══════════════════════════════════════
//  MIDDLEWARE
// ══════════════════════════════════════

// CORS — allow requests from configured frontend origins (supports comma-separated list)
const defaultProductionOrigins = [
  'https://www.ecoloopai.in',
  'https://ecoloopai.in',
];

const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...configuredOrigins, ...defaultProductionOrigins]));

app.use(cors({
  origin: (origin, callback) => {
    const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
    const isLocalDevOrigin =
      process.env.NODE_ENV !== 'production' &&
      normalizedOrigin &&
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(normalizedOrigin);
    if (
      !normalizedOrigin ||
      allowedOrigins.includes('*') ||
      allowedOrigins.includes(normalizedOrigin) ||
      isLocalDevOrigin
    ) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Parse incoming JSON request bodies
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded data (form submissions)
app.use(express.urlencoded({ extended: true }));

// HTTP request logger (shows method, URL, status, and response time)
// 'dev' format: colored output in development, concise and readable
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ══════════════════════════════════════
//  API ROUTES
// ══════════════════════════════════════

// Health check — useful to quickly verify the server is running
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '✅ Ecoloop AI API is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Mount route modules
app.use('/api/items',   itemRoutes);
app.use('/api/users',   userRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/orders',  orderRoutes);
app.use('/api/chat',    chatRoutes);
app.use('/api/admin',   adminRoutes);

// ══════════════════════════════════════
//  ERROR HANDLING
// ══════════════════════════════════════

// 404 — Route not found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// Global error handler — catches any unhandled errors
// The 4-parameter signature is required by Express to recognize this as an error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'An unexpected server error occurred.',
  });
});

// ══════════════════════════════════════
//  START SERVER
// ══════════════════════════════════════

// ══════════════════════════════════════
// START SERVER AFTER DATABASE CONNECTION
// ══════════════════════════════════════

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    const dbConnected = await connectDB();

    if (!dbConnected) {
      console.warn('⚠️  MongoDB Atlas is unreachable. Starting server with local persistent store fallback (server/data/localStore.json).');
    }

    getFirebaseAdmin();

    app.listen(PORT, () => {
      console.log('');
      console.log('==========================================');
      console.log('           Ecoloop AI — API Server');
      console.log('==========================================');
      console.log(`Server running: http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
      console.log(`Items API: http://localhost:${PORT}/api/items`);
      console.log(`Users API: http://localhost:${PORT}/api/users`);
      console.log(`Orders API: http://localhost:${PORT}/api/orders`);
      console.log(`Chat API: http://localhost:${PORT}/api/chat`);
      console.log(`Admin API: http://localhost:${PORT}/api/admin`);
      console.log(`Reports API: http://localhost:${PORT}/api/reports`);
      console.log(`Database: ${dbConnected ? 'MongoDB Atlas connected' : 'Local persistent fallback active'}`);
      console.log('');
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();

module.exports = app;


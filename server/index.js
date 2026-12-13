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

// ── Route files ────────────────────────────────────────────
const itemRoutes   = require('./routes/items');
const userRoutes   = require('./routes/users');
const reportRoutes = require('./routes/reports');

// ── Connect to MongoDB ─────────────────────────────────────
connectDB();

// ── Create Express app ─────────────────────────────────────
const app = express();

// ══════════════════════════════════════
//  MIDDLEWARE
// ══════════════════════════════════════

// CORS — allow requests from the React frontend
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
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
    message: '✅ Campus Reuse Hub API is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Mount route modules
app.use('/api/items',   itemRoutes);
app.use('/api/users',   userRoutes);
app.use('/api/reports', reportRoutes);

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
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║      Campus Reuse Hub — API Server       ║');
  console.log('╚══════════════════════════════════════════╝');
  console.log(`  🌍  Server running at  http://localhost:${PORT}`);
  console.log(`  🔗  Health check:     http://localhost:${PORT}/api/health`);
  console.log(`  📦  Items API:        http://localhost:${PORT}/api/items`);
  console.log(`  👤  Users API:        http://localhost:${PORT}/api/users`);
  console.log(`  🚩  Reports API:      http://localhost:${PORT}/api/reports`);
  console.log('');
});

module.exports = app;

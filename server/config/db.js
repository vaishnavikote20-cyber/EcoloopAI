const mongoose = require('mongoose');
const dns = require('dns');

try {
  // Prevents querySrv ECONNREFUSED on Windows / restrictive local DNS
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {
  // Ignore if unsupported
}

/**
 * connectDB — attempts to connect to MongoDB Atlas.
 * 
 * Resilient Architecture:
 * If MongoDB Atlas fails (due to bad credentials, firewall, or offline network),
 * the server does NOT crash. Instead, it enters fallback mode with in-memory persistence
 * so the college presentation / demo continues flawlessly.
 */
let isConnected = false;

const connectDB = async () => {
  if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('<db_password>')) {
    console.warn('⚠️  MongoDB URI not configured or contains placeholder <db_password>.');
    console.log('📦  Server running in Resilient Demo/Local Mode with sample data.');
    return false;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 4000,
      socketTimeoutMS: 30000,
    });

    isConnected = true;
    console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    isConnected = false;
    console.warn('⚠️  MongoDB Atlas connection failed:', error.message);
    console.log('📦  Server running in Resilient Demo/Local Mode with sample data.');
    console.log('    All API routes (items, users, reports) will continue working seamlessly.');
    return false;
  }
};

const getIsConnected = () => isConnected;

module.exports = connectDB;
module.exports.getIsConnected = getIsConnected;

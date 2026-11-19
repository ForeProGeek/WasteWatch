// ============================================
// WasteWatch - Server Entry Point
// Starts the HTTP server and handles graceful shutdown
// ============================================

import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import prisma from './config/database';

const PORT = parseInt(process.env.PORT || '5000', 10);

async function startServer(): Promise<void> {
  try {
    // Test database connection with retry
    let connected = false;
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        console.log(`Connecting to database (attempt ${attempt}/5)...`);
        await prisma.$connect();
        connected = true;
        console.log('✅ Connected to PostgreSQL database');
        break;
      } catch (err: any) {
        console.warn(`Database connection attempt ${attempt} failed: ${err.message}`);
        if (attempt === 5) throw err;
        await new Promise((r) => setTimeout(r, 2000));
      }
    }

    const server = app.listen(PORT, () => {
      console.log(`🚀 WasteWatch API server is running on http://localhost:${PORT}`);
      console.log(`🩺 Health check available at http://localhost:${PORT}/api/health`);
    });

    // Graceful shutdown handling
    const shutdown = async (signal: string) => {
      console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        console.log('🔒 Closed HTTP server.');
        await prisma.$disconnect();
        console.log('🔌 Disconnected from PostgreSQL.');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error('⚠️ Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();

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
    // Start HTTP server immediately so clients can connect without Network Error
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`WasteWatch API server running on http://localhost:${PORT}`);
      console.log(`Health check available at http://localhost:${PORT}/api/health`);
    });

    // Connect to PostgreSQL database in background with retry
    (async () => {
      for (let attempt = 1; attempt <= 5; attempt++) {
        try {
          console.log(`Connecting to database (attempt ${attempt}/5)...`);
          await prisma.$connect();
          console.log('[INFO] Connected to PostgreSQL database');
          break;
        } catch (err: any) {
          console.warn(`Database connection attempt ${attempt} failed: ${err.message}`);
          if (attempt < 5) {
            await new Promise((r) => setTimeout(r, 3000));
          } else {
            console.error('[ERROR] Failed to connect to database after 5 attempts.');
          }
        }
      }
    })();

    // Graceful shutdown handling
    const shutdown = async (signal: string) => {
      console.log(`\nReceived ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        console.log('Closed HTTP server.');
        await prisma.$disconnect();
        console.log('Disconnected from PostgreSQL.');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error('[WARN] Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    console.error('[ERROR] Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();

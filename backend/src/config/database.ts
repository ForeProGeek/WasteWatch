// ============================================
// WasteWatch - Prisma Client Singleton
// Ensures a single PrismaClient instance is
// reused across the application lifecycle.
// ============================================

import { PrismaClient } from '@prisma/client';

/**
 * Global declaration to persist the Prisma client across
 * hot-reloads in development (ts-node-dev / nodemon).
 */
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

/**
 * Create or reuse the PrismaClient singleton.
 * In development, the client is attached to `globalThis` so that
 * hot-reloads don't exhaust the database connection pool.
 */
const prisma: PrismaClient =
  globalThis.__prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'info', 'warn', 'error']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma;
}

export default prisma;

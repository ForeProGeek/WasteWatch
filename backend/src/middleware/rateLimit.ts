// ============================================
// WasteWatch - In-Memory Sliding Window Rate Limiter
// Protects authentication, upload, and API routes
// from brute-force and denial-of-service traffic.
// ============================================

import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyPrefix?: string;
}

interface BucketEntry {
  timestamps: number[];
}

export function createRateLimiter(options: RateLimitOptions) {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests. Please try again later.',
    keyPrefix = 'rl',
  } = options;

  const buckets = new Map<string, BucketEntry>();

  // Periodically prune stale buckets so memory stays bounded
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, entry] of buckets.entries()) {
      entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);
      if (entry.timestamps.length === 0) {
        buckets.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const cutoff = now - windowMs;
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${clientIp}`;

    const entry = buckets.get(key) || { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

    if (entry.timestamps.length >= maxRequests) {
      const oldestInWindow = entry.timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldestInWindow + windowMs - now) / 1000));

      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      sendError(res, message, 429);
      return;
    }

    entry.timestamps.push(now);
    if (!buckets.has(key) && buckets.size >= 10000) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }
    buckets.set(key, entry);

    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - entry.timestamps.length)));
    next();
  };
}

/** Strict limiter for login and registration endpoints */
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  keyPrefix: 'auth',
  message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
});

/** Limiter for image uploads and report submissions */
export const uploadRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'upload',
  message: 'Upload rate limit exceeded. Please wait before submitting more files.',
});

/** General API rate limiter */
export const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 300,
  keyPrefix: 'api',
  message: 'API rate limit exceeded. Please slow down your requests.',
});

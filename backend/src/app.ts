// ============================================
// WasteWatch - Express Application Setup
// ============================================

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import routes from './routes';
import { globalErrorHandler, AppError } from './middleware/errorHandler';

const app = express();

// Ensure local uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Allowed origins from environment
const customOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : [];

// Permissive CORS middleware for development and LAN access
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile native apps, curl, Postman)
      if (!origin) return callback(null, true);

      // In development or if wildcard configured, allow localhost, 127.0.0.1, LAN IPs
      if (
        process.env.NODE_ENV !== 'production' ||
        customOrigins.includes('*') ||
        customOrigins.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }

      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Serve local uploads statically
app.use('/uploads', express.static(uploadsDir));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Root route
app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'WasteWatch API',
    version: '1.0.0',
    description: 'Mobile-Based Waste Reporting & Collection Management System API',
    docs: '/api/health',
  });
});

// API Routes
app.use('/api', routes);

// Handle 404 routes
app.use('*', (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
});

// Global Error Handler
app.use(globalErrorHandler);

export default app;

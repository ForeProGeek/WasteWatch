// ============================================
// WasteWatch - Express Application Setup
// ============================================

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import routes from './routes';
import { apiRateLimiter } from './middleware/rateLimit';
import { globalErrorHandler, AppError } from './middleware/errorHandler';

const app = express();

// Trust first proxy hop when deployed behind Render, Railway, Nginx, etc.
app.set('trust proxy', 1);

// Security HTTP headers (allow cross-origin image reads for dashboard/mobile)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const customOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : [];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow native mobile apps and non-browser clients with no Origin header
      if (!origin) return callback(null, true);

      if (
        process.env.NODE_ENV !== 'production' ||
        customOrigins.includes('*') ||
        customOrigins.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(
          origin
        )
      ) {
        return callback(null, true);
      }

      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

// Tighten JSON/urlencoded payload limits (images use multipart/form-data via Multer)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Serve local uploads safely with nosniff header
app.use(
  '/uploads',
  express.static(uploadsDir, {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'WasteWatch API',
    version: '1.0.0',
    description: 'Mobile-Based Waste Reporting & Collection Management System API',
    docs: '/api/health',
  });
});

app.use('/api', apiRateLimiter, routes);

app.use('*', (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
});

app.use(globalErrorHandler);

export default app;

// ============================================
// WasteWatch - Express Application Setup
// ============================================

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import routes from './routes';
import { globalErrorHandler, AppError } from './middleware/errorHandler';

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  credentials: true,
}));

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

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

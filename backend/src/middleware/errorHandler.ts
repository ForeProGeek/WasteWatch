// ============================================
// WasteWatch - Global Error Handler Middleware
// Catches all unhandled errors and sends a
// consistent error response. Also handles
// specific error types (Zod, Multer, Prisma).
// ============================================

import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';

/**
 * Custom application error class with HTTP status code.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Maintain proper stack trace
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Global error handling middleware.
 * Must be registered LAST in the Express middleware chain.
 *
 * Handles:
 * - AppError (custom application errors)
 * - ZodError (validation errors)
 * - MulterError (file upload errors)
 * - Prisma errors (database errors)
 * - Generic/unexpected errors
 */
export function globalErrorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log the error for debugging
  console.error('❌ Error:', {
    name: err.name,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // --- Zod Validation Errors ---
  if (err instanceof ZodError) {
    const validationErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));

    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: validationErrors,
    });
    return;
  }

  // --- Multer File Upload Errors ---
  if (err instanceof MulterError) {
    let message = 'File upload error';
    let statusCode = 400;

    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        message = `File too large. Maximum size is ${process.env.MAX_FILE_SIZE_MB || 10}MB.`;
        break;
      case 'LIMIT_FILE_COUNT':
        message = `Too many files. Maximum is ${process.env.MAX_FILES_PER_REPORT || 5} files.`;
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = `Unexpected file field: ${err.field}`;
        break;
      default:
        message = err.message;
    }

    res.status(statusCode).json({
      success: false,
      message,
    });
    return;
  }

  // --- Prisma Database Errors ---
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    let message = 'Database error';
    let statusCode = 500;

    switch (err.code) {
      case 'P2002':
        // Unique constraint violation
        const target = (err.meta?.target as string[])?.join(', ') || 'field';
        message = `A record with this ${target} already exists.`;
        statusCode = 409;
        break;
      case 'P2025':
        // Record not found
        message = 'The requested record was not found.';
        statusCode = 404;
        break;
      case 'P2003':
        // Foreign key constraint violation
        message = 'Related record not found.';
        statusCode = 400;
        break;
      default:
        message = `Database error (code: ${err.code})`;
    }

    res.status(statusCode).json({
      success: false,
      message,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({
      success: false,
      message: 'Invalid data provided to the database.',
    });
    return;
  }

  // --- Custom Application Errors ---
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
    return;
  }

  // --- Multer custom errors (from file filter) ---
  if (err.message && err.message.includes('Invalid file')) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // --- Generic / Unexpected Errors ---
  const statusCode = 500;
  const message =
    process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred. Please try again later.'
      : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

/**
 * Async route handler wrapper.
 * Catches errors from async route handlers and passes them
 * to the global error handler, eliminating the need for
 * try-catch in every controller.
 *
 * @example
 * router.get('/reports', asyncHandler(getReports));
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

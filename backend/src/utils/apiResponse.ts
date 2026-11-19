// ============================================
// WasteWatch - Standardized API Response Helper
// Provides consistent response shapes across
// all endpoints for both success and error cases.
// ============================================

import { Response } from 'express';
import { ApiSuccessResponse, ApiErrorResponse, PaginationMeta } from '../types';

/**
 * Send a standardized success response.
 *
 * @param res    - Express Response object
 * @param data   - Response payload
 * @param message - Human-readable success message
 * @param statusCode - HTTP status code (default: 200)
 * @param meta   - Optional pagination metadata
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  message: string = 'Success',
  statusCode: number = 200,
  meta?: PaginationMeta
): void {
  const response: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    ...(meta && { meta }),
  };

  res.status(statusCode).json(response);
}

/**
 * Send a standardized error response.
 *
 * @param res        - Express Response object
 * @param message    - Human-readable error message
 * @param statusCode - HTTP status code (default: 500)
 * @param errors     - Optional array of validation errors
 */
export function sendError(
  res: Response,
  message: string = 'Internal Server Error',
  statusCode: number = 500,
  errors?: { field: string; message: string }[]
): void {
  const response: ApiErrorResponse = {
    success: false,
    message,
    ...(errors && { errors }),
    ...(process.env.NODE_ENV === 'development' && {
      stack: new Error().stack,
    }),
  };

  res.status(statusCode).json(response);
}

/**
 * Build pagination metadata from query results.
 *
 * @param page  - Current page number (1-based)
 * @param limit - Items per page
 * @param total - Total number of items
 * @returns Pagination metadata object
 */
export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

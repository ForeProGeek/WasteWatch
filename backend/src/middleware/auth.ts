// ============================================
// WasteWatch - JWT Authentication Middleware
// Verifies JWT tokens and enforces role-based
// access control on protected routes.
// ============================================

import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest, JwtPayload, Role } from '../types';
import { sendError } from '../utils/apiResponse';

/**
 * Middleware to authenticate requests via JWT Bearer token.
 * Extracts the token from the Authorization header, verifies it,
 * and attaches the decoded user payload to `req.user`.
 */
export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Authentication required. Please provide a valid token.', 401);
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      sendError(res, 'Authentication token is missing.', 401);
      return;
    }

    // Verify the token
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('JWT_SECRET environment variable is not set!');
      sendError(res, 'Server configuration error.', 500);
      return;
    }

    const decoded = jwt.verify(token, secret) as JwtPayload;

    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      sendError(res, 'Authentication token has expired. Please log in again.', 401);
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      sendError(res, 'Invalid authentication token.', 401);
      return;
    }

    sendError(res, 'Authentication failed.', 401);
  }
}

/**
 * Middleware factory for role-based authorization.
 * Must be used AFTER the `authenticate` middleware.
 *
 * @param allowedRoles - Array of roles permitted to access the route
 * @returns Express middleware function
 *
 * @example
 * router.get('/admin-only', authenticate, authorize('ADMIN'), handler);
 * router.get('/staff', authenticate, authorize('ADMIN', 'COLLECTOR'), handler);
 */
export function authorize(...allowedRoles: Role[]) {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      sendError(res, 'Authentication required.', 401);
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(
        res,
        `Access denied. Required role(s): ${allowedRoles.join(', ')}. Your role: ${req.user.role}.`,
        403
      );
      return;
    }

    next();
  };
}

/**
 * Generate a JWT token for a user.
 *
 * @param payload - User data to embed in the token
 * @returns Signed JWT string
 */
export function generateToken(payload: {
  userId: string;
  email: string;
  role: Role;
}): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(payload, secret, {
    expiresIn,
  } as jwt.SignOptions);
}

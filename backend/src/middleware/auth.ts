// ============================================
// WasteWatch - JWT Authentication Middleware
// Verifies JWT tokens, checks active account state,
// and enforces role-based access control.
// ============================================

import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import { AuthenticatedRequest, JwtPayload, Role } from '../types';
import { sendError } from '../utils/apiResponse';

/**
 * Authenticate requests via JWT Bearer token and verify the user remains active.
 */
export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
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

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('[ERROR] JWT_SECRET environment variable is not set');
      sendError(res, 'Server configuration error.', 500);
      return;
    }

    const decoded = jwt.verify(token, secret) as JwtPayload;

    // Verify account still exists and has not been deactivated since token issuance
    const account = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!account) {
      sendError(res, 'Account no longer exists.', 401);
      return;
    }

    if (!account.isActive) {
      sendError(res, 'Your account has been deactivated. Please contact an administrator.', 403);
      return;
    }

    req.user = {
      userId: account.id,
      email: account.email,
      role: account.role,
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
 * Must be used AFTER `authenticate`.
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
        `Access denied. Required role(s): ${allowedRoles.join(', ')}.`,
        403
      );
      return;
    }

    next();
  };
}

/**
 * Generate a signed JWT token for a user.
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

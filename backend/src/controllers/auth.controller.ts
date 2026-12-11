// ============================================
// WasteWatch - Authentication Controller
// Handles user registration, login, and
// profile retrieval with JWT token generation.
// ============================================

import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { AuthenticatedRequest, UserProfile } from '../types';
import { generateToken } from '../middleware/auth';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { registerSchema, loginSchema } from '../utils/validators';

// Number of salt rounds for bcrypt hashing
const BCRYPT_SALT_ROUNDS = 12;

/**
 * Register a new user account.
 *
 * POST /api/auth/register
 * Body: { email, password, firstName, lastName, phone?, role? }
 */
export async function register(req: Request, res: Response): Promise<void> {
  // Validate request body
  const validation = registerSchema.safeParse(req.body);
  if (!validation.success) {
    sendError(res, 'Validation failed', 400, 
      validation.error.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const { email, password, firstName, lastName, phone } = validation.data;

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    sendError(res, 'An account with this email already exists.', 409);
    return;
  }

  // Hash the password
  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  // Public registration always creates CITIZEN accounts; staff roles are provisioned by admins
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      firstName,
      lastName,
      phone: phone || null,
      role: 'CITIZEN',
    },
  });

  // Generate JWT token
  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  // Build sanitized user profile (no password hash)
  const userProfile: UserProfile = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    avatarUrl: user.avatarUrl,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  sendSuccess(
    res,
    { user: userProfile, token },
    'Account created successfully',
    201
  );
}

/**
 * Authenticate a user and return a JWT token.
 *
 * POST /api/auth/login
 * Body: { email, password }
 */
export async function login(req: Request, res: Response): Promise<void> {
  // Validate request body
  const validation = loginSchema.safeParse(req.body);
  if (!validation.success) {
    sendError(res, 'Validation failed', 400,
      validation.error.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const { email, password } = validation.data;

  // Find the user by email
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    sendError(res, 'Invalid email or password.', 401);
    return;
  }

  // Check if the account is active
  if (!user.isActive) {
    sendError(res, 'Your account has been deactivated. Please contact support.', 403);
    return;
  }

  // Verify the password
  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    sendError(res, 'Invalid email or password.', 401);
    return;
  }

  // Update last login timestamp
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  // Generate JWT token
  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  // Build sanitized user profile
  const userProfile: UserProfile = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    avatarUrl: user.avatarUrl,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  sendSuccess(res, { user: userProfile, token }, 'Login successful');
}

/**
 * Get the currently authenticated user's profile.
 *
 * GET /api/auth/me
 * Requires: Bearer token
 */
export async function getMe(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      avatarUrl: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
      _count: {
        select: {
          reports: true,
          assignedTasks: true,
          notifications: {
            where: { isRead: false },
          },
        },
      },
    },
  });

  if (!user) {
    sendError(res, 'User not found.', 404);
    return;
  }

  const { _count, ...userFields } = user;

  sendSuccess(
    res,
    {
      ...userFields,
      stats: {
        totalReports: _count.reports,
        totalTasks: _count.assignedTasks,
        unreadNotifications: _count.notifications,
      },
    },
    'Profile retrieved successfully'
  );
}

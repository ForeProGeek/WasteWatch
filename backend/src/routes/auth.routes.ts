// ============================================
// WasteWatch - Auth Routes
// Endpoints for user registration, login, and
// retrieving the authenticated user's profile.
// ============================================

import { Router } from 'express';
import { register, login, getMe } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', authenticate, getMe);

export default router;

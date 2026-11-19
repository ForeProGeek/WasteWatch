// ============================================
// WasteWatch - Central Route Index
// Mounts all modular API sub-routers
// ============================================

import { Router } from 'express';
import authRoutes from './auth.routes';
import reportRoutes from './report.routes';
import taskRoutes from './task.routes';
import adminRoutes from './admin.routes';

const router = Router();

// Health check endpoint
router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'WasteWatch API is up and running',
    timestamp: new Date().toISOString(),
  });
});

// Modular sub-routes
router.use('/auth', authRoutes);
router.use('/reports', reportRoutes);
router.use('/tasks', taskRoutes);
router.use('/admin', adminRoutes);

export default router;

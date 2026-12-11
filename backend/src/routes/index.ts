// ============================================
// WasteWatch - Central Route Index
// ============================================

import { Router } from 'express';
import authRoutes from './auth.routes';
import reportRoutes from './report.routes';
import taskRoutes from './task.routes';
import adminRoutes from './admin.routes';
import notificationRoutes from './notification.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'WasteWatch API is up and running',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/reports', reportRoutes);
router.use('/tasks', taskRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);

export default router;

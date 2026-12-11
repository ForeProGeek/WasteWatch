// ============================================
// WasteWatch - Admin Routes
// ============================================

import { Router } from 'express';
import {
  getAllReports,
  assignReportToCollector,
  updateReportStatus,
  getAnalytics,
  getHeatmapData,
  getAllCollectors,
  createStaffUser,
  toggleUserStatus,
} from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/reports', asyncHandler(getAllReports));
router.post('/reports/:id/assign', asyncHandler(assignReportToCollector));
router.patch('/reports/:id/status', asyncHandler(updateReportStatus));
router.get('/analytics', asyncHandler(getAnalytics));
router.get('/heatmap', asyncHandler(getHeatmapData));
router.get('/collectors', asyncHandler(getAllCollectors));
router.post('/users', asyncHandler(createStaffUser));
router.patch('/users/:id/status', asyncHandler(toggleUserStatus));

export default router;

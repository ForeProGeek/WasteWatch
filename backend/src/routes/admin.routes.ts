// ============================================
// WasteWatch - Admin Routes
// Protected endpoints for administrators:
// report management, task dispatch, analytics,
// heatmap data, and collector performance.
// ============================================

import { Router } from 'express';
import {
  getAllReports,
  assignReportToCollector,
  getAnalytics,
  getHeatmapData,
  getAllCollectors,
} from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// All admin routes require ADMIN role
router.use(authenticate, authorize('ADMIN'));

// Reports list with filters & pagination
router.get('/reports', getAllReports);

// Assign report to a collector
router.post('/reports/:id/assign', assignReportToCollector);

// Overview analytics & metrics
router.get('/analytics', getAnalytics);

// Heatmap coordinates
router.get('/heatmap', getHeatmapData);

// List of all active collectors
router.get('/collectors', getAllCollectors);

export default router;

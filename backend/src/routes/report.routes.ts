// ============================================
// WasteWatch - Waste Report Routes
// ============================================

import { Router } from 'express';
import {
  createReport,
  getMyReports,
  getNearbyReports,
  getReportById,
} from '../controllers/report.controller';
import { authenticate } from '../middleware/auth';
import { uploadReportImages, validateUploadedImages } from '../middleware/upload';
import { uploadRateLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.post(
  '/',
  authenticate,
  uploadRateLimiter,
  uploadReportImages,
  validateUploadedImages,
  asyncHandler(createReport)
);

router.get('/mine', authenticate, asyncHandler(getMyReports));
router.get('/nearby', authenticate, asyncHandler(getNearbyReports));
router.get('/:id', authenticate, asyncHandler(getReportById));

export default router;

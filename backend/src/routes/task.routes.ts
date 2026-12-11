// ============================================
// WasteWatch - Collection Task Routes
// ============================================

import { Router } from 'express';
import {
  getAssignedTasks,
  updateTaskStatus,
  uploadProof,
} from '../controllers/task.controller';
import { authenticate, authorize } from '../middleware/auth';
import { uploadProofImages, validateUploadedImages } from '../middleware/upload';
import { uploadRateLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.use(authenticate, authorize('COLLECTOR', 'ADMIN'));

router.get('/', asyncHandler(getAssignedTasks));
router.get('/assigned', asyncHandler(getAssignedTasks));
router.patch('/:id/status', asyncHandler(updateTaskStatus));
router.post(
  '/:id/proof',
  uploadRateLimiter,
  uploadProofImages,
  validateUploadedImages,
  asyncHandler(uploadProof)
);

export default router;

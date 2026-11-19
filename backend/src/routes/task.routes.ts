// ============================================
// WasteWatch - Collection Task Routes
// Endpoints for collectors to view assigned tasks,
// update task progress/status, and submit proof.
// ============================================

import { Router } from 'express';
import {
  getAssignedTasks,
  updateTaskStatus,
  uploadProof,
} from '../controllers/task.controller';
import { authenticate, authorize } from '../middleware/auth';
import { uploadProofImages } from '../middleware/upload';

const router = Router();

// All task routes require authentication and COLLECTOR or ADMIN role
router.use(authenticate, authorize('COLLECTOR', 'ADMIN'));

// Get tasks assigned to the current collector
router.get('/', getAssignedTasks);
router.get('/assigned', getAssignedTasks);

// Update status of a specific task
router.patch('/:id/status', updateTaskStatus);

// Upload proof-of-clearance images
router.post('/:id/proof', uploadProofImages, uploadProof);

export default router;

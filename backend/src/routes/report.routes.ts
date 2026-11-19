// ============================================
// WasteWatch - Waste Report Routes
// Endpoints for submitting reports, fetching
// user reports, querying nearby reports via
// PostGIS spatial filters, and getting details.
// ============================================

import { Router } from 'express';
import {
  createReport,
  getMyReports,
  getNearbyReports,
  getReportById,
} from '../controllers/report.controller';
import { authenticate } from '../middleware/auth';
import { uploadReportImages } from '../middleware/upload';

const router = Router();

// Submit a new waste report (with optional image uploads)
router.post('/', authenticate, uploadReportImages, createReport);

// Get current user's submitted reports
router.get('/mine', authenticate, getMyReports);

// PostGIS spatial query: get reports within a radius
router.get('/nearby', authenticate, getNearbyReports);

// Get single report details by ID
router.get('/:id', authenticate, getReportById);

export default router;

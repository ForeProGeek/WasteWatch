// ============================================
// WasteWatch - Task Controller
// Handles collection task management for
// waste collectors: viewing assigned tasks,
// updating task status, and uploading proof
// of collection images.
// ============================================

import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendError, buildPaginationMeta } from '../utils/apiResponse';
import {
  updateTaskStatusSchema,
  uuidParamSchema,
  paginationSchema,
} from '../utils/validators';
import { uploadMultipleToFirebase } from '../services/firebase.service';

/**
 * Get all tasks assigned to the authenticated collector.
 *
 * GET /api/tasks
 * Query: ?page=1&limit=20&status=ASSIGNED
 * Requires: Bearer token (COLLECTOR role)
 */
export async function getAssignedTasks(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const { page, limit } = paginationSchema.parse(req.query);
  const skip = (page - 1) * limit;

  // Optional status filter from query params
  const statusFilter = req.query.status as string | undefined;

  const whereClause: any = {
    collectorId: req.user.userId,
    ...(statusFilter && { status: statusFilter as any }),
  };

  // Count total tasks for pagination
  const total = await prisma.collectionTask.count({ where: whereClause });

  // Fetch paginated tasks with related report data
  const tasks = await prisma.collectionTask.findMany({
    where: whereClause,
    orderBy: [
      { priority: 'desc' },   // Higher priority first
      { createdAt: 'desc' },   // Newest first within same priority
    ],
    skip,
    take: limit,
    include: {
      report: {
        select: {
          id: true,
          title: true,
          description: true,
          wasteType: true,
          severity: true,
          status: true,
          imageUrls: true,
          latitude: true,
          longitude: true,
          address: true,
          city: true,
          state: true,
          reporter: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
      },
    },
  });

  const meta = buildPaginationMeta(page, limit, total);
  sendSuccess(res, tasks, 'Tasks retrieved successfully', 200, meta);
}

/**
 * Update the status of a collection task.
 * Validates status transitions and updates the associated
 * report status accordingly.
 *
 * PATCH /api/tasks/:id/status
 * Body: { status: TaskStatus, notes?: string }
 * Requires: Bearer token (COLLECTOR role)
 */
export async function updateTaskStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  // Validate path parameter
  const paramValidation = uuidParamSchema.safeParse(req.params);
  if (!paramValidation.success) {
    sendError(res, 'Invalid task ID format.', 400);
    return;
  }

  // Validate request body
  const bodyValidation = updateTaskStatusSchema.safeParse(req.body);
  if (!bodyValidation.success) {
    sendError(res, 'Validation failed', 400,
      bodyValidation.error.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const { id } = paramValidation.data;
  const { status, notes } = bodyValidation.data;

  // Fetch the existing task
  const existingTask = await prisma.collectionTask.findUnique({
    where: { id },
    include: { report: true },
  });

  if (!existingTask) {
    sendError(res, 'Task not found.', 404);
    return;
  }

  // Ensure the collector owns this task
  if (existingTask.collectorId !== req.user.userId) {
    sendError(res, 'You are not assigned to this task.', 403);
    return;
  }

  // Validate status transition
  const validTransitions: Record<string, string[]> = {
    ASSIGNED: ['ACCEPTED', 'CANCELLED'],
    ACCEPTED: ['EN_ROUTE', 'CANCELLED'],
    EN_ROUTE: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['COMPLETED', 'FAILED', 'CANCELLED'],
    COMPLETED: [], // Terminal state
    CANCELLED: [], // Terminal state
    FAILED: ['ASSIGNED'], // Can be reassigned
  };

  const allowed = validTransitions[existingTask.status] || [];
  if (!allowed.includes(status)) {
    sendError(
      res,
      `Invalid status transition: ${existingTask.status} → ${status}. Allowed: ${allowed.join(', ') || 'none (terminal state)'}`,
      400
    );
    return;
  }

  // Build update data with timestamps
  const updateData: any = {
    status,
    ...(notes && { notes }),
  };

  // Set timestamps based on status
  if (status === 'IN_PROGRESS' || status === 'EN_ROUTE') {
    updateData.startedAt = new Date();
  }
  if (status === 'COMPLETED') {
    updateData.completedAt = new Date();
  }

  // Update the task
  const updatedTask = await prisma.collectionTask.update({
    where: { id },
    data: updateData,
    include: {
      report: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },
      collector: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Sync the report status based on task status
  const reportStatusMap: Record<string, string> = {
    ACCEPTED: 'ASSIGNED',
    EN_ROUTE: 'IN_PROGRESS',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COLLECTED',
  };

  const newReportStatus = reportStatusMap[status];
  if (newReportStatus) {
    await prisma.wasteReport.update({
      where: { id: existingTask.reportId },
      data: {
        status: newReportStatus as any,
        ...(status === 'COMPLETED' && { resolvedAt: new Date() }),
      },
    });
  }

  // Create a notification for the report owner
  try {
    await prisma.notification.create({
      data: {
        type: 'TASK_STATUS_UPDATE',
        title: 'Collection Task Updated',
        message: `Task for "${existingTask.report.title}" has been updated to: ${status}`,
        userId: existingTask.report.reporterId,
        reportId: existingTask.reportId,
        metadata: {
          taskId: id,
          oldStatus: existingTask.status,
          newStatus: status,
        },
      },
    });
  } catch (notifError) {
    // Non-fatal: don't fail the request if notification creation fails
    console.warn('Failed to create notification:', notifError);
  }

  sendSuccess(res, updatedTask, `Task status updated to ${status}`);
}

/**
 * Upload proof-of-collection images for a completed task.
 *
 * POST /api/tasks/:id/proof
 * Body: multipart/form-data with proofImages
 * Requires: Bearer token (COLLECTOR role)
 */
export async function uploadProof(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  // Validate path parameter
  const paramValidation = uuidParamSchema.safeParse(req.params);
  if (!paramValidation.success) {
    sendError(res, 'Invalid task ID format.', 400);
    return;
  }

  const { id } = paramValidation.data;

  // Fetch the task
  const task = await prisma.collectionTask.findUnique({
    where: { id },
  });

  if (!task) {
    sendError(res, 'Task not found.', 404);
    return;
  }

  // Ensure the collector owns this task
  if (task.collectorId !== req.user.userId) {
    sendError(res, 'You are not assigned to this task.', 403);
    return;
  }

  // Ensure task is in a valid state for proof upload
  if (!['IN_PROGRESS', 'COMPLETED'].includes(task.status)) {
    sendError(
      res,
      'Proof can only be uploaded for tasks that are in progress or completed.',
      400
    );
    return;
  }

  // Check that files were provided
  if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
    sendError(res, 'At least one proof image is required.', 400);
    return;
  }

  // Upload proof images to Firebase
  try {
    const uploadResults = await uploadMultipleToFirebase(req.files, 'proofs');
    const proofUrls = uploadResults.map((r) => r.url);

    // Append new proof URLs to existing ones
    const updatedTask = await prisma.collectionTask.update({
      where: { id },
      data: {
        proofImageUrls: {
          push: proofUrls,
        },
      },
    });

    sendSuccess(
      res,
      {
        taskId: updatedTask.id,
        proofImageUrls: updatedTask.proofImageUrls,
        newUploads: proofUrls,
      },
      'Proof images uploaded successfully'
    );
  } catch (uploadError) {
    console.error('Proof image upload failed:', uploadError);
    sendError(res, 'Failed to upload proof images. Please try again.', 500);
  }
}

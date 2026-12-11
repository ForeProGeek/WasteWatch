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
  taskFilterSchema,
  uuidParamSchema,
} from '../utils/validators';
import { uploadMultipleToFirebase } from '../services/firebase.service';

function getRequestBaseUrl(req: AuthenticatedRequest): string {
  const host = req.get('host');
  if (!host) {
    return `http://localhost:${process.env.PORT || '5000'}`;
  }
  return `${req.protocol}://${host}`;
}

export async function getAssignedTasks(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const filterValidation = taskFilterSchema.safeParse(req.query);
  if (!filterValidation.success) {
    sendError(
      res,
      'Invalid query parameters',
      400,
      filterValidation.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const { page, limit, status: statusFilter } = filterValidation.data;
  const skip = (page - 1) * limit;

  const whereClause: any = {
    collectorId: req.user.userId,
    ...(statusFilter && { status: statusFilter }),
  };

  const total = await prisma.collectionTask.count({ where: whereClause });

  const tasks = await prisma.collectionTask.findMany({
    where: whereClause,
    orderBy: [
      { priority: 'desc' },
      { createdAt: 'desc' },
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
            },
          },
        },
      },
    },
  });

  const meta = buildPaginationMeta(page, limit, total);
  sendSuccess(res, tasks, 'Tasks retrieved successfully', 200, meta);
}

export async function updateTaskStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const paramValidation = uuidParamSchema.safeParse(req.params);
  if (!paramValidation.success) {
    sendError(res, 'Invalid task ID format.', 400);
    return;
  }

  const bodyValidation = updateTaskStatusSchema.safeParse(req.body);
  if (!bodyValidation.success) {
    sendError(
      res,
      'Validation failed',
      400,
      bodyValidation.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const { id } = paramValidation.data;
  const { status, notes } = bodyValidation.data;

  const existingTask = await prisma.collectionTask.findUnique({
    where: { id },
    include: { report: true },
  });

  if (!existingTask) {
    sendError(res, 'Task not found.', 404);
    return;
  }

  if (existingTask.collectorId !== req.user.userId && req.user.role !== 'ADMIN') {
    sendError(res, 'You are not assigned to this task.', 403);
    return;
  }

  const validTransitions: Record<string, string[]> = {
    ASSIGNED: ['ACCEPTED', 'EN_ROUTE', 'CANCELLED'],
    ACCEPTED: ['EN_ROUTE', 'CANCELLED'],
    EN_ROUTE: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['COMPLETED', 'FAILED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: [],
    FAILED: ['ASSIGNED'],
  };

  const allowed = validTransitions[existingTask.status] || [];
  if (!allowed.includes(status)) {
    sendError(
      res,
      `Invalid status transition: ${existingTask.status} -> ${status}. Allowed: ${allowed.join(', ') || 'none (terminal state)'}`,
      400
    );
    return;
  }

  // Require at least one proof photo before a collector can mark clearance completed
  if (status === 'COMPLETED' && existingTask.proofImageUrls.length === 0) {
    sendError(
      res,
      'Please upload at least one after-cleanup proof photo before marking this task completed.',
      400
    );
    return;
  }

  const updateData: any = {
    status,
    ...(notes && { notes }),
  };

  if (status === 'IN_PROGRESS' || status === 'EN_ROUTE') {
    updateData.startedAt = existingTask.startedAt || new Date();
  }
  if (status === 'COMPLETED') {
    updateData.completedAt = new Date();
  }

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
      },
    });
  }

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
    console.warn('Failed to create notification:', notifError);
  }

  sendSuccess(res, updatedTask, `Task status updated to ${status}`);
}

export async function uploadProof(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const paramValidation = uuidParamSchema.safeParse(req.params);
  if (!paramValidation.success) {
    sendError(res, 'Invalid task ID format.', 400);
    return;
  }

  const { id } = paramValidation.data;

  const task = await prisma.collectionTask.findUnique({
    where: { id },
  });

  if (!task) {
    sendError(res, 'Task not found.', 404);
    return;
  }

  if (task.collectorId !== req.user.userId && req.user.role !== 'ADMIN') {
    sendError(res, 'You are not assigned to this task.', 403);
    return;
  }

  if (!['EN_ROUTE', 'IN_PROGRESS', 'COMPLETED'].includes(task.status)) {
    sendError(
      res,
      'Proof can only be uploaded for tasks that are en route, in progress, or completed.',
      400
    );
    return;
  }

  if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
    sendError(res, 'At least one proof image is required.', 400);
    return;
  }

  try {
    const uploadResults = await uploadMultipleToFirebase(
      req.files,
      'proofs',
      getRequestBaseUrl(req)
    );
    const proofUrls = uploadResults.map((r) => r.url);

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

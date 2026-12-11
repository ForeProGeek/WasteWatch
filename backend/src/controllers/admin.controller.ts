// ============================================
// WasteWatch - Admin Controller
// Handles municipal administrative actions:
// report management, verification/resolution,
// task dispatch, analytics, heatmap data,
// and staff/collector account provisioning.
// ============================================

import { Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendError, buildPaginationMeta } from '../utils/apiResponse';
import {
  reportFilterSchema,
  assignTaskSchema,
  heatmapQuerySchema,
  uuidParamSchema,
  updateReportStatusSchema,
  createStaffSchema,
  updateUserStatusSchema,
} from '../utils/validators';

const BCRYPT_SALT_ROUNDS = 12;

export async function getAllReports(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const query = reportFilterSchema.parse(req.query);
  const skip = (query.page - 1) * query.limit;

  const whereClause: any = {};
  if (query.status) whereClause.status = query.status;
  if (query.wasteType) whereClause.wasteType = query.wasteType;
  if (query.severity) whereClause.severity = query.severity;

  const total = await prisma.wasteReport.count({ where: whereClause });

  const reports = await prisma.wasteReport.findMany({
    where: whereClause,
    skip,
    take: query.limit,
    orderBy: { [query.sortBy]: query.sortOrder },
    include: {
      reporter: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
      tasks: {
        orderBy: { createdAt: 'desc' },
        include: {
          collector: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
      },
    },
  });

  sendSuccess(
    res,
    reports,
    'Reports retrieved successfully.',
    200,
    buildPaginationMeta(query.page, query.limit, total)
  );
}

export async function assignReportToCollector(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { id: reportId } = uuidParamSchema.parse(req.params);
  const validated = assignTaskSchema.parse({ ...req.body, reportId });

  const collector = await prisma.user.findFirst({
    where: { id: validated.collectorId, role: 'COLLECTOR', isActive: true },
  });

  if (!collector) {
    sendError(res, 'Active collector not found with the provided ID.', 404);
    return;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const existingReport = await tx.wasteReport.findUnique({
      where: { id: reportId },
    });

    if (!existingReport) {
      return { error: 'Waste report not found.', statusCode: 404 as const };
    }

    if (['COLLECTED', 'RESOLVED', 'REJECTED'].includes(existingReport.status)) {
      return {
        error: `Cannot dispatch a report that is already ${existingReport.status}.`,
        statusCode: 409 as const,
      };
    }

    // Atomic conditional update prevents concurrent duplicate assignments
    const claimed = await tx.wasteReport.updateMany({
      where: {
        id: reportId,
        status: { in: ['PENDING', 'VERIFIED'] },
        tasks: {
          none: {
            status: { in: ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS'] },
          },
        },
      },
      data: { status: 'ASSIGNED' },
    });

    if (claimed.count === 0) {
      return {
        error: 'An active collection task is already assigned to this report.',
        statusCode: 409 as const,
      };
    }

    const newTask = await tx.collectionTask.create({
      data: {
        reportId,
        collectorId: validated.collectorId,
        priority: validated.priority,
        notes: validated.notes,
        scheduledFor: validated.scheduledFor ? new Date(validated.scheduledFor) : undefined,
      },
      include: {
        collector: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        report: true,
      },
    });

    await tx.notification.create({
      data: {
        userId: validated.collectorId,
        type: 'TASK_ASSIGNED',
        title: 'New Waste Collection Task Assigned',
        message: `You have been assigned to clear waste at ${existingReport.address || 'Reported Location'}.`,
        reportId,
        metadata: { taskId: newTask.id },
      },
    });

    await tx.notification.create({
      data: {
        userId: existingReport.reporterId,
        type: 'REPORT_STATUS_UPDATE',
        title: 'Waste Report Assigned',
        message: 'A waste collector has been assigned to your report.',
        reportId,
      },
    });

    return { task: newTask };
  });

  if ('error' in outcome) {
    sendError(res, outcome.error, outcome.statusCode);
    return;
  }

  sendSuccess(res, outcome.task, 'Report assigned to collector successfully.', 201);
}

/**
 * Update report verification/resolution status (VERIFIED, RESOLVED, REJECTED).
 * PATCH /api/admin/reports/:id/status
 */
export async function updateReportStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { id } = uuidParamSchema.parse(req.params);
  const { status, adminNote, rejectionReason } = updateReportStatusSchema.parse(req.body);

  const report = await prisma.wasteReport.findUnique({ where: { id } });
  if (!report) {
    sendError(res, 'Waste report not found.', 404);
    return;
  }

  const allowedTransitions: Record<string, string[]> = {
    PENDING: ['VERIFIED', 'REJECTED'],
    VERIFIED: ['REJECTED'],
    ASSIGNED: ['REJECTED'],
    IN_PROGRESS: ['REJECTED'],
    COLLECTED: ['RESOLVED', 'VERIFIED'],
    RESOLVED: [],
    REJECTED: [],
  };

  const allowedNext = allowedTransitions[report.status] || [];
  if (!allowedNext.includes(status)) {
    sendError(
      res,
      `Invalid status transition from ${report.status} to ${status}.`,
      400
    );
    return;
  }

  const updateData: any = {
    status,
    ...(adminNote !== undefined && { adminNote }),
  };

  if (status === 'VERIFIED') {
    updateData.verifiedAt = new Date();
  } else if (status === 'RESOLVED') {
    updateData.resolvedAt = report.resolvedAt || new Date();
  } else if (status === 'REJECTED') {
    updateData.rejectionReason = rejectionReason || adminNote || 'Rejected by administrator';
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updatedReport = await tx.wasteReport.update({
      where: { id },
      data: updateData,
    });

    // Cancel any pending tasks if the admin rejected the report
    if (status === 'REJECTED') {
      await tx.collectionTask.updateMany({
        where: {
          reportId: id,
          status: { in: ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS'] },
        },
        data: { status: 'CANCELLED' },
      });
    }

    await tx.notification.create({
      data: {
        userId: report.reporterId,
        type: 'REPORT_STATUS_UPDATE',
        title: `Report ${status}`,
        message:
          status === 'REJECTED'
            ? `Your report "${report.title}" was rejected: ${updateData.rejectionReason}`
            : `Your report "${report.title}" has been marked as ${status}.`,
        reportId: id,
      },
    });

    return updatedReport;
  });

  sendSuccess(res, updated, `Report marked as ${status}.`);
}

export async function getAnalytics(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const statusCountsRaw = await prisma.wasteReport.groupBy({
    by: ['status'],
    _count: { id: true },
  });

  const statusMap = statusCountsRaw.reduce((acc, curr) => {
    acc[curr.status] = curr._count.id;
    return acc;
  }, {} as Record<string, number>);

  const totalReports = Object.values(statusMap).reduce((sum, count) => sum + count, 0);
  const pendingReports = statusMap['PENDING'] || 0;
  const assignedReports = statusMap['ASSIGNED'] || 0;
  const inProgressReports = statusMap['IN_PROGRESS'] || 0;
  const collectedReports = statusMap['COLLECTED'] || 0;
  const resolvedReports = statusMap['RESOLVED'] || 0;
  const rejectedReports = statusMap['REJECTED'] || 0;

  const userCountsRaw = await prisma.user.groupBy({
    by: ['role'],
    _count: { id: true },
  });

  const userMap = userCountsRaw.reduce((acc, curr) => {
    acc[curr.role] = curr._count.id;
    return acc;
  }, {} as Record<string, number>);

  const totalUsers = userMap['CITIZEN'] || 0;
  const totalCollectors = userMap['COLLECTOR'] || 0;

  const reportsByWasteTypeRaw = await prisma.wasteReport.groupBy({
    by: ['wasteType'],
    _count: { id: true },
  });

  const reportsByWasteType = reportsByWasteTypeRaw.reduce((acc, curr) => {
    acc[curr.wasteType] = curr._count.id;
    return acc;
  }, {} as Record<string, number>);

  const reportsBySeverityRaw = await prisma.wasteReport.groupBy({
    by: ['severity'],
    _count: { id: true },
  });

  const reportsBySeverity = reportsBySeverityRaw.reduce((acc, curr) => {
    acc[curr.severity] = curr._count.id;
    return acc;
  }, {} as Record<string, number>);

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const reportsToday = await prisma.wasteReport.count({
    where: { createdAt: { gte: oneDayAgo } },
  });

  sendSuccess(
    res,
    {
      summary: {
        totalReports,
        pendingReports,
        assignedReports,
        inProgressReports,
        collectedReports,
        resolvedReports,
        rejectedReports,
        reportsToday,
        totalCitizens: totalUsers,
        totalCollectors,
      },
      reportsByWasteType,
      reportsBySeverity,
    },
    'Analytics retrieved successfully.'
  );
}

export async function getHeatmapData(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const query = heatmapQuerySchema.parse(req.query);

  const sinceDate = new Date(Date.now() - query.days * 24 * 60 * 60 * 1000);

  const whereClause: any = {
    createdAt: { gte: sinceDate },
    status: { notIn: ['RESOLVED', 'REJECTED'] },
  };

  if (query.wasteType) {
    whereClause.wasteType = query.wasteType;
  }

  const reports = await prisma.wasteReport.findMany({
    where: whereClause,
    select: {
      id: true,
      latitude: true,
      longitude: true,
      severity: true,
      wasteType: true,
      status: true,
    },
  });

  const severityWeightMap: Record<string, number> = {
    LOW: 1,
    MEDIUM: 2,
    HIGH: 3,
    CRITICAL: 5,
  };

  const heatmapPoints = reports.map((r) => ({
    id: r.id,
    latitude: r.latitude,
    longitude: r.longitude,
    weight: severityWeightMap[r.severity] || 1,
    wasteType: r.wasteType,
    status: r.status,
  }));

  sendSuccess(res, heatmapPoints, 'Heatmap data retrieved successfully.');
}

export async function getAllCollectors(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const collectors = await prisma.user.findMany({
    where: { role: 'COLLECTOR' },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      avatarUrl: true,
      isActive: true,
      createdAt: true,
      assignedTasks: {
        select: { status: true },
      },
    },
  });

  const activeStatuses = new Set(['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS']);

  const formatted = collectors.map((c) => {
    let activeTasksCount = 0;
    let completedTasksCount = 0;

    for (const task of c.assignedTasks) {
      if (activeStatuses.has(task.status)) activeTasksCount++;
      if (task.status === 'COMPLETED') completedTasksCount++;
    }

    return {
      id: c.id,
      name: `${c.firstName} ${c.lastName}`,
      email: c.email,
      phone: c.phone,
      avatarUrl: c.avatarUrl,
      isActive: c.isActive,
      activeTasksCount,
      completedTasksCount,
    };
  });

  sendSuccess(res, formatted, 'Collectors retrieved successfully.');
}

/**
 * Provision a new staff account (COLLECTOR or ADMIN).
 * POST /api/admin/users
 */
export async function createStaffUser(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const validated = createStaffSchema.parse(req.body);

  const existingUser = await prisma.user.findUnique({
    where: { email: validated.email },
  });

  if (existingUser) {
    sendError(res, 'An account with this email already exists.', 409);
    return;
  }

  const passwordHash = await bcrypt.hash(validated.password, BCRYPT_SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email: validated.email,
      passwordHash,
      firstName: validated.firstName,
      lastName: validated.lastName,
      phone: validated.phone || null,
      role: validated.role,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  sendSuccess(res, user, `${validated.role} account created successfully.`, 201);
}

/**
 * Activate or deactivate a user account (immediately revokes API access if deactivated).
 * PATCH /api/admin/users/:id/status
 */
export async function toggleUserStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { id } = uuidParamSchema.parse(req.params);
  const { isActive } = updateUserStatusSchema.parse(req.body);

  if (req.user?.userId === id && !isActive) {
    sendError(res, 'You cannot deactivate your own administrator account.', 400);
    return;
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { isActive },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
    },
  });

  sendSuccess(
    res,
    updated,
    `Account ${isActive ? 'activated' : 'deactivated'} successfully.`
  );
}

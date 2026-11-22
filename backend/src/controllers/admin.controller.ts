// ============================================
// WasteWatch - Admin Controller
// Handles municipal administrative actions:
// viewing all reports, task assignments,
// analytics, heatmap data, and collector stats.
// ============================================

import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendError, buildPaginationMeta } from '../utils/apiResponse';
import {
  reportFilterSchema,
  assignTaskSchema,
  heatmapQuerySchema,
  uuidParamSchema,
  paginationSchema,
} from '../utils/validators';

/**
 * Get all waste reports with optional status, category, severity filtering & pagination.
 *
 * GET /api/admin/reports
 */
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

/**
 * Assign a waste report to a collector.
 * Creates a CollectionTask and updates the report status.
 *
 * POST /api/admin/reports/:id/assign
 */
export async function assignReportToCollector(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { id: reportId } = uuidParamSchema.parse(req.params);
  const validated = assignTaskSchema.parse({ ...req.body, reportId });

  // Verify report exists
  const report = await prisma.wasteReport.findUnique({
    where: { id: reportId },
  });

  if (!report) {
    sendError(res, 'Waste report not found.', 404);
    return;
  }

  // Verify collector exists and has role COLLECTOR
  const collector = await prisma.user.findFirst({
    where: { id: validated.collectorId, role: 'COLLECTOR', isActive: true },
  });

  if (!collector) {
    sendError(res, 'Active collector not found with the provided ID.', 404);
    return;
  }

  // Create or update task & set report status
  const task = await prisma.$transaction(async (tx) => {
    // Update report status to ASSIGNED
    await tx.wasteReport.update({
      where: { id: reportId },
      data: { status: 'ASSIGNED' },
    });

    // Create task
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

    // Create notification for collector
    await tx.notification.create({
      data: {
        userId: validated.collectorId,
        type: 'TASK_ASSIGNED',
        title: 'New Waste Collection Task Assigned',
        message: `You have been assigned to clear waste at ${report.address || 'Reported Location'}.`,
        reportId,
        metadata: { taskId: newTask.id },
      },
    });

    // Create notification for reporter
    await tx.notification.create({
      data: {
        userId: report.reporterId,
        type: 'REPORT_STATUS_UPDATE',
        title: 'Waste Report Assigned',
        message: 'A waste collector has been assigned to your report.',
        reportId,
      },
    });

    return newTask;
  });

  sendSuccess(res, task, 'Report assigned to collector successfully.', 201);
}

/**
 * Get overall system analytics (counts, category breakdown, resolution metrics).
 *
 * GET /api/admin/analytics
 */
export async function getAnalytics(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  // Aggregate report counts by status in a single query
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
  const resolvedReports = statusMap['RESOLVED'] || 0;
  const rejectedReports = statusMap['REJECTED'] || 0;

  // Aggregate user counts by role in a single query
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

  // Breakdown by waste type
  const reportsByWasteTypeRaw = await prisma.wasteReport.groupBy({
    by: ['wasteType'],
    _count: { id: true },
  });

  const reportsByWasteType = reportsByWasteTypeRaw.reduce((acc, curr) => {
    acc[curr.wasteType] = curr._count.id;
    return acc;
  }, {} as Record<string, number>);

  // Breakdown by severity
  const reportsBySeverityRaw = await prisma.wasteReport.groupBy({
    by: ['severity'],
    _count: { id: true },
  });

  const reportsBySeverity = reportsBySeverityRaw.reduce((acc, curr) => {
    acc[curr.severity] = curr._count.id;
    return acc;
  }, {} as Record<string, number>);

  // Reports created in the last 24 hours
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const reportsToday = await prisma.wasteReport.count({
    where: { createdAt: { gte: oneDayAgo } },
  });

  sendSuccess(res, {
    summary: {
      totalReports,
      pendingReports,
      assignedReports,
      inProgressReports,
      resolvedReports,
      rejectedReports,
      reportsToday,
      totalCitizens: totalUsers,
      totalCollectors,
    },
    reportsByWasteType,
    reportsBySeverity,
  }, 'Analytics retrieved successfully.');
}

/**
 * Get aggregated coordinates for heatmap rendering.
 *
 * GET /api/admin/heatmap
 */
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

  // Calculate intensity weight based on severity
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

/**
 * List all collectors with their active task counts.
 *
 * GET /api/admin/collectors
 */
export async function getAllCollectors(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const collectors = await prisma.user.findMany({
    where: { role: 'COLLECTOR', isActive: true },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      avatarUrl: true,
      createdAt: true,
      _count: {
        select: {
          assignedTasks: {
            where: {
              status: { in: ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS'] },
            },
          },
        },
      },
    },
  });

  const formatted = collectors.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
    email: c.email,
    phone: c.phone,
    avatarUrl: c.avatarUrl,
    activeTasksCount: c._count.assignedTasks,
  }));

  sendSuccess(res, formatted, 'Collectors retrieved successfully.');
}

// ============================================
// WasteWatch - Notification Controller
// Allows authenticated users to view and
// mark their in-app notifications as read.
// ============================================

import { Response } from 'express';
import prisma from '../config/database';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendError, buildPaginationMeta } from '../utils/apiResponse';
import { paginationSchema, uuidParamSchema } from '../utils/validators';

export async function getMyNotifications(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const { page, limit } = paginationSchema.parse(req.query);
  const skip = (page - 1) * limit;

  const [total, unreadCount, notifications] = await Promise.all([
    prisma.notification.count({ where: { userId: req.user.userId } }),
    prisma.notification.count({
      where: { userId: req.user.userId, isRead: false },
    }),
    prisma.notification.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  sendSuccess(
    res,
    { notifications, unreadCount },
    'Notifications retrieved successfully',
    200,
    buildPaginationMeta(page, limit, total)
  );
}

export async function markNotificationRead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const { id } = uuidParamSchema.parse(req.params);

  const notification = await prisma.notification.findUnique({ where: { id } });
  if (!notification) {
    sendError(res, 'Notification not found.', 404);
    return;
  }

  if (notification.userId !== req.user.userId) {
    sendError(res, 'Access denied.', 403);
    return;
  }

  const updated = await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });

  sendSuccess(res, updated, 'Notification marked as read');
}

export async function markAllNotificationsRead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  await prisma.notification.updateMany({
    where: { userId: req.user.userId, isRead: false },
    data: { isRead: true },
  });

  sendSuccess(res, null, 'All notifications marked as read');
}

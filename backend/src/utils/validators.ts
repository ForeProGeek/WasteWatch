// ============================================
// WasteWatch - Zod Validation Schemas
// Defines request validation schemas for every
// endpoint. Used in controllers to validate
// incoming data before processing.
// ============================================

import { z } from 'zod';

// ============================================
// Auth Validators
// ============================================

/** Validate user registration body */
export const registerSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Invalid email address')
    .toLowerCase()
    .trim(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
  firstName: z
    .string({ required_error: 'First name is required' })
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters')
    .trim(),
  lastName: z
    .string({ required_error: 'Last name is required' })
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must not exceed 50 characters')
    .trim(),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
    .optional(),
  role: z.enum(['CITIZEN', 'COLLECTOR', 'ADMIN']).optional().default('CITIZEN'),
});

/** Validate login body */
export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .email('Invalid email address')
    .toLowerCase()
    .trim(),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

// ============================================
// Report Validators
// ============================================

/** Validate create report body */
export const createReportSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .min(5, 'Title must be at least 5 characters')
    .max(200, 'Title must not exceed 200 characters')
    .trim(),
  description: z
    .string({ required_error: 'Description is required' })
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must not exceed 2000 characters')
    .trim(),
  wasteType: z.enum(
    [
      'HOUSEHOLD',
      'INDUSTRIAL',
      'ELECTRONIC',
      'MEDICAL',
      'CONSTRUCTION',
      'ORGANIC',
      'HAZARDOUS',
      'OTHER',
    ],
    { required_error: 'Waste type is required' }
  ),
  severity: z
    .enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
    .optional()
    .default('MEDIUM'),
  latitude: z
    .number({ required_error: 'Latitude is required' })
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z
    .number({ required_error: 'Longitude is required' })
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  address: z.string().max(500).optional(),
  reporterNote: z.string().max(1000).optional(),
});

/** Validate nearby reports query params */
export const nearbyReportsQuerySchema = z.object({
  latitude: z.coerce
    .number({ required_error: 'Latitude is required' })
    .min(-90)
    .max(90),
  longitude: z.coerce
    .number({ required_error: 'Longitude is required' })
    .min(-180)
    .max(180),
  radiusKm: z.coerce.number().min(0.1).max(100).optional().default(5),
  status: z
    .enum([
      'PENDING',
      'VERIFIED',
      'ASSIGNED',
      'IN_PROGRESS',
      'COLLECTED',
      'RESOLVED',
      'REJECTED',
    ])
    .optional(),
  wasteType: z
    .enum([
      'HOUSEHOLD',
      'INDUSTRIAL',
      'ELECTRONIC',
      'MEDICAL',
      'CONSTRUCTION',
      'ORGANIC',
      'HAZARDOUS',
      'OTHER',
    ])
    .optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

// ============================================
// Task Validators
// ============================================

/** Validate task status update body */
export const updateTaskStatusSchema = z.object({
  status: z.enum(
    ['ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'FAILED'],
    { required_error: 'Status is required' }
  ),
  notes: z.string().max(1000).optional(),
});

/** Validate assign task body (admin) */
export const assignTaskSchema = z.object({
  reportId: z
    .string({ required_error: 'Report ID is required' })
    .uuid('Invalid report ID'),
  collectorId: z
    .string({ required_error: 'Collector ID is required' })
    .uuid('Invalid collector ID'),
  priority: z.number().int().min(1).max(4).optional().default(2),
  scheduledFor: z
    .string()
    .datetime({ message: 'Invalid date-time format (use ISO 8601)' })
    .optional(),
  notes: z.string().max(1000).optional(),
});

// ============================================
// Common Validators
// ============================================

/** Validate pagination query params */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

/** Validate UUID path parameter */
export const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid ID format'),
});

/** Validate report status filter query */
export const reportFilterSchema = z.object({
  status: z
    .enum([
      'PENDING',
      'VERIFIED',
      'ASSIGNED',
      'IN_PROGRESS',
      'COLLECTED',
      'RESOLVED',
      'REJECTED',
    ])
    .optional(),
  wasteType: z
    .enum([
      'HOUSEHOLD',
      'INDUSTRIAL',
      'ELECTRONIC',
      'MEDICAL',
      'CONSTRUCTION',
      'ORGANIC',
      'HAZARDOUS',
      'OTHER',
    ])
    .optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  sortBy: z.enum(['createdAt', 'severity', 'status']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

/** Validate heatmap query params */
export const heatmapQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional().default(30),
  wasteType: z
    .enum([
      'HOUSEHOLD',
      'INDUSTRIAL',
      'ELECTRONIC',
      'MEDICAL',
      'CONSTRUCTION',
      'ORGANIC',
      'HAZARDOUS',
      'OTHER',
    ])
    .optional(),
});

// ============================================
// Type Exports (inferred from Zod schemas)
// ============================================

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type NearbyReportsQueryInput = z.infer<typeof nearbyReportsQuerySchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
export type AssignTaskInput = z.infer<typeof assignTaskSchema>;
export type ReportFilterInput = z.infer<typeof reportFilterSchema>;
export type HeatmapQueryInput = z.infer<typeof heatmapQuerySchema>;

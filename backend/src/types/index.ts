// ============================================
// WasteWatch - TypeScript Type Definitions
// Central type definitions used across the app
// ============================================

import { Request } from 'express';
import {
  Role,
  WasteSeverity,
  WasteType,
  ReportStatus,
  TaskStatus,
  NotificationType,
} from '@prisma/client';

// Re-export Prisma enums for convenience
export {
  Role,
  WasteSeverity,
  WasteType,
  ReportStatus,
  TaskStatus,
  NotificationType,
};

// ============================================
// Authentication Types
// ============================================

/** JWT payload embedded in tokens */
export interface JwtPayload {
  userId: string;
  email: string;
  role: Role;
  iat?: number;
  exp?: number;
}

/** Express Request augmented with authenticated user data */
export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
  file?: Express.Multer.File;
  files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] };
}

// ============================================
// API Response Types
// ============================================

/** Standard API success response */
export interface ApiSuccessResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

/** Standard API error response */
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ValidationError[];
  stack?: string;
}

/** Pagination metadata */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** Individual validation error detail */
export interface ValidationError {
  field: string;
  message: string;
}

// ============================================
// Auth DTOs
// ============================================

/** Registration request body */
export interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: Role;
}

/** Login request body */
export interface LoginDto {
  email: string;
  password: string;
}

/** Auth response with user + token */
export interface AuthResponse {
  user: UserProfile;
  token: string;
}

/** Sanitized user profile (no password hash) */
export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  avatarUrl: string | null;
  isActive: boolean;
  createdAt: Date;
}

// ============================================
// Report DTOs
// ============================================

/** Create report request body */
export interface CreateReportDto {
  title: string;
  description: string;
  wasteType: WasteType;
  severity?: WasteSeverity;
  latitude: number;
  longitude: number;
  address?: string;
  reporterNote?: string;
}

/** Query parameters for fetching nearby reports */
export interface NearbyReportsQuery {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  status?: ReportStatus;
  wasteType?: WasteType;
  page?: number;
  limit?: number;
}

/** A report with computed distance from a reference point */
export interface ReportWithDistance {
  id: string;
  title: string;
  description: string;
  wasteType: WasteType;
  severity: WasteSeverity;
  status: ReportStatus;
  imageUrls: string[];
  latitude: number;
  longitude: number;
  address: string | null;
  city: string | null;
  state: string | null;
  distanceKm: number;
  reporterId: string;
  createdAt: Date;
}

// ============================================
// Task DTOs
// ============================================

/** Update task status request body */
export interface UpdateTaskStatusDto {
  status: TaskStatus;
  notes?: string;
}

/** Assign task request body (admin) */
export interface AssignTaskDto {
  reportId: string;
  collectorId: string;
  priority?: number;
  scheduledFor?: string;
  notes?: string;
}

// ============================================
// Admin / Analytics Types
// ============================================

/** Dashboard analytics summary */
export interface AnalyticsSummary {
  totalReports: number;
  reportsByStatus: Record<string, number>;
  reportsByType: Record<string, number>;
  reportsBySeverity: Record<string, number>;
  totalCollectors: number;
  activeCollectors: number;
  totalTasks: number;
  completedTasks: number;
  averageResolutionTimeHours: number | null;
  reportsThisWeek: number;
  reportsThisMonth: number;
}

/** Heatmap data point for visualization */
export interface HeatmapPoint {
  latitude: number;
  longitude: number;
  intensity: number; // report count at this location
}

/** Collector summary for admin dashboard */
export interface CollectorSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  totalTasks: number;
  completedTasks: number;
  activeTasks: number;
  completionRate: number;
}

// ============================================
// Geocoding Types
// ============================================

/** Reverse geocoding result from Nominatim */
export interface GeocodingResult {
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  displayName: string | null;
}

// ============================================
// Firebase Types
// ============================================

/** Result of a Firebase Storage upload */
export interface UploadResult {
  url: string;
  path: string;
  filename: string;
  contentType: string;
  size: number;
}

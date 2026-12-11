export type UserRole = 'CITIZEN' | 'COLLECTOR' | 'ADMIN';

export type WasteSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type WasteType =
  | 'HOUSEHOLD'
  | 'INDUSTRIAL'
  | 'ELECTRONIC'
  | 'MEDICAL'
  | 'CONSTRUCTION'
  | 'ORGANIC'
  | 'HAZARDOUS'
  | 'OTHER';

export type ReportStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COLLECTED'
  | 'RESOLVED'
  | 'REJECTED';

export type TaskStatus =
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'EN_ROUTE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'FAILED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
  isActive: boolean;
}

export interface WasteReport {
  id: string;
  title: string;
  description: string;
  wasteType: WasteType;
  severity: WasteSeverity;
  status: ReportStatus;
  imageUrls: string[];
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  state?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  adminNote?: string;
  rejectionReason?: string;
  reporter?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
  };
  tasks?: Array<{
    id: string;
    status: TaskStatus;
    priority: number;
    proofImageUrls?: string[];
    completedAt?: string;
    collector: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
    };
  }>;
}

export interface Collector {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  isActive?: boolean;
  activeTasksCount: number;
  completedTasksCount?: number;
}

export interface HeatmapPoint {
  id: string;
  latitude: number;
  longitude: number;
  weight: number;
  wasteType: WasteType;
  status: ReportStatus;
}

export interface AnalyticsSummary {
  summary: {
    totalReports: number;
    pendingReports: number;
    assignedReports: number;
    inProgressReports: number;
    collectedReports?: number;
    resolvedReports: number;
    rejectedReports: number;
    reportsToday: number;
    totalCitizens: number;
    totalCollectors: number;
  };
  reportsByWasteType: Record<string, number>;
  reportsBySeverity: Record<string, number>;
}

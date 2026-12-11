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
  distanceKm?: number;
  distanceMeters?: number;
  rejectionReason?: string;
  tasks?: Array<{
    id: string;
    status: TaskStatus;
    proofImageUrls?: string[];
    completedAt?: string;
  }>;
  createdAt: string;
}

export interface CollectionTask {
  id: string;
  status: TaskStatus;
  priority: number;
  notes?: string;
  proofImageUrls?: string[];
  report: WasteReport;
  scheduledFor?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  reportId?: string | null;
  createdAt: string;
}

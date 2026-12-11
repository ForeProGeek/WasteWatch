// ============================================
// WasteWatch - Report Controller
// Handles waste report CRUD operations with
// image upload and parameterized PostGIS spatial
// queries for nearby report discovery.
// ============================================

import { Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AuthenticatedRequest, ReportWithDistance } from '../types';
import { sendSuccess, sendError, buildPaginationMeta } from '../utils/apiResponse';
import {
  createReportSchema,
  nearbyReportsQuerySchema,
  uuidParamSchema,
  paginationSchema,
} from '../utils/validators';
import { uploadMultipleToFirebase } from '../services/firebase.service';
import { reverseGeocode } from '../services/geocoding.service';

function getRequestBaseUrl(req: AuthenticatedRequest): string {
  const host = req.get('host');
  if (!host) {
    return `http://localhost:${process.env.PORT || '5000'}`;
  }
  return `${req.protocol}://${host}`;
}

export async function createReport(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const body = {
    ...req.body,
    latitude: parseFloat(req.body.latitude),
    longitude: parseFloat(req.body.longitude),
  };

  const validation = createReportSchema.safeParse(body);
  if (!validation.success) {
    sendError(
      res,
      'Validation failed',
      400,
      validation.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const data = validation.data;

  let imageUrls: string[] = [];
  let uploadedPaths: string[] = [];
  if (req.files && Array.isArray(req.files) && req.files.length > 0) {
    try {
      const uploadResults = await uploadMultipleToFirebase(
        req.files,
        'reports',
        getRequestBaseUrl(req)
      );
      imageUrls = uploadResults.map((r) => r.url);
      uploadedPaths = uploadResults.map((r) => r.path);
    } catch (uploadError) {
      console.error('Image upload failed:', uploadError);
      sendError(res, 'Failed to upload images. Please try again.', 500);
      return;
    }
  }

  let geoResult = {
    address: data.address || null,
    city: null as string | null,
    state: null as string | null,
    country: 'Nigeria' as string | null,
  };

  try {
    const geocoded = await reverseGeocode(data.latitude, data.longitude);
    geoResult = {
      address: data.address || geocoded.address,
      city: geocoded.city,
      state: geocoded.state,
      country: geocoded.country || 'Nigeria',
    };
  } catch (geoError) {
    console.warn('Reverse geocoding failed, using provided address:', geoError);
  }

  let report;
  try {
    report = await prisma.wasteReport.create({
      data: {
        title: data.title,
        description: data.description,
        wasteType: data.wasteType,
        severity: data.severity,
        imageUrls,
        latitude: data.latitude,
        longitude: data.longitude,
        address: geoResult.address,
        city: geoResult.city,
        state: geoResult.state,
        country: geoResult.country,
        reporterNote: data.reporterNote || null,
        reporterId: req.user.userId,
      },
      include: {
        reporter: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  } catch (dbError) {
    // Rollback orphaned local files if database insert fails
    for (const relPath of uploadedPaths) {
      try {
        const fs = await import('fs');
        const path = await import('path');
        const absPath = path.join(process.cwd(), relPath);
        if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
      } catch {
        // best-effort cleanup
      }
    }
    throw dbError;
  }

  try {
    await prisma.$executeRaw`
      UPDATE waste_reports
      SET location = ST_SetSRID(ST_MakePoint(${data.longitude}, ${data.latitude}), 4326)
      WHERE id = ${report.id}
    `;
  } catch (gisError) {
    console.warn('PostGIS geometry update failed:', gisError);
  }

  sendSuccess(res, report, 'Waste report created successfully', 201);
}

export async function getMyReports(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const { page, limit } = paginationSchema.parse(req.query);
  const skip = (page - 1) * limit;

  const total = await prisma.wasteReport.count({
    where: { reporterId: req.user.userId },
  });

  const reports = await prisma.wasteReport.findMany({
    where: { reporterId: req.user.userId },
    orderBy: { createdAt: 'desc' },
    skip,
    take: limit,
    include: {
      tasks: {
        select: {
          id: true,
          status: true,
          proofImageUrls: true,
          completedAt: true,
          collector: {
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
  sendSuccess(res, reports, 'Reports retrieved successfully', 200, meta);
}

export async function getNearbyReports(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const validation = nearbyReportsQuerySchema.safeParse(req.query);
  if (!validation.success) {
    sendError(
      res,
      'Validation failed',
      400,
      validation.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const { latitude, longitude, radiusKm, status, wasteType, page, limit } =
    validation.data;

  const offset = (page - 1) * limit;
  const radiusMeters = radiusKm * 1000;

  const statusClause = status
    ? Prisma.sql`AND wr.status::text = ${status}`
    : Prisma.sql`AND wr.status::text <> 'REJECTED'`;
  const typeClause = wasteType
    ? Prisma.sql`AND wr.waste_type::text = ${wasteType}`
    : Prisma.empty;

  try {
    const countResult = await prisma.$queryRaw<[{ count: bigint }]>(Prisma.sql`
      SELECT COUNT(*) AS count
      FROM waste_reports wr
      WHERE wr.location IS NOT NULL
        AND ST_DWithin(
          wr.location::geography,
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
          ${radiusMeters}
        )
        ${statusClause}
        ${typeClause}
    `);

    const total = Number(countResult[0]?.count || 0);

    const reports = await prisma.$queryRaw<ReportWithDistance[]>(Prisma.sql`
      SELECT
        wr.id,
        wr.title,
        wr.description,
        wr.waste_type AS "wasteType",
        wr.severity,
        wr.status,
        wr.image_urls AS "imageUrls",
        wr.latitude,
        wr.longitude,
        wr.address,
        wr.city,
        wr.state,
        wr.reporter_id AS "reporterId",
        wr.created_at AS "createdAt",
        ROUND(
          (ST_Distance(
            wr.location::geography,
            ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
          ) / 1000.0)::numeric,
          2
        )::float AS "distanceKm"
      FROM waste_reports wr
      WHERE wr.location IS NOT NULL
        AND ST_DWithin(
          wr.location::geography,
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
          ${radiusMeters}
        )
        ${statusClause}
        ${typeClause}
      ORDER BY "distanceKm" ASC
      LIMIT ${limit} OFFSET ${offset}
    `);

    const meta = buildPaginationMeta(page, limit, total);
    sendSuccess(res, reports, 'Nearby reports retrieved successfully', 200, meta);
  } catch (error) {
    console.error('Spatial query failed:', error);

    const degreeApprox = radiusKm / 111.32;

    const fallbackReports = await prisma.wasteReport.findMany({
      where: {
        latitude: {
          gte: latitude - degreeApprox,
          lte: latitude + degreeApprox,
        },
        longitude: {
          gte: longitude - degreeApprox,
          lte: longitude + degreeApprox,
        },
        ...(status ? { status } : { status: { not: 'REJECTED' } }),
        ...(wasteType && { wasteType }),
      },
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
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
    });

    sendSuccess(
      res,
      fallbackReports,
      'Nearby reports retrieved (approximate)',
      200
    );
  }
}

export async function getReportById(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  const paramValidation = uuidParamSchema.safeParse(req.params);
  if (!paramValidation.success) {
    sendError(res, 'Invalid report ID format.', 400);
    return;
  }

  const { id } = paramValidation.data;
  const isPrivileged = req.user.role === 'ADMIN';

  const report = await prisma.wasteReport.findUnique({
    where: { id },
    include: {
      reporter: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          ...(isPrivileged && { email: true, phone: true }),
          avatarUrl: true,
        },
      },
      tasks: {
        include: {
          collector: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              ...(isPrivileged && { email: true, phone: true }),
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!report) {
    sendError(res, 'Report not found.', 404);
    return;
  }

  // Only reveal reporter's own email to themselves (never expose reporter PII to other citizens)
  if (!isPrivileged && report.reporterId !== req.user.userId) {
    sendSuccess(
      res,
      {
        ...report,
        reporterNote: undefined,
      },
      'Report retrieved successfully'
    );
    return;
  }

  sendSuccess(res, report, 'Report retrieved successfully');
}

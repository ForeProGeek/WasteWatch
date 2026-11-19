// ============================================
// WasteWatch - Report Controller
// Handles waste report CRUD operations with
// Firebase image upload and PostGIS spatial
// queries for nearby report discovery.
// ============================================

import { Request, Response } from 'express';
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

/**
 * Create a new waste report.
 * Uploads images to Firebase, reverse geocodes the coordinates,
 * and inserts the report with a PostGIS geometry point.
 *
 * POST /api/reports
 * Body: multipart/form-data with fields + images
 * Requires: Bearer token (CITIZEN role)
 */
export async function createReport(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    sendError(res, 'Authentication required.', 401);
    return;
  }

  // Parse numeric fields from multipart form data
  const body = {
    ...req.body,
    latitude: parseFloat(req.body.latitude),
    longitude: parseFloat(req.body.longitude),
  };

  // Validate request body
  const validation = createReportSchema.safeParse(body);
  if (!validation.success) {
    sendError(res, 'Validation failed', 400,
      validation.error.errors.map(e => ({
        field: e.path.join('.'),
        message: e.message,
      }))
    );
    return;
  }

  const data = validation.data;

  // Upload images to Firebase Storage (if any)
  let imageUrls: string[] = [];
  if (req.files && Array.isArray(req.files) && req.files.length > 0) {
    try {
      const uploadResults = await uploadMultipleToFirebase(req.files, 'reports');
      imageUrls = uploadResults.map((r) => r.url);
    } catch (uploadError) {
      console.error('Image upload failed:', uploadError);
      sendError(res, 'Failed to upload images. Please try again.', 500);
      return;
    }
  }

  // Reverse geocode coordinates to get address info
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

  // Create the report record in the database
  const report = await prisma.wasteReport.create({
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
          email: true,
        },
      },
    },
  });

  // Insert the PostGIS geometry point via raw SQL.
  // This is done separately because Prisma doesn't natively support PostGIS geometry types.
  try {
    await prisma.$executeRaw`
      UPDATE waste_reports
      SET location = ST_SetSRID(ST_MakePoint(${data.longitude}, ${data.latitude}), 4326)
      WHERE id = ${report.id}
    `;
  } catch (gisError) {
    // Non-fatal: the report is still created with lat/lng columns
    console.warn('PostGIS geometry update failed:', gisError);
  }

  sendSuccess(res, report, 'Waste report created successfully', 201);
}

/**
 * Get all reports submitted by the authenticated user.
 *
 * GET /api/reports/mine
 * Query: ?page=1&limit=20
 * Requires: Bearer token
 */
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

  // Count total reports for pagination
  const total = await prisma.wasteReport.count({
    where: { reporterId: req.user.userId },
  });

  // Fetch paginated reports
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

/**
 * Get reports near a geographic location using PostGIS spatial queries.
 * Uses ST_DWithin for efficient distance-based filtering and
 * ST_Distance for sorting by proximity.
 *
 * GET /api/reports/nearby
 * Query: ?latitude=6.5&longitude=3.4&radiusKm=5&status=PENDING&page=1&limit=20
 */
export async function getNearbyReports(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  // Validate query parameters
  const validation = nearbyReportsQuerySchema.safeParse(req.query);
  if (!validation.success) {
    sendError(res, 'Validation failed', 400,
      validation.error.errors.map(e => ({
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

  // Build dynamic WHERE clauses for optional filters
  const statusFilter = status ? `AND wr.status = '${status}'` : '';
  const typeFilter = wasteType ? `AND wr.waste_type = '${wasteType}'` : '';

  try {
    // Count matching reports within the radius
    const countResult = await prisma.$queryRawUnsafe<[{ count: bigint }]>(`
      SELECT COUNT(*) as count
      FROM waste_reports wr
      WHERE wr.location IS NOT NULL
        AND ST_DWithin(
          wr.location::geography,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
          $3
        )
        ${statusFilter}
        ${typeFilter}
    `, longitude, latitude, radiusMeters);

    const total = Number(countResult[0]?.count || 0);

    // Fetch nearby reports sorted by distance
    const reports = await prisma.$queryRawUnsafe<ReportWithDistance[]>(`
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
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
          ) / 1000.0)::numeric,
          2
        ) AS "distanceKm"
      FROM waste_reports wr
      WHERE wr.location IS NOT NULL
        AND ST_DWithin(
          wr.location::geography,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
          $3
        )
        ${statusFilter}
        ${typeFilter}
      ORDER BY "distanceKm" ASC
      LIMIT $4 OFFSET $5
    `, longitude, latitude, radiusMeters, limit, offset);

    const meta = buildPaginationMeta(page, limit, total);
    sendSuccess(res, reports, 'Nearby reports retrieved successfully', 200, meta);
  } catch (error) {
    console.error('Spatial query failed:', error);

    // Fallback: use basic lat/lng bounding box if PostGIS is unavailable
    console.warn('Falling back to bounding box query...');
    const degreeApprox = radiusKm / 111.32; // rough conversion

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
        ...(status && { status }),
        ...(wasteType && { wasteType }),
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

/**
 * Get a single report by its ID.
 *
 * GET /api/reports/:id
 * Requires: Bearer token
 */
export async function getReportById(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  // Validate the ID parameter
  const paramValidation = uuidParamSchema.safeParse(req.params);
  if (!paramValidation.success) {
    sendError(res, 'Invalid report ID format.', 400);
    return;
  }

  const { id } = paramValidation.data;

  const report = await prisma.wasteReport.findUnique({
    where: { id },
    include: {
      reporter: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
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
              email: true,
              phone: true,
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

  sendSuccess(res, report, 'Report retrieved successfully');
}

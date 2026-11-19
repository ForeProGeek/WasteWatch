# WasteWatch — API Specification

**Base URL:** `http://localhost:5000/api`

**Authentication:** Bearer JWT token in `Authorization` header

---

## Authentication

### POST `/auth/register`

Register a new user account.

**Body:**
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "citizen",
  "phone": "+2348012345678"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": { "id": "uuid", "fullName": "John Doe", "email": "john@example.com", "role": "citizen" },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### POST `/auth/login`

**Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "fullName": "John Doe", "role": "citizen" },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### GET `/auth/me`
🔒 **Requires Auth**

Returns the currently authenticated user's profile.

---

## Waste Reports

### POST `/reports`
🔒 **Requires Auth** (citizen)

Create a new waste report with photo upload.

**Content-Type:** `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `latitude` | float | Yes | GPS latitude |
| `longitude` | float | Yes | GPS longitude |
| `category` | string | Yes | `household`, `e_waste`, `hazardous`, `construction`, `organic` |
| `severity` | string | Yes | `low`, `medium`, `high`, `critical` |
| `description` | string | No | Text description of the waste |
| `images` | file[] | Yes | 1-5 image files (max 5MB each) |

**Response (201):**
```json
{
  "success": true,
  "message": "Report submitted successfully",
  "data": {
    "id": "uuid",
    "latitude": 6.5244,
    "longitude": 3.3792,
    "address": "12 Marina Road, Lagos Island, Lagos",
    "category": "household",
    "severity": "medium",
    "status": "pending",
    "imageUrls": ["https://firebasestorage.googleapis.com/..."],
    "createdAt": "2026-11-08T20:00:00.000Z"
  }
}
```

### GET `/reports/mine`
🔒 **Requires Auth** (citizen)

Get all reports submitted by the authenticated user.

**Query Params:** `?page=1&limit=10&status=pending`

### GET `/reports/nearby`
🔒 **Requires Auth**

Find reports near a GPS coordinate using PostGIS spatial query.

**Query Params:** `?lat=6.5244&lng=3.3792&radius=5` (radius in km)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "latitude": 6.5250,
      "longitude": 3.3800,
      "address": "Marina Street, Lagos",
      "category": "household",
      "severity": "high",
      "status": "pending",
      "distanceMeters": 450.23,
      "imageUrls": ["..."],
      "createdAt": "2026-11-08T20:00:00Z"
    }
  ]
}
```

### GET `/reports/:id`
🔒 **Requires Auth**

Get a single report by ID with full details.

---

## Collection Tasks

### GET `/tasks/assigned`
🔒 **Requires Auth** (collector)

Get all tasks assigned to the authenticated collector.

**Query Params:** `?status=assigned`

### PATCH `/tasks/:id/status`
🔒 **Requires Auth** (collector)

Update a task's status.

**Body:**
```json
{
  "status": "en_route",
  "notes": "On my way, ETA 15 minutes"
}
```

### POST `/tasks/:id/proof`
🔒 **Requires Auth** (collector)

Upload proof-of-clearance photo.

**Content-Type:** `multipart/form-data`

| Field | Type | Required |
|-------|------|----------|
| `image` | file | Yes |
| `notes` | string | No |

---

## Admin Endpoints

### GET `/admin/reports`
🔒 **Requires Auth** (admin)

Get all reports with filters.

**Query Params:** `?status=pending&category=hazardous&severity=high&page=1&limit=20&sortBy=createdAt&order=desc`

### POST `/admin/reports/:id/assign`
🔒 **Requires Auth** (admin)

Assign a waste report to a collector.

**Body:**
```json
{
  "collectorId": "uuid"
}
```

### GET `/admin/analytics`
🔒 **Requires Auth** (admin)

Get dashboard analytics.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "totalReports": 1247,
    "pendingReports": 89,
    "resolvedReports": 1100,
    "todayReports": 12,
    "averageResolutionHours": 4.5,
    "reportsByCategory": {
      "household": 520,
      "e_waste": 200,
      "hazardous": 150,
      "construction": 230,
      "organic": 147
    },
    "reportsByMonth": [
      { "month": "2026-10", "count": 180 },
      { "month": "2026-11", "count": 67 }
    ]
  }
}
```

### GET `/admin/heatmap`
🔒 **Requires Auth** (admin)

Get aggregated report locations for heatmap rendering.

**Response (200):**
```json
{
  "success": true,
  "data": [
    { "latitude": 6.5244, "longitude": 3.3792, "weight": 15 },
    { "latitude": 6.4500, "longitude": 3.4000, "weight": 8 }
  ]
}
```

### GET `/admin/collectors`
🔒 **Requires Auth** (admin)

List all collectors with their current task counts.

---

## Error Response Format

All errors follow this consistent format:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Email is required" }
  ]
}
```

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient role) |
| 404 | Not Found |
| 500 | Internal Server Error |

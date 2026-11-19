# WasteWatch — Entity Relationship Diagram (ERD)

## Full ERD

```mermaid
erDiagram
    USERS {
        uuid id PK "Primary Key"
        varchar full_name "NOT NULL"
        varchar email "UNIQUE, NOT NULL"
        varchar password_hash "NOT NULL"
        enum role "citizen | collector | admin"
        varchar phone "nullable"
        varchar avatar_url "nullable"
        boolean is_active "DEFAULT true"
        timestamp created_at "DEFAULT NOW()"
        timestamp updated_at "AUTO"
    }

    WASTE_REPORTS {
        uuid id PK "Primary Key"
        uuid reporter_id FK "References USERS.id"
        float latitude "NOT NULL"
        float longitude "NOT NULL"
        geometry location "PostGIS POINT(4326)"
        varchar address "Reverse geocoded"
        enum category "household | e_waste | hazardous | construction | organic"
        enum severity "low | medium | high | critical"
        enum status "pending | assigned | in_progress | resolved | rejected"
        text description "nullable"
        text[] image_urls "Array of Firebase URLs"
        uuid assigned_collector_id FK "References USERS.id, nullable"
        timestamp created_at "DEFAULT NOW()"
        timestamp updated_at "AUTO"
        timestamp resolved_at "nullable"
    }

    COLLECTION_TASKS {
        uuid id PK "Primary Key"
        uuid report_id FK "References WASTE_REPORTS.id"
        uuid collector_id FK "References USERS.id"
        enum status "assigned | en_route | arrived | cleared"
        text notes "nullable"
        varchar proof_image_url "nullable, Firebase URL"
        timestamp assigned_at "DEFAULT NOW()"
        timestamp completed_at "nullable"
    }

    NOTIFICATIONS {
        uuid id PK "Primary Key"
        uuid user_id FK "References USERS.id"
        varchar title "NOT NULL"
        text message "NOT NULL"
        boolean is_read "DEFAULT false"
        varchar type "report_update | task_assigned | system"
        varchar reference_id "nullable, links to report/task"
        timestamp created_at "DEFAULT NOW()"
    }

    USERS ||--o{ WASTE_REPORTS : "reports (reporter_id)"
    USERS ||--o{ WASTE_REPORTS : "assigned_to (assigned_collector_id)"
    USERS ||--o{ COLLECTION_TASKS : "performs (collector_id)"
    WASTE_REPORTS ||--o| COLLECTION_TASKS : "has_task (report_id)"
    USERS ||--o{ NOTIFICATIONS : "receives (user_id)"
```

---

## Table Descriptions

### USERS
Stores all system users across three roles: **Citizens** who submit reports, **Collectors** who clear waste, and **Admins** who manage the system.

### WASTE_REPORTS
Core table storing waste reports with **PostGIS spatial data**. The `location` column is a `geometry(Point, 4326)` type enabling spatial queries like "find all reports within 5km." Images are stored in Firebase Storage with URLs saved here.

### COLLECTION_TASKS
Tracks the lifecycle of a waste collection assignment from `assigned` → `en_route` → `arrived` → `cleared`. One-to-one with a waste report.

### NOTIFICATIONS
Stores user notifications for status updates, task assignments, and system messages.

---

## Spatial Indexes

```sql
-- PostGIS spatial index for fast geolocation queries
CREATE INDEX idx_waste_reports_location 
ON waste_reports USING GIST (location);

-- Compound index for filtered spatial queries
CREATE INDEX idx_waste_reports_status_location 
ON waste_reports USING GIST (location) 
WHERE status != 'resolved';
```

---

## Key Relationships

| Relationship | Type | Description |
|---|---|---|
| User → Reports | One-to-Many | A citizen can submit multiple waste reports |
| User → Collection Tasks | One-to-Many | A collector can have multiple assigned tasks |
| Report → Collection Task | One-to-One | Each report can have one active collection task |
| User → Notifications | One-to-Many | Users receive multiple notifications |
| Report → Assigned Collector | Many-to-One | Multiple reports can be assigned to one collector |

# WasteWatch — Use Case Diagrams

## Actors

| Actor | Description |
|-------|-------------|
| **Citizen** | General public user who reports waste via the mobile app |
| **Waste Collector** | Field worker who collects/clears reported waste |
| **Administrator** | Municipal/management authority who monitors and dispatches |
| **System** | The WasteWatch backend (automated processes) |

---

## Use Case 1: Citizen Use Cases

```mermaid
graph LR
    C["👤 Citizen"]
    C --> UC1["Register / Login"]
    C --> UC2["Submit Waste Report"]
    C --> UC3["View My Reports"]
    C --> UC4["Track Report Status"]
    C --> UC5["View Nearby Reports on Map"]
    C --> UC6["Receive Notifications"]
    UC2 --> UC2a["Capture Photo"]
    UC2 --> UC2b["Auto-Detect GPS Location"]
    UC2 --> UC2c["Select Waste Category"]
    UC2 --> UC2d["Set Severity Level"]
```

### UC2: Submit Waste Report (Detailed)
- **Primary Actor:** Citizen
- **Precondition:** User is authenticated
- **Main Flow:**
  1. Citizen opens the "Report" screen
  2. System auto-fetches GPS coordinates
  3. System reverse-geocodes coordinates to street address
  4. Citizen captures or selects a photo of the waste
  5. Citizen selects waste category (Household, E-waste, Hazardous, Construction, Organic)
  6. Citizen selects severity level (Low, Medium, High, Critical)
  7. Citizen adds optional description
  8. Citizen submits report
  9. System uploads image to Firebase Storage
  10. System saves report with coordinates to PostGIS database
  11. System shows confirmation with report ID
- **Postcondition:** Report exists in database with status "Pending"

---

## Use Case 2: Waste Collector Use Cases

```mermaid
graph LR
    WC["🚛 Waste Collector"]
    WC --> UC7["Login"]
    WC --> UC8["View Assigned Tasks"]
    WC --> UC9["Navigate to Report Location"]
    WC --> UC10["Update Task Status"]
    WC --> UC11["Upload Proof of Clearance"]
    UC10 --> UC10a["Mark as En Route"]
    UC10 --> UC10b["Mark as Arrived"]
    UC10 --> UC10c["Mark as Cleared"]
```

---

## Use Case 3: Administrator Use Cases

```mermaid
graph LR
    A["🏛️ Administrator"]
    A --> UC12["Login to Dashboard"]
    A --> UC13["View All Reports"]
    A --> UC14["View Heatmap of Waste Hotspots"]
    A --> UC15["Assign Report to Collector"]
    A --> UC16["View Analytics & Statistics"]
    A --> UC17["Manage Collectors"]
    UC16 --> UC16a["Reports Over Time"]
    UC16 --> UC16b["Reports by Category"]
    UC16 --> UC16c["Resolution Time Metrics"]
```

---

## Use Case 4: System (Automated)

```mermaid
graph LR
    S["⚙️ System"]
    S --> UC18["Send Push Notification on Assignment"]
    S --> UC19["Send Notification on Status Change"]
    S --> UC20["Reverse Geocode GPS to Address"]
    S --> UC21["Calculate Nearby Reports via PostGIS"]
```

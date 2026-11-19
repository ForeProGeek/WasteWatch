# WasteWatch — Data Flow Diagrams (DFD)

## Context Diagram (Level 0)

The highest-level view showing WasteWatch as a single process interacting with external entities.

```mermaid
flowchart LR
    Citizen["👤 Citizen"] -->|"Waste Report\n(photo, GPS, category)"| WW["🗑️ WasteWatch\nSystem"]
    WW -->|"Report Status\nNotifications"| Citizen
    WW -->|"Assigned Tasks\nNavigation Data"| Collector["🚛 Waste Collector"]
    Collector -->|"Status Updates\nProof of Clearance"| WW
    Admin["🏛️ Administrator"] -->|"Task Assignments\nQueries"| WW
    WW -->|"Reports Dashboard\nAnalytics & Heatmaps"| Admin
    WW <-->|"Image Upload/Download"| Firebase["☁️ Firebase\nStorage"]
    WW <-->|"Reverse Geocoding"| Nominatim["🗺️ Nominatim\nGeocoder"]
```

---

## Level 1 DFD

Breaking down the system into major processes.

```mermaid
flowchart TD
    subgraph External
        Citizen["👤 Citizen"]
        Collector["🚛 Collector"]
        Admin["🏛️ Admin"]
        Firebase["☁️ Firebase"]
        Nominatim["🗺️ Nominatim"]
    end

    subgraph "WasteWatch System"
        P1["1.0\nUser Authentication"]
        P2["2.0\nReport Management"]
        P3["3.0\nTask Management"]
        P4["4.0\nAdmin Analytics"]
        P5["5.0\nNotification Service"]
        D1[("D1: Users\nDatabase")]
        D2[("D2: Waste Reports\nDatabase")]
        D3[("D3: Collection Tasks\nDatabase")]
        D4[("D4: Notifications\nDatabase")]
    end

    Citizen -->|"Credentials"| P1
    P1 -->|"JWT Token"| Citizen
    P1 <-->|"User Data"| D1

    Citizen -->|"Photo + GPS + Category"| P2
    P2 -->|"Upload Image"| Firebase
    Firebase -->|"Image URL"| P2
    P2 -->|"GPS Coords"| Nominatim
    Nominatim -->|"Street Address"| P2
    P2 <-->|"Report Data"| D2
    P2 -->|"Report Confirmation"| Citizen

    Admin -->|"Assign Task"| P3
    P3 <-->|"Task Data"| D3
    P3 -->|"Task Assignment"| Collector
    Collector -->|"Status Update"| P3
    Collector -->|"Proof Photo"| Firebase

    Admin -->|"Query Request"| P4
    P4 -->|"Read Reports"| D2
    P4 -->|"Read Tasks"| D3
    P4 -->|"Dashboard Data\nHeatmap + Charts"| Admin

    P2 -->|"New Report Alert"| P5
    P3 -->|"Status Change"| P5
    P5 <-->|"Notification Data"| D4
    P5 -->|"Push Notification"| Citizen
    P5 -->|"Push Notification"| Collector
```

---

## Level 2 DFD — Report Submission Process (Process 2.0)

```mermaid
flowchart TD
    Citizen["👤 Citizen"]

    Citizen -->|"Open Report Form"| P2_1["2.1\nFetch GPS\nCoordinates"]
    P2_1 -->|"Lat, Lng"| P2_2["2.2\nReverse\nGeocode"]
    P2_2 -->|"Coords"| Nominatim["🗺️ Nominatim"]
    Nominatim -->|"Address"| P2_2
    P2_2 -->|"Display Address"| Citizen

    Citizen -->|"Photo"| P2_3["2.3\nUpload Image"]
    P2_3 -->|"Image File"| Firebase["☁️ Firebase"]
    Firebase -->|"Image URL"| P2_3

    Citizen -->|"Submit Form"| P2_4["2.4\nValidate &\nSave Report"]
    P2_1 -->|"Coordinates"| P2_4
    P2_3 -->|"Image URL"| P2_4
    P2_4 -->|"Store Report"| D2[("D2: Waste\nReports")]
    P2_4 -->|"Create Spatial Index"| PostGIS["📍 PostGIS\nSpatial Engine"]
    P2_4 -->|"Confirmation"| Citizen
    P2_4 -->|"Notify Admins"| P5["5.0\nNotification\nService"]
```

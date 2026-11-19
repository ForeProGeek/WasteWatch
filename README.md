# 🗑️ WasteWatch

**Mobile-Based Waste Reporting and Collection Management System Using Geolocation**

A comprehensive waste management platform that enables citizens to report illegal dumping and waste accumulation, connects waste collectors for efficient cleanup, and provides administrators with real-time analytics and fleet management.

## 🏗️ Architecture

```
┌──────────────────┐     ┌──────────────────────┐     ┌──────────────────┐
│  Citizens App    │────▶│  Backend REST API     │◀────│  Admin Dashboard │
│  (React Native)  │     │  (Node.js + Express)  │     │  (React.js)      │
│                  │     │                       │     │                  │
│  • Report waste  │     │  • JWT Authentication │     │  • Heatmaps      │
│  • GPS location  │     │  • PostGIS queries    │     │  • Dispatch      │
│  • Photo capture │     │  • Firebase Storage   │     │  • Analytics     │
│  • Track status  │     │  • Nominatim geocode  │     │  • Fleet mgmt   │
└──────────────────┘     └──────────┬───────────┘     └──────────────────┘
                                    │
                                    ▼
                         ┌──────────────────────┐
                         │  Collectors App View  │
                         │  (React Native)       │
                         │                       │
                         │  • GPS navigation     │
                         │  • Task management    │
                         │  • Status updates     │
                         │  • Proof of clearance │
                         └──────────────────────┘
```

## 📁 Project Structure

```
├── backend/              # Express.js REST API
├── mobile/               # React Native mobile app
├── admin-dashboard/      # React.js web dashboard
└── docs/                 # Project documentation
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native (TypeScript) |
| Backend | Node.js + Express.js (TypeScript) |
| Database | PostgreSQL + PostGIS |
| Maps | OpenStreetMap + Leaflet |
| Image Storage | Firebase Storage |
| Auth | JWT |
| Admin Dashboard | React.js + Leaflet.js |

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18
- PostgreSQL >= 14 with PostGIS extension
- Firebase project (for image storage)
- Git

### Backend Setup

```bash
cd backend
npm install
npm run prisma:generate      # Generate Prisma Client
npm run prisma:seed          # Seed test users and sample reports
npm run setup:gis            # Configure PostGIS spatial indexes and geometry
npm run dev                  # Start development server on port 5000
```

### Pre-Seeded Demo Accounts

All seeded accounts use password: `Password123!`

| Role | Email | Password | Scope |
|------|-------|----------|-------|
| **Admin** | `admin@wastewatch.ng` | `Password123!` | Web Admin Dashboard: Dispatch, Heatmap, Analytics |
| **Collector 1** | `collector1@wastewatch.ng` | `Password123!` | Mobile App (Collector view): Assigned routes & status updates |
| **Collector 2** | `collector2@wastewatch.ng` | `Password123!` | Mobile App (Collector view): Ikeja zone |
| **Citizen** | `citizen@example.com` | `Password123!` | Mobile App (Citizen view): Report waste & track status |

### Admin Dashboard Setup

```bash
cd admin-dashboard
npm install
npm run dev                 # Start Vite dev server on http://localhost:5173
```

### Mobile App Setup

```bash
cd mobile
npm install
npx expo start              # Start Expo dev server (press 'w' for web preview, or scan QR with Expo Go)
```

## 📄 License

This project is developed as a Final Year Project for academic purposes.

## 👤 Author

Joshua — Final Year Project, 2026/2027

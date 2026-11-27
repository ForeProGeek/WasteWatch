# 🗺️ WasteWatch — Team Onboarding & Project Roadmap Guide

Welcome to the **WasteWatch** repository! This document serves as the complete operational handbook for the **Team Lead** and **Team Members**. It details everything required to clone, install, run, test, and collaborate on the WasteWatch ecosystem.

---

## 📋 Table of Contents
1. [Project Overview & Architecture](#1-project-overview--architecture)
2. [Software Prerequisites (What You Need to Install)](#2-software-prerequisites-what-you-need-to-install)
3. [Repository Directory Tour](#3-repository-directory-tour)
4. [Step-by-Step Setup Guide (Running the Project)](#4-step-by-step-setup-guide-running-the-project)
   - [Part A: Backend REST API](#part-a-backend-rest-api)
   - [Part B: Admin Web Dashboard](#part-b-admin-web-dashboard)
   - [Part C: Mobile Application (Expo)](#part-c-mobile-application-expo)
5. [Pre-Seeded Test Accounts](#5-pre-seeded-test-accounts)
6. [Team Roles & Ownership Matrix](#6-team-roles--ownership-matrix)
7. [Comprehensive Development Roadmap](#7-comprehensive-development-roadmap)
8. [Git Collaboration & Branching Strategy](#8-git-collaboration--branching-strategy)
9. [Troubleshooting & Common Issues](#9-troubleshooting--common-issues)

---

## 1. Project Overview & Architecture

**WasteWatch** is a mobile and web-based waste reporting and collection management system that uses **geographic information systems (GIS)** to eliminate illegal open dumping.

The system consists of three interconnected subsystems:
1. **Mobile App (`mobile/`)**: Used by **Citizens** to submit photo + GPS waste reports, and by **Waste Collectors** to navigate to incidents and mark them resolved.
2. **Admin Web Dashboard (`admin-dashboard/`)**: Used by **Municipal Authorities** to monitor real-time incident reports, view spatial heatmaps, and dispatch field collectors.
3. **Backend REST API (`backend/`)**: Built on Node.js/Express with Prisma ORM and **PostGIS** spatial extensions, providing spatial radius queries (`ST_DWithin`) and centralized authentication.

```
┌─────────────────────────────────┐        ┌─────────────────────────────────┐
│       Citizens / Collectors     │        │      Municipal Administrators   │
│       Mobile App (React Native) │        │     Admin Dashboard (React.js)  │
└────────────────┬────────────────┘        └────────────────┬────────────────┘
                 │                                          │
                 │ HTTP / REST API                          │ HTTP / REST API
                 ▼                                          ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                    WasteWatch Backend API (Node.js + Express)              │
│      • JWT Authentication Middleware       • Multer Image Processing        │
│      • Spatial Calculations (PostGIS)       • Zod Input Validation         │
└─────────────────────────────────────┬──────────────────────────────────────┘
                                      │
                 ┌────────────────────┴───────────────────┐
                 ▼                                        ▼
┌─────────────────────────────────┐      ┌───────────────────────────────────┐
│   PostgreSQL + PostGIS Cloud    │      │    Storage Engine                 │
│   (Supabase Managed Database)   │      │    • Local Disk (`uploads/`)      │
│   • Spatial Index (GiST)        │      │    • Firebase Cloud Storage (Opt) │
└─────────────────────────────────┘      └───────────────────────────────────┘
```

---

## 2. Software Prerequisites (What You Need to Install)

Before setting up the project, make sure each team member has the following software installed on their machine:

### A. Required on Your Computer
| Software | Minimum Version | Download Link | Purpose |
|----------|-----------------|---------------|---------|
| **Node.js** | `v20.x` or `v22.x` | [nodejs.org](https://nodejs.org) | Runs the backend and frontend development servers |
| **Git** | `v2.40+` | [git-scm.com](https://git-scm.com) | Version control for pushing and pulling code |
| **VS Code** | Latest | [code.visualstudio.com](https://code.visualstudio.com) | Recommended IDE for all members |

### B. Required on Your Smartphone (Android or iOS)
- **Expo Go App**:
  - Download from Google Play Store (Android) or Apple App Store (iOS).
  - Used to test and run the mobile app instantly by scanning a terminal QR code (no Android Studio installation required).

### C. Recommended VS Code Extensions
- **Prisma** (for database schema syntax highlighting)
- **ESLint** & **Prettier** (for consistent code formatting)
- **Tailwind CSS / PostCSS** (optional)

---

## 3. Repository Directory Tour

```
Final Year Project/
├── backend/                  # REST API Server
│   ├── prisma/               # Database models, migrations, & PostGIS setup
│   │   ├── schema.prisma     # Prisma data schema (Users, Reports, Tasks)
│   │   ├── seed.ts           # Database seeder (creates demo users & incidents)
│   │   └── postgis-setup.ts  # Adds PostGIS geometry columns and GiST index
│   ├── src/
│   │   ├── controllers/      # Request handlers (auth, admin, report, task)
│   │   ├── middleware/       # JWT auth, role validation, upload handler
│   │   ├── routes/           # Express router endpoints
│   │   ├── services/         # Firebase upload fallback & Nominatim geocoding
│   │   ├── utils/            # Validators (Zod) and API response helpers
│   │   ├── app.ts            # Express configuration, CORS & route binding
│   │   └── server.ts         # Server startup & background DB reconnect logic
│   ├── uploads/              # Local storage folder for uploaded report photos
│   └── package.json          # Backend scripts and dependencies
│
├── admin-dashboard/          # Municipal Web Application
│   ├── src/
│   │   ├── api/              # Axios HTTP client with JWT interceptor
│   │   ├── components/       # Layout, Topbar, Sidebar, Leaflet map components
│   │   ├── context/          # AuthContext (login state & session management)
│   │   ├── pages/            # Login, Overview, Reports, Heatmap, Collectors, Analytics
│   │   ├── types/            # TypeScript interfaces
│   │   ├── App.tsx           # Router and Protected Routes
│   │   └── index.css         # Clean, responsive styles
│   └── vite.config.ts        # Vite build tool configuration
│
├── mobile/                   # React Native (Expo) Mobile Application
│   ├── src/
│   │   ├── api/              # API client with auto-detected Wi-Fi host IP
│   │   ├── context/          # AuthContext (stores token in AsyncStorage)
│   │   ├── navigation/       # CitizenNavigator, CollectorNavigator, AppNavigator
│   │   ├── screens/
│   │   │   ├── auth/         # LoginScreen, RegisterScreen
│   │   │   ├── citizen/      # ReportScreen, NearbyMapScreen, MyReportsScreen
│   │   │   ├── collector/    # AssignedTasksScreen, TaskDetailScreen
│   │   │   └── profile/      # ProfileScreen
│   │   ├── services/         # Hardware services (camera, GPS location)
│   │   └── theme/            # Color tokens and styling constants
│   ├── app.json              # Expo application configuration & permissions
│   ├── eas.json              # Standalone Android APK build configuration
│   └── package.json          # Mobile dependencies & build scripts
│
├── docs/                     # Technical specifications
│   ├── api-spec.md           # Complete REST API reference
│   ├── dfd.md                # Data Flow Diagrams (Level 0, 1, 2)
│   ├── erd.md                # Entity-Relationship Diagram
│   └── use-cases.md          # Detailed actor use-case descriptions
│
├── project-progress-report.md# Milestone verification report
└── README.md                 # Project root summary
```

---

## 4. Step-by-Step Setup Guide (Running the Project)

To run the full WasteWatch ecosystem, open **three terminal windows** in VS Code (one for each service).

---

### Part A: Backend REST API

1. Open Terminal 1 and navigate to the backend folder:
   ```powershell
   cd backend
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Create your `.env` file (if not already present):
   Create a file named `.env` in the `backend/` directory with the following contents:
   ```env
   PORT=5000
   NODE_ENV=development

   # Supabase PostgreSQL Database with PostGIS
   DATABASE_URL="postgresql://postgres.wdlhipbvxexgwnajmwsd:kennym%40rv%40kin%25@aws-0-eu-west-2.pooler.supabase.com:5432/postgres?sslmode=require&pgbouncer=true&connection_limit=5&pool_timeout=30"

   # JWT Auth Secret
   JWT_SECRET="wastewatch-dev-secret-key-replace-in-production-123456"
   JWT_EXPIRES_IN="7d"

   # Upload Configuration
   MAX_FILE_SIZE_MB=10
   MAX_FILES_PER_REPORT=5
   ```
4. Generate the Prisma database client:
   ```powershell
   npx prisma generate
   ```
5. *(Optional - only needed if setting up a fresh database)*:
   ```powershell
   # Sync schema to DB:
   npx prisma db push

   # Seed initial demo accounts:
   npm run prisma:seed

   # Set up spatial PostGIS geometry indexes:
   npm run setup:gis
   ```
6. Start the Backend API server:
   ```powershell
   npm run dev
   ```
   **Verification:** You should see:
   ```
   ✅ WasteWatch server listening on http://0.0.0.0:5000
   ✅ Database connected successfully
   ```
   Visit `http://localhost:5000/api/health` in your browser to confirm.

---

### Part B: Admin Web Dashboard

1. Open Terminal 2 and navigate to the dashboard folder:
   ```powershell
   cd admin-dashboard
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the Vite development server:
   ```powershell
   npm run dev
   ```
4. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```
5. Log in with the pre-seeded admin account:
   - **Email:** `admin@wastewatch.ng`
   - **Password:** `Password123!`

---

### Part C: Mobile Application (Expo)

1. Open Terminal 3 and navigate to the mobile folder:
   ```powershell
   cd mobile
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the Expo development server:
   ```powershell
   npx expo start
   ```
4. A large QR code will appear in the terminal:
   - **Testing on Physical Android Phone:** Open the **Expo Go** app on your phone, tap **"Scan QR code"**, and scan the terminal QR code. Ensure your phone is connected to the same Wi-Fi / Hotspot as your computer.
   - **Testing on Android Emulator:** Press `a` in the terminal to launch on your connected Android emulator.
   - **Testing on Web Preview:** Press `w` in the terminal.

> [!TIP]
> **Automatic IP Detection:** The mobile app automatically detects your computer's Wi-Fi IP address (e.g., `10.160.228.230`) from the Metro bundler. You do **not** need to manually edit IP addresses to connect your phone to the backend.

---

## 5. Pre-Seeded Test Accounts

The database comes pre-seeded with 4 test accounts and sample waste incidents across Lagos:

| Role | Name | Email Address | Password | Permissions / Capabilities |
|------|------|---------------|----------|----------------------------|
| **ADMIN** | Admin Officer | `admin@wastewatch.ng` | `Password123!` | Access web dashboard, assign collectors, view heatmaps & analytics |
| **COLLECTOR** | Babatunde Ojo | `collector1@wastewatch.ng` | `Password123!` | View assigned tasks, navigate to site, update status to RESOLVED |
| **COLLECTOR** | Chidi Eze | `collector2@wastewatch.ng` | `Password123!` | View assigned tasks, navigate to site, update status to RESOLVED |
| **CITIZEN** | Emeka Adeleke | `citizen@example.com` | `Password123!` | Submit waste reports with photo & GPS, track report progress |

---

## 6. Team Roles & Ownership Matrix

To ensure our team delivers a distinction-grade Final Year Project, responsibilities are divided across the three members:

### 👑 Team Lead (Backend & Systems Architect)
- **Primary Domain:** `backend/`, Database, Deployment & Git
- **Key Responsibilities:**
  1. Maintain the Node.js/Express API and Prisma ORM schemas.
  2. Ensure the Supabase database connection and PostGIS spatial indexing stay reliable.
  3. Lead cloud deployment (deploying backend to Render/Railway for cellular phone testing).
  4. Review and merge all Git pull requests to maintain code stability.
  5. Coordinate project defense preparation and live demonstration rehearsal.

### 📱 Second Member (Mobile Application Lead)
- **Primary Domain:** `mobile/` (React Native / Expo)
- **Key Responsibilities:**
  1. Test and optimize camera capture and GPS geolocation on diverse Android devices.
  2. Implement offline report caching (saving reports locally when cellular reception drops).
  3. Polish collector navigation (opening Google Maps / OpenStreetMap for turn-by-turn navigation).
  4. Trigger and test the standalone Android APK compilation via EAS (`npm run build:apk`).
  5. Conduct real-world field testing (walking outside, submitting reports with photos, verifying GPS coordinates).

### 🖥️ Third Member (Admin Dashboard & Documentation Lead)
- **Primary Domain:** `admin-dashboard/` & `docs/`
- **Key Responsibilities:**
  1. Maintain and refine the Admin Web Dashboard UI (filters, tables, modals).
  2. Enhance the Leaflet map views (color-coded pins, cluster density legends).
  3. Lead the drafting and formatting of the formal academic **Final Year Project Report (Chapters 1–5)**.
  4. Design the official project defense slide deck (PowerPoint / Canva).
  5. Record the backup demo video showing end-to-end report creation and resolution.

---

## 7. Comprehensive Development Roadmap

### Phase 1: Foundation & Core Ecosystem (✅ COMPLETED)
- [x] Project architecture design and technical documentation (`erd.md`, `dfd.md`, `use-cases.md`, `api-spec.md`).
- [x] Backend API scaffolding with JWT authentication and role authorization (`ADMIN`, `COLLECTOR`, `CITIZEN`).
- [x] PostgreSQL database deployment on Supabase with PostGIS spatial extension.
- [x] Spatial queries implemented for nearby reports (`ST_DWithin`, `ST_Distance`).
- [x] Admin Web Dashboard with KPI cards, Leaflet map, reports table, and collector dispatch modal.
- [x] Mobile app navigation (Citizen vs. Collector flows) with camera and location services.
- [x] End-to-end verification and testing (35/35 API calls passing, 0 TypeScript errors).
- [x] Standalone Android APK build configuration (`eas.json`).

### Phase 2: Polish & Field Optimization (📍 CURRENT PHASE)
- [ ] **Mobile Real-World Field Testing**: Walk outside, test photo upload + GPS accuracy on Android phone.
- [ ] **Turn-by-turn Navigation**: Add a button on collector task view to open destination in external Google Maps.
- [ ] **Standalone APK Generation**: Run `npm run build:apk` to generate download link for `WasteWatch.apk`.
- [ ] **Offline Queuing (Optional)**: Store reports in AsyncStorage if network drops and sync on reconnect.

### Phase 3: Academic Deliverables & Defense Prep (⏳ UPCOMING)
- [ ] **FYP Dissertation Writing**:
  - Chapter 1: Introduction, Problem Statement, Aims & Objectives
  - Chapter 2: Literature Review & Review of Existing Systems
  - Chapter 3: System Analysis, Requirements & Methodology
  - Chapter 4: System Architecture, Database Design & Implementation
  - Chapter 5: Testing, Discussion, Conclusion & Recommendations
- [ ] **Defense Presentation Slides**: 12–15 slide presentation deck summarizing problem, solution, demo, and contributions.
- [ ] **Backup Demo Video**: High-definition screen recording of the full citizen-to-admin-to-collector lifecycle.

---

## 8. Git Collaboration & Branching Strategy

To keep the repository clean and avoid code conflicts:

### Branch Naming Conventions
- `master` or `main`: Production-ready, stable code. Only working, tested code should be merged here.
- `feature/<name>`: New features (e.g., `feature/offline-queue`, `feature/google-maps-link`).
- `fix/<name>`: Bug fixes (e.g., `fix/collector-card-style`).
- `docs/<name>`: Academic report and documentation updates.

### Workflow Rules
1. **Pull before you start working**:
   ```powershell
   git pull origin master
   ```
2. **Create a new branch for your task**:
   ```powershell
   git checkout -b feature/my-new-feature
   ```
3. **Commit with descriptive messages**:
   ```powershell
   git add .
   git commit -m "feat(mobile): add external navigation button for collectors"
   ```
4. **Push your branch and notify the Team Lead**:
   ```powershell
   git push origin feature/my-new-feature
   ```

---

## 9. Troubleshooting & Common Issues

### 1. Port 5000 is already in use (`EADDRINUSE`)
- **Reason:** A previous backend process did not terminate completely.
- **Solution (Windows PowerShell):**
  ```powershell
  # Find PID using port 5000:
  netstat -ano | findstr :5000
  # Kill the process (replace <PID> with number from right column):
  taskkill /PID <PID> /F
  ```

### 2. Mobile app says "Network Error" when logging in
- **Reason:** Phone cannot reach the laptop's backend server.
- **Solution:**
  1. Ensure both your computer and phone are connected to the **exact same Wi-Fi network** or smartphone hotspot.
  2. Verify your computer's firewall allows incoming connections on port 5000.
  3. Check [client.ts](file:///c:/Users/DELL/Documents/JOSHUA'S%20FILE/ProGeek/Final%20Year%20Project/mobile/src/api/client.ts) — it automatically uses your Wi-Fi IP, but if your IP changed, restart `npx expo start -c` to clear the cache.

### 3. Database connection timeout (`P2024`)
- **Reason:** High network latency to Supabase cloud.
- **Solution:** In `backend/.env`, verify `DATABASE_URL` includes:
  `connection_limit=5&pool_timeout=30`.

### 4. Admin Dashboard layout is zoomed or cut off
- **Solution:** Press `Ctrl + 0` in your browser to reset the zoom level to 100%. All styles have been optimized for 100% viewport width.

---

**Prepared by:** WasteWatch Development Team  
**Institution:** Final Year Project / Software Engineering  
**Version:** 1.0.0

# PulseCare — Health Clinic Management System

An intelligent, zero-latency clinical operations dashboard and electronic health record (EHR) platform built with a 100% free-tier architecture.

---

## 🌟 Key Features

- **Interactive 3D Medical Visualizer**: Three.js WebGL hero animation reacting to mouse telemetry.
- **Multi-Role Clinical Access**: Immediate role-switching for **Admin (Chief Medical Officer)**, **Attending Doctor**, and **Patient**.
- **Real-Time Appointments Roster**: Consultation scheduling, status lifecycle transitions (`Scheduled` ➔ `Confirmed` ➔ `In Progress` ➔ `Completed`), and synchronized notifications.
- **Patient Electronic Health Records (EHR)**: Demographic management, emergency contacts, blood group filtering, and allergy alert tags.
- **Specialist Directory**: Departmental schedules, license registries, and consultation fees.
- **Digital Prescriptions & Vitals Monitor**: Vital signs tracking (Blood Pressure, Heart Rate, Temperature, SpO2), clinical diagnosis, and printable prescription slips.
- **Invoicing & Billing**: Revenue tracking, insurance claims handling, and payment receipt toggles.
- **In-App Notification Center**: Instant alerts for appointment confirmations, clinical updates, and billing activities.

---

## 🛠️ Technology Stack

- **Frontend**: React 19 + Vite
- **Styling**: Tailwind CSS v4 + Glassmorphism UI
- **State Management**: Zustand
- **3D Engine**: Three.js
- **Validation**: Zod
- **Backend & Auth**: Supabase (PostgreSQL 15+ with Row Level Security)
- **CI/CD**: GitHub Actions (Keep-alive wake-up automation)

---

## 🚀 Getting Started

### 1. Installation
```bash
# Clone the repository
git clone https://github.com/your-username/health-clinic-management-system.git
cd health-clinic-management-system

# Install dependencies
npm install
```

### 2. Development Server
```bash
npm run dev
# Or on Windows:
npm.cmd run dev
```
Open your browser at `http://localhost:5173/`.

### 3. Build for Production
```bash
npm run build
```

---

## 🔒 Database & RLS Security

The database schema and policies are defined in [`supabase/schema.sql`](./supabase/schema.sql). To connect a live Supabase database:
1. Create a free project at [Supabase](https://supabase.com).
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Add your credentials to `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

---

## 📄 License
MIT License

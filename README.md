# ReserveSync — Multi-Tenant Clinic Scheduling Engine & AI Triage

ReserveSync is a dual-environment healthcare operations platform featuring a consumer-facing **Patient Care & AI Triage Booking App** (App 1) and an enterprise **Internal Clinic Admin Portal** (App 2), backed by an Express + PostgreSQL backend and powered by Google Gemini for real-time symptom triage.

---

## 🌟 Architecture & Features

### 1. App 1: Patient Care & AI Triage (Frontend)
* **Real-Time Clinical Triage Agent**: Free-tier Gemini AI streaming agent that evaluates patient symptoms, provides clinical preparation tips, and attaches 1-click booking cards.
* **Specialty Routing & Booking**: Interactive weekly schedules across Orthopedics, Dental, General Medicine, and Cardiology with 6-digit OTP confirmation.
* **Direct Reception Directory**: Department-specific phone lines, operating hours, and on-duty coordinator shift statuses.

### 2. App 2: Internal Clinic Admin Portal
* **Master Daily Timeline**: Real-time multi-doctor appointment calendar and status updates.
* **Emergency Slot Blockouts & Shift Management**: Instant doctor schedule overrides.
* **Reception Desk Routing Management**: Live receptionist shift toggling (`Available`, `On Call`, `Off Shift`) with automatic backup coordinator overflow routing.

### 3. Backend REST API
* Node.js / Express with PostgreSQL (`pg`) database.
* Comprehensive controllers for appointments, staff/doctors, departments, and OTP verification.

---

## 🚀 Quick Start Guide

### Prerequisites
* **Node.js** (v18+ recommended)
* **PostgreSQL** database

---

### Step 1: Clone the Repository
```bash
git clone https://github.com/reubenbilon/ReserveSync.git
cd ReserveSync
```

---

### Step 2: Configure Environment Variables

1. **Frontend**:
   Copy `.env.example` in `frontend/` to `.env`:
   ```bash
   cd frontend
   cp .env.example .env
   ```
   Add your free Google Gemini API key:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   GEMINI_MODEL="gemini-3.1-flash-lite"
   VITE_API_BASE_URL="http://localhost:3000/api"
   ```

2. **Backend**:
   Copy `.env.example` in `backend/` to `.env`:
   ```bash
   cd ../backend
   cp .env.example .env
   ```
   Configure your PostgreSQL connection:
   ```env
   PORT=3000
   DATABASE_URL="postgresql://postgres:password@localhost:5432/reservesync"
   ```

---

### Step 3: Run the Application

* **Start Backend**:
  ```bash
  cd backend
  npm install
  npm run dev
  ```
  *(Backend runs on `http://localhost:3000`)*

* **Start Frontend**:
  ```bash
  cd frontend
  npm install
  npm run dev
  ```
  *(Frontend runs on `http://localhost:3001`)*

Open your browser to `http://localhost:3001` to view ReserveSync!

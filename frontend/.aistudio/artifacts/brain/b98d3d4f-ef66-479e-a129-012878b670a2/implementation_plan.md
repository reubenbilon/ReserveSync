# ReserveSync — Large-Scale Specialty Receptionist Desks & Direct Call Routing

Upgrade ReserveSync from a single-desk clinic scheduler into a scalable, multi-department healthcare operations platform where every clinical specialty operates its own dedicated reception desk, direct phone line, shift status, and overflow routing—paired with a patient-facing Department Phone Directory Modal and matching PostgreSQL + Express backend contracts.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Please review the confirmed architectural choices below before implementation begins. All three preferences from our alignment step are locked into this plan, alongside a few critical backend integrity fixes identified during the audit of your uploaded server codebase.

- **Confirmed — Patient Call Experience**: Patients initiate explicit phone calls through a **Department Phone Directory Modal with desk hours**, accessible globally and contextually pre-filtered to the specialty or doctor the patient is currently viewing or booking.
- **Confirmed — Large-Scale Receptionist Architecture**: Implement **full department desks with shift status and routing**, separating clinical `Departments` (each with a direct hotline, extension, wing/floor desk location, operating hours, and backup routing rule) from individual `Receptionists` assigned to those desks with live shift status (`Available`, `On Another Call`, `Off Shift`).
- **Confirmed — Codebase Scope**: Update the live React frontend (App 1 & App 2) with full async API integration **and** deliver production-ready PostgreSQL migration SQL + updated Express controllers/routes for your backend repository.
- **Recommended Safeguard — Preview & Local Backend Parity**: Your uploaded frontend connects directly to `localhost:3000/api`. In the hosted preview sandbox, port `3000` serves the React app with no local Postgres server attached. The frontend API client will read a configurable environment base URL (defaulting to your local Express API when configured) and automatically fall back to rich in-memory department/doctor seed data whenever the backend is unreachable, so both live preview and local full-stack development work seamlessly.
- **Recommended Cleanup — Backend Bug Fixes Included**: While auditing your uploaded Express controllers, several silent runtime bugs were identified (5-digit OTP possibility, `result === 0` instead of `result.rows.length === 0`, camelCase `expiresAt` vs. snake_case `expires_at`, and `role AS speciality` returning `'Doctor'` instead of the clinical specialty). These fixes will be included in the updated backend deliverables.

---

## 1. Overview & Core Concept

- **What It Does**: Establishes a first-class multi-department reception layer across both isolated environments:
  - **Public Patient App (App 1)**: Gives patients immediate, zero-friction access to call the exact reception desk for any specialty (Orthopedics, Dental, General Medicine, Cardiology, and scalable to dozens of departments) via a structured Phone Directory Modal showing desk hours, live desk status, assigned coordinator, direct phone number + extension, one-tap `tel:` dialing, and click-to-copy numbers.
  - **Internal Clinic Admin Portal (App 2)**: Empowers operations admins to manage specialty desks at scale—assigning multiple receptionists per specialty, toggling live call-desk availability (`Available`, `Busy`, `Off Shift`), configuring primary vs. backup/overflow routing, editing direct hotlines and desk hours, and onboarding new receptionists directly into a target department.
- **Target Audience / Persona**:
  - *Patients & Caregivers* who need to speak directly with a knowledgeable specialty coordinator (e.g., for pre-op instructions, insurance questions, urgent same-day rescheduling, or mobility accommodations) instead of navigating a generic switchboard.
  - *Clinic Operations Directors & Front-Desk Leads* managing high-volume, multi-wing facilities where every clinical specialty requires dedicated front-desk staffing and shift handoffs.
- **Key Value**: Eliminates misrouted calls and switchboard bottlenecks at enterprise clinic scale while keeping patient discovery, booking, and post-booking support tightly bound to the correct clinical department.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Contextual Specialty Call (Patient Discovery & Booking — App 1)**:
   - On every Specialist Card, Weekly Schedule header, and inside the Booking Modal (`"Need help booking? Call Orthopedics Desk"`), the patient sees a crisp direct-call trigger displaying the specialty desk name and extension.
   - Clicking the trigger opens the **Department Phone Directory Modal** pre-focused on that specialty (with tabs/search to switch to any other department desk).
   - Inside the modal, the patient sees:
     - Department name, clinic wing/floor desk location, and operating hours (e.g., `Mon–Fri · 08:30 AM – 05:30 PM PT`).
     - Live desk status paired with explicit text + icon signaling (`Available Now`, `High Call Volume — Backup Active`, or `After Hours — Main Triage Routing`).
     - Assigned On-Duty Receptionist(s) for that specialty (Primary Desk Coordinator + Backup Coordinator when busy).
     - Prominent **`Call Desk Now`** (`tel:` link with formatted direct number & extension) and **`Copy Number`** button with instant confirmation state.
2. **Global Reception Directory & Patient Portal Support (App 1)**:
   - The top bar remains strictly within the 3-zone contract (`ReserveSync Care` — concise nav links including `Reception Desks` — `Book Appointment` CTA).
   - In the **Patient Portal**, every confirmed appointment card includes a secondary **`Call [Specialty] Desk`** button alongside `Cancel Appointment`, pre-selecting the exact department desk for that doctor's visit.
   - Inside the **Smart Clinical Triage Chatbot**, once symptoms are matched to a specialty, an inline secondary action lets the patient call that specialty's reception desk directly if they prefer speaking to a coordinator.
3. **Enterprise Department Desk & Receptionist Routing Management (App 2)**:
   - Adds a dedicated **Reception Desks** section in the Admin sidebar (alongside Dashboard, Calendar, Doctors, Settings).
   - Displays a high-density multi-department control grid where Admins can:
     - Filter departments by specialty or search by receptionist name/extension.
     - Toggle any receptionist's real-time status (`Available`, `On Call`, `Off Shift`) and watch automatic routing promote the Backup Coordinator (or fall back to the Central Triage Desk when all department staff are off shift).
     - Edit a department's direct hotline, extension, desk location, and operating hours inline.
     - Invite new Receptionists in **Staff Management** with a mandatory **Assigned Specialty / Department** selector and optional direct extension so large teams stay cleanly partitioned.

### Visual Identity & Theme

- **Aesthetic Direction**: Preserves strict environmental separation between the two apps:
  - *App 1 (Patient App)*: Calming, high-trust outpatient healthcare aesthetic (generous whitespace, crisp hairline dividers, zero-pill unboxed metadata separated by `·`).
  - *App 2 (Clinic Admin Portal)*: Dense, high-contrast enterprise utility design inspired by Stripe/Linear (flat single-elevation surfaces, compact table rows, rapid status controls).
- **Color Palette & Mood**:
  - *App 1*: Crisp off-white canvas (`slate-50`), pure white elevated surfaces (`white` with `slate-200` hairline borders), restrained deep clinical teal accent (`teal-700` / `teal-900`) strictly on primary booking and call CTAs, semantic green (`emerald-700`) for open slots and available desks, amber (`amber-700`) for busy/overflow, and slate/red for after-hours or cancel actions.
  - *App 2*: Deep dark slate sidebar (`slate-950`), crisp light workspace (`slate-100` / `white`), indigo primary action accents (`indigo-600`), amber override triggers (`amber-500`), and crimson destructive actions (`red-600`).
  - *Accessibility*: Never rely on color alone for desk availability—every status pairs a semantic tint with explicit text (`Available`, `On Call`, `After Hours`) and an unmistakable functional icon. No decorative pulsing dots or thick left accent borders.
- **Typography & Hierarchy**:
  - Display & Section Headings: `Plus Jakarta Sans` (weights 600–700, tight tracking, `text-wrap: balance`).
  - Body & Dense Utility Copy: `Public Sans` (weights 400–600, 13px–15px).
  - Phone Numbers, Extensions, Desk Hours, Reference Codes & Timestamps: `JetBrains Mono` with `font-variant-numeric: tabular-nums` so numbers align cleanly across directory cards and tables.
- **Interactive Feedback & Motion**:
  - Sub-200ms hover and focus transitions (`cubic-bezier(0.16, 1, 0.3, 1)`), instant copy-to-clipboard confirmation (`"Copied"` state for 2 seconds), inline loading skeletons when fetching from the live Express API, and non-blocking banner/fallback states if the local backend is offline.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Separate `DepartmentDesk` Entity from `Receptionist` Staff Records**
  - *Chosen Approach*: Model each clinical specialty as a `DepartmentDesk` (holding canonical hotline, extension, wing/floor location, operating hours, and overflow policy) linked 1-to-many with `Receptionist` staff records (`departmentId`, `isPrimary`, `deskStatus`, `directExtension`).
  - *Why*: At large hospital/multi-clinic scale, a specialty like Orthopedics or Cardiology may have 3–5 receptionists working staggered shifts. Decoupling the department desk from individual employees ensures patients always reach an active desk coordinator—and if the primary receptionist switches to `On Call` or `Off Shift`, the UI automatically routes the call card to the on-duty backup receptionist or Central Triage overflow.
  - *Alternatives Considered*: Putting a single `receptionistPhone` string directly on each Doctor record. Rejected because it creates duplicate contact maintenance across dozens of doctors in the same specialty and breaks during shift handoffs.

- **Decision 2: Explicit `tel:` Dialing + Copy Number inside a Searchable Directory Modal**
  - *Chosen Approach*: Render an explicit `tel:+1415890XXXX` anchor button (preserving native mobile/softphone dialer behavior without using `window.open`) alongside a one-click `Copy Number` action and clear extension display inside a dedicated modal.
  - *Why*: Meets the explicit call requirement cleanly across desktop (softphones/VoIP + copy-to-mobile) and mobile devices (instant tap-to-dial), while keeping specialist cards uncluttered and displaying critical desk hours before a patient dials.
  - *Alternatives Considered*: Embedding raw phone numbers in every card footer without a modal. Rejected because it hides desk operating hours, receptionist shift status, and overflow routing context.

- **Decision 3: Dual-Mode Frontend API Layer (Live Express API + Graceful Local Fallback)**
  - *Chosen Approach*: Integrate the user's async service pattern (`fetchDoctors`, `fetchAppointments`, `fetchDepartmentDesks`, `bookAppointment`, `cancelAppointment`, `updateDeskStatus`, `inviteStaff`) with a clean fallback to deterministic in-memory state if the configured backend API is unreachable.
  - *Why*: Keeps the AI Studio preview 100% interactive with zero broken loading screens, while allowing the exact same frontend codebase to talk directly to the user's PostgreSQL + Express backend locally when running.
  - *Alternatives Considered*: Hard-failing on `fetch` error (leaving an infinite loading spinner in preview). Rejected because it blocks testing and visual verification when the external Postgres server isn't running.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                        ReserveSync Dual-App Frontend                         │
│                 (React + TypeScript + Tailwind CSS + Lucide)                 │
├──────────────────────────────────────┬───────────────────────────────────────┤
│   APP 1: Public Patient App          │   APP 2: Internal Clinic Admin Portal │
│   ─────────────────────────          │   ──────────────────────────────────  │
│   ┌───────────────────────────────┐  │   ┌────────────────────────────────┐  │
│   │ Discovery Hero & Specialty Bar│  │   │ Discrete Staff Login Gate      │  │
│   └──────────────┬────────────────┘  │   └───────────────┬────────────────┘  │
│   ┌──────────────▼────────────────┐  │   ┌───────────────▼────────────────┐  │
│   │ Specialist Cards & Weekly Grid│  │   │ Master Real-Time Daily Timeline│  │
│   │ (Contextual "Call Desk" CTA)  │  │   │ + Appointment Side-Drawer      │  │
│   └──────┬───────────────┬────────┘  │   │ + Emergency Blockout/Unblock   │  │
│          │               │           │   └───────────────┬────────────────┘  │
│   ┌──────▼──────┐ ┌──────▼────────┐  │   ┌───────────────▼────────────────┐  │
│   │ Booking &   │ │ Department    │  │   │ Reception Desks & Routing View │  │
│   │ 6-Digit OTP │ │ Phone Modal   │  │   │ (Specialty Hotlines, Shift     │  │
│   │ Modal       │ │ (Desk Hours,  │  │   │  Status, Primary/Overflow Map) │  │
│   └─────────────┘ │  On-Duty Lead,│  │   └───────────────┬────────────────┘  │
│   ┌─────────────┐ │  tel: + Copy) │  │   ┌───────────────▼────────────────┐  │
│   │ Patient     │ └───────────────┘  │   │ Doctor Hours & Staff Onboarding│  │
│   │ Portal      │ ┌───────────────┐  │   │ (Invite Staff by Department)   │  │
│   │ (Call/Cancel│ │ AI Triage Bot │  │   └────────────────────────────────┘  │
│   └─────────────┘ └───────────────┘  │                                       │
└──────────────────┬───────────────────┴───────────────────┬───────────────────┘
                   │                                       │
                   ▼                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│            Scheduling & Desk Routing Engine + Async API Client               │
│   • Pure slot, shift, blockout & receptionist call-routing resolution        │
│   • Configurable REST client (/api/staff, /api/appointments,                 │
│     /api/departments, /api/otp) with graceful offline seed fallback          │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ HTTP / JSON (Local / Production)
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                User's Node.js / Express + PostgreSQL Backend                 │
│   • PostgreSQL Tables: departments, staff_users (with department_id,         │
│     specialty, direct_phone, extension, desk_status, is_primary_desk),       │
│     appointments, blockout_overrides, otp_codes                              │
│   • REST Endpoints: /api/departments, /api/staff, /api/appointments,         │
│     /api/otp (with Zod validation + bug fixes applied)                       │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **`DepartmentDesk`**:
  - `id`, `specialty` (e.g., `Orthopedics`, `Dental`, `General`, extensible to `Cardiology`, `Pediatrics`, etc.), `departmentName`, `wingLocation`, `mainPhone`, `extension`, `deskHoursLabel` (e.g., `Mon–Fri · 08:30 AM – 05:30 PM PT`), `openHour`, `closeHour`, `fallbackPhone`, `averageWaitLabel`, and `acceptingCalls` boolean.
- **`StaffMember` (Unified Doctors & Specialty Receptionists)**:
  - Extends existing staff records with `departmentId`, `specialty`, `directPhone`, `extension`, `deskStatus` (`Available` | `On Call` | `Off Shift`), and `isPrimaryDesk` boolean for receptionists.
- **Deterministic Routing Resolver**:
  - Pure helper function `resolveDepartmentCallRouting(department, staffMembers)` computes the live routing target for any specialty desk:
    1. If a Primary Receptionist in that department is `Available` $\rightarrow$ route directly to them (`Available Now`).
    2. Else if any Secondary/Backup Receptionist in that department is `Available` $\rightarrow$ promote backup coordinator (`Backup Coordinator Active`).
    3. Else if department receptionists are `On Call` $\rightarrow$ display department queue hotline with overflow notice (`High Call Volume — Backup Line`).
    4. Else (all off shift / outside hours) $\rightarrow$ route to 24/7 Central Triage Desk fallback (`After Hours — Central Triage`).

### Interactive Component & State Mapping

- **Department Phone Directory Modal (App 1)**:
  - Controlled by `callModalSpecialty` state (`null` when closed, `'All'` or a specific specialty when opened).
  - Supports live search across specialty names, wing locations, receptionist names, and extensions; department filter tabs; active routing banner computed by `resolveDepartmentCallRouting`; `tel:` call button; and `navigator.clipboard.writeText` copy button with visual `"Copied"` feedback.
  - Triggered from: Top Bar (`Reception Desks`), every Specialist Card (`Call [Specialty] Desk`), Weekly Schedule header, Booking Modal help footer, Patient Portal appointment cards, and Triage Chatbot recommendation card.
- **Admin Reception Desks & Routing Console (App 2)**:
  - Live department desk cards & staffing table synced with App 1 state.
  - Interactive status toggles (`Available` / `On Call` / `Off Shift`) per receptionist immediately recalculate live call routing in both Admin and Patient views.
  - Inline Desk Settings drawer/editor to update a specialty's direct phone number, extension, wing location, and operating hours with validation.
  - Staff Management invite form updated to capture `Assigned Specialty / Department` and `Direct Extension` when inviting a Receptionist or Doctor, immediately adding them to the department's routing roster.

### Backend SQL & Express Deliverables (For Your Local Backend Repo)

Upon approval, alongside updating the React application and running unit + browser verification, I will also provide clean, ready-to-apply backend code covering:
1. **PostgreSQL Schema Migration SQL**: `departments`, `staff_users` (normalized with `department_id`, `specialty`, `direct_phone`, `extension`, `desk_status`, `is_primary_desk`), `appointments`, `blockout_overrides`, and `otp_codes` with indexes and seed data for Orthopedics, Dental, General, and Cardiology desks.
2. **New Express Department & Receptionist Routes/Controllers**:
   - `GET /api/departments` (returns all departments with nested active receptionists and computed routing metadata)
   - `PATCH /api/departments/:id` (updates desk hotline, extension, hours, or wing location with Zod validation)
   - `PATCH /api/staff/:id/status` (toggles receptionist live desk status: `Available` | `On Call` | `Off Shift`)
   - `POST /api/staff/invite` (creates a pending Doctor or Receptionist assigned to a specific `department_id`)
3. **Bug Fixes in Existing Controllers**:
   - `otpController.js`: Guarantee 6-digit OTP (`100000 + Math.random() * 900000`), fix `result.rows.length === 0`, and fix `otpRecord.expires_at`.
   - `appointmentController.js`: Join `departments` / `staff_users.specialty` instead of `role AS speciality`, fix `specialty` field mapping, and fix `deleteAppointment` row-count check (`result.rows.length === 0`).
   - `staffController.js`: Return true doctor clinical fields (`specialty`, `department_id`, `room`, `credentials`, `weekly_schedule`) plus receptionist directory support.

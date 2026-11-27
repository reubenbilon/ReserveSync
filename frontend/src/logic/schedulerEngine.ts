export type Specialty = 'Orthopedics' | 'Dental' | 'General' | 'Cardiology';
export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
export type DeskStatus = 'Available' | 'On Call' | 'Off Shift';

export const SPECIALTIES: Specialty[] = ['Orthopedics', 'Dental', 'General', 'Cardiology'];

export interface ShiftHours {
  startHour: number; // e.g., 9 for 09:00
  endHour: number;   // e.g., 17 for 17:00
  active: boolean;
}

export interface DepartmentDesk {
  id: string;
  specialty: Specialty;
  departmentName: string;
  wingLocation: string;
  mainPhone: string;
  dialablePhone: string;
  extension: string;
  deskHoursLabel: string;
  openHour: number;
  closeHour: number;
  fallbackPhone: string;
  averageWaitLabel: string;
  acceptingCalls: boolean;
}

export interface Doctor {
  id: string;
  departmentId: string;
  name: string;
  credentials: string;
  specialty: Specialty;
  subspecialty: string;
  room: string;
  experienceYears: number;
  languages: string[];
  avatarUrl: string;
  bio: string;
  weeklySchedule: Record<DayOfWeek, ShiftHours>;
}

export interface Appointment {
  id: string;
  referenceCode: string;
  doctorId: string;
  doctorName: string;
  specialty: Specialty;
  room: string;
  patientName: string;
  patientPhone: string;
  symptoms: string;
  day: DayOfWeek;
  dateLabel: string;
  timeSlot: string; // e.g., "10:00"
  status: 'Confirmed' | 'Cancelled';
  internalNotes: string;
  createdAt: string;
  isCurrentUser?: boolean;
}

export interface BlockoutOverride {
  id: string;
  doctorId: string;
  day: DayOfWeek;
  startSlot: string; // e.g., "13:00"
  endSlot: string;   // e.g., "15:00"
  reason: string;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: 'Doctor' | 'Receptionist' | 'Clinic Admin';
  status: 'Active' | 'Pending Invite';
  invitedAt: string;
  departmentId?: string;
  specialty?: Specialty;
  directPhone?: string;
  extension?: string;
  deskStatus?: DeskStatus;
  isPrimaryDesk?: boolean;
}

export interface DepartmentCallRouting {
  state: 'primary_available' | 'backup_available' | 'busy_overflow' | 'after_hours';
  statusLabel: string;
  shortStatus: string;
  detailMessage: string;
  activeCoordinator: StaffMember | null;
  backupCoordinators: StaffMember[];
  dialPhone: string;
  dialHref: string;
  extension: string;
  availableCount: number;
  onCallCount: number;
  totalReceptionists: number;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface TriageMessage {
  id: string;
  sender: 'patient' | 'bot';
  text: string;
  timestamp: string;
  recommendedSpecialty?: Specialty;
  recommendedDoctorId?: string;
  recommendedDoctorName?: string;
  symptomSummary?: string;
  urgency?: 'routine' | 'soon' | 'urgent';
  nextOpenSlot?: {
    day: DayOfWeek;
    dateLabel: string;
    timeSlot: string;
    displayTime: string;
  };
  actionLabel?: string;
  sources?: GroundingSource[];
  isStreaming?: boolean;
  isError?: boolean;
}

export const CENTRAL_TRIAGE_PHONE = '+1 (415) 890-0100';

export const DAYS_OF_WEEK: { key: DayOfWeek; label: string; shortDate: string; fullDate: string }[] = [
  { key: 'Mon', label: 'Monday', shortDate: 'Nov 09', fullDate: 'Mon, Nov 9, 2026' },
  { key: 'Tue', label: 'Tuesday', shortDate: 'Nov 10', fullDate: 'Tue, Nov 10, 2026' },
  { key: 'Wed', label: 'Wednesday', shortDate: 'Nov 11', fullDate: 'Wed, Nov 11, 2026' },
  { key: 'Thu', label: 'Thursday', shortDate: 'Nov 12', fullDate: 'Thu, Nov 12, 2026' },
  { key: 'Fri', label: 'Friday', shortDate: 'Nov 13', fullDate: 'Fri, Nov 13, 2026' },
];

export const ALL_CLINIC_HOURS: string[] = [
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
];

export const INITIAL_DEPARTMENTS: DepartmentDesk[] = [
  {
    id: 'dept-ortho',
    specialty: 'Orthopedics',
    departmentName: 'Orthopedics & Sports Medicine Desk',
    wingLocation: 'West Wing · Floor 2 Reception',
    mainPhone: '+1 (415) 890-2100',
    dialablePhone: '+14158902100',
    extension: '2100',
    deskHoursLabel: 'Mon–Fri · 08:30 AM – 05:30 PM PT',
    openHour: 8,
    closeHour: 17,
    fallbackPhone: CENTRAL_TRIAGE_PHONE,
    averageWaitLabel: '< 1 min wait',
    acceptingCalls: true,
  },
  {
    id: 'dept-dental',
    specialty: 'Dental',
    departmentName: 'Dental & Endodontic Reception Desk',
    wingLocation: 'North Atrium · Floor 1 Reception',
    mainPhone: '+1 (415) 890-2200',
    dialablePhone: '+14158902200',
    extension: '2200',
    deskHoursLabel: 'Mon–Fri · 08:00 AM – 05:00 PM PT',
    openHour: 8,
    closeHour: 17,
    fallbackPhone: CENTRAL_TRIAGE_PHONE,
    averageWaitLabel: '~ 1 min wait',
    acceptingCalls: true,
  },
  {
    id: 'dept-general',
    specialty: 'General',
    departmentName: 'Primary Care & Diagnostics Desk',
    wingLocation: 'Main Pavilion · Lobby Concierge',
    mainPhone: '+1 (415) 890-2300',
    dialablePhone: '+14158902300',
    extension: '2300',
    deskHoursLabel: 'Mon–Fri · 08:00 AM – 06:00 PM PT',
    openHour: 8,
    closeHour: 18,
    fallbackPhone: CENTRAL_TRIAGE_PHONE,
    averageWaitLabel: '< 1 min wait',
    acceptingCalls: true,
  },
  {
    id: 'dept-cardio',
    specialty: 'Cardiology',
    departmentName: 'Cardiology & Vascular Care Desk',
    wingLocation: 'East Tower · Floor 3 Reception',
    mainPhone: '+1 (415) 890-2400',
    dialablePhone: '+14158902400',
    extension: '2400',
    deskHoursLabel: 'Mon–Fri · 08:30 AM – 05:00 PM PT',
    openHour: 8,
    closeHour: 17,
    fallbackPhone: CENTRAL_TRIAGE_PHONE,
    averageWaitLabel: '~ 2 min queue',
    acceptingCalls: true,
  },
];

export const INITIAL_DOCTORS: Doctor[] = [
  {
    id: 'doc-ortho-1',
    departmentId: 'dept-ortho',
    name: 'Dr. Kenji Tanaka',
    credentials: 'MD, FAAOS',
    specialty: 'Orthopedics',
    subspecialty: 'Foot, Ankle & Lower Extremity Biomechanics',
    room: 'Suite 204 · West Wing',
    experienceYears: 14,
    languages: ['English', 'Japanese'],
    avatarUrl: '/src/assets/images/doctor_orthopedic_chen_1793867779585.jpg',
    bio: 'Board-certified orthopedic specialist focusing on plantar fasciitis, Achilles tendonitis, sports trauma, and minimally invasive joint preservation.',
    weeklySchedule: {
      Mon: { startHour: 9, endHour: 17, active: true },
      Tue: { startHour: 9, endHour: 17, active: true },
      Wed: { startHour: 10, endHour: 16, active: true },
      Thu: { startHour: 9, endHour: 17, active: true },
      Fri: { startHour: 9, endHour: 15, active: true },
    },
  },
  {
    id: 'doc-dental-1',
    departmentId: 'dept-dental',
    name: 'Dr. Elena Fischer',
    credentials: 'DDS, MS',
    specialty: 'Dental',
    subspecialty: 'Restorative Dentistry & Endodontics',
    room: 'Suite 108 · North Atrium',
    experienceYears: 11,
    languages: ['English', 'German'],
    avatarUrl: '/src/assets/images/doctor_dental_elena_1793867781839.jpg',
    bio: 'Specialist in microsurgical endodontics, acute dental pain management, ceramic crown restorations, and preventive periodontal care.',
    weeklySchedule: {
      Mon: { startHour: 9, endHour: 17, active: true },
      Tue: { startHour: 9, endHour: 16, active: true },
      Wed: { startHour: 9, endHour: 17, active: true },
      Thu: { startHour: 10, endHour: 17, active: true },
      Fri: { startHour: 9, endHour: 16, active: true },
    },
  },
  {
    id: 'doc-gen-1',
    departmentId: 'dept-general',
    name: 'Dr. Priya Sharma',
    credentials: 'MD, MPH',
    specialty: 'General',
    subspecialty: 'Internal Medicine & Primary Diagnostics',
    room: 'Suite 102 · Main Pavilion',
    experienceYears: 12,
    languages: ['English', 'Hindi'],
    avatarUrl: '/src/assets/images/doctor_general_priya_1793867783716.jpg',
    bio: 'Comprehensive primary care physician specializing in acute symptom triage, cardiovascular risk management, and preventive metabolic health.',
    weeklySchedule: {
      Mon: { startHour: 9, endHour: 17, active: true },
      Tue: { startHour: 9, endHour: 17, active: true },
      Wed: { startHour: 9, endHour: 17, active: true },
      Thu: { startHour: 9, endHour: 17, active: true },
      Fri: { startHour: 9, endHour: 17, active: true },
    },
  },
  {
    id: 'doc-cardio-1',
    departmentId: 'dept-cardio',
    name: 'Dr. David Morales',
    credentials: 'MD, FACC',
    specialty: 'Cardiology',
    subspecialty: 'Non-Invasive Cardiology & Arrhythmia Care',
    room: 'Suite 312 · East Tower',
    experienceYears: 16,
    languages: ['English', 'Spanish'],
    avatarUrl: '',
    bio: 'Senior cardiologist leading outpatient echocardiography, hypertension optimization, chest discomfort triage, and preventive lipid clinics.',
    weeklySchedule: {
      Mon: { startHour: 9, endHour: 16, active: true },
      Tue: { startHour: 9, endHour: 17, active: true },
      Wed: { startHour: 9, endHour: 17, active: true },
      Thu: { startHour: 9, endHour: 16, active: true },
      Fri: { startHour: 10, endHour: 15, active: true },
    },
  },
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1001',
    referenceCode: 'RS-84920',
    doctorId: 'doc-ortho-1',
    doctorName: 'Dr. Kenji Tanaka',
    specialty: 'Orthopedics',
    room: 'Suite 204 · West Wing',
    patientName: 'Maya Lin',
    patientPhone: '+1 (415) 890-4312',
    symptoms: 'Sharp localized pain in right heel when bearing weight in the morning',
    day: 'Mon',
    dateLabel: 'Mon, Nov 9, 2026',
    timeSlot: '09:00',
    status: 'Confirmed',
    internalNotes: 'Prior X-ray ordered from sports clinic; evaluate for plantar fascia micro-tear.',
    createdAt: '2026-11-04T14:20:00Z',
    isCurrentUser: true,
  },
  {
    id: 'apt-1002',
    referenceCode: 'RS-84925',
    doctorId: 'doc-dental-1',
    doctorName: 'Dr. Elena Fischer',
    specialty: 'Dental',
    room: 'Suite 108 · North Atrium',
    patientName: 'Maya Lin',
    patientPhone: '+1 (415) 890-4312',
    symptoms: 'Cold sensitivity on upper left molar and routine six-month prophylaxis',
    day: 'Wed',
    dateLabel: 'Wed, Nov 11, 2026',
    timeSlot: '11:00',
    status: 'Confirmed',
    internalNotes: 'Check bitewing radiographs from May visit.',
    createdAt: '2026-11-04T16:05:00Z',
    isCurrentUser: true,
  },
  {
    id: 'apt-1003',
    referenceCode: 'RS-84931',
    doctorId: 'doc-ortho-1',
    doctorName: 'Dr. Kenji Tanaka',
    specialty: 'Orthopedics',
    room: 'Suite 204 · West Wing',
    patientName: 'David Vance',
    patientPhone: '+1 (415) 392-7741',
    symptoms: 'Post-op ACL reconstruction 6-week range-of-motion check',
    day: 'Mon',
    dateLabel: 'Mon, Nov 9, 2026',
    timeSlot: '11:00',
    status: 'Confirmed',
    internalNotes: 'Cleared for stationary cycling if flexion exceeds 115 deg.',
    createdAt: '2026-11-03T11:00:00Z',
    isCurrentUser: false,
  },
  {
    id: 'apt-1004',
    referenceCode: 'RS-84939',
    doctorId: 'doc-dental-1',
    doctorName: 'Dr. Elena Fischer',
    specialty: 'Dental',
    room: 'Suite 108 · North Atrium',
    patientName: 'Arthur Pendelton',
    patientPhone: '+1 (415) 602-1984',
    symptoms: 'Crown cementation on tooth #19',
    day: 'Mon',
    dateLabel: 'Mon, Nov 9, 2026',
    timeSlot: '10:00',
    status: 'Confirmed',
    internalNotes: 'Zirconia crown arrived from lab; verified shade A2.',
    createdAt: '2026-11-03T15:10:00Z',
    isCurrentUser: false,
  },
  {
    id: 'apt-1005',
    referenceCode: 'RS-84944',
    doctorId: 'doc-gen-1',
    doctorName: 'Dr. Priya Sharma',
    specialty: 'General',
    room: 'Suite 102 · Main Pavilion',
    patientName: 'Claire Bennett',
    patientPhone: '+1 (415) 773-9102',
    symptoms: 'Persistent low-grade fever and seasonal sinus congestion for 5 days',
    day: 'Mon',
    dateLabel: 'Mon, Nov 9, 2026',
    timeSlot: '09:00',
    status: 'Confirmed',
    internalNotes: 'Rapid strep and respiratory panel pre-ordered.',
    createdAt: '2026-11-04T09:30:00Z',
    isCurrentUser: false,
  },
  {
    id: 'apt-1006',
    referenceCode: 'RS-84952',
    doctorId: 'doc-gen-1',
    doctorName: 'Dr. Priya Sharma',
    specialty: 'General',
    room: 'Suite 102 · Main Pavilion',
    patientName: 'Marcus Sterling',
    patientPhone: '+1 (415) 519-0083',
    symptoms: 'Annual comprehensive metabolic panel review and blood pressure titration',
    day: 'Mon',
    dateLabel: 'Mon, Nov 9, 2026',
    timeSlot: '14:00',
    status: 'Confirmed',
    internalNotes: 'Fasting labs completed 11/02.',
    createdAt: '2026-11-04T10:15:00Z',
    isCurrentUser: false,
  },
  {
    id: 'apt-1007',
    referenceCode: 'RS-84961',
    doctorId: 'doc-cardio-1',
    doctorName: 'Dr. David Morales',
    specialty: 'Cardiology',
    room: 'Suite 312 · East Tower',
    patientName: 'Evelyn Brooks',
    patientPhone: '+1 (415) 442-8810',
    symptoms: 'Follow-up Holter monitor results and mild exertional palpitations',
    day: 'Mon',
    dateLabel: 'Mon, Nov 9, 2026',
    timeSlot: '10:00',
    status: 'Confirmed',
    internalNotes: '14-day Zio patch summary uploaded to cardiology PACS.',
    createdAt: '2026-11-04T12:10:00Z',
    isCurrentUser: false,
  },
];

export const INITIAL_BLOCKOUTS: BlockoutOverride[] = [
  {
    id: 'blk-1',
    doctorId: 'doc-dental-1',
    day: 'Mon',
    startSlot: '14:00',
    endSlot: '15:00',
    reason: 'Emergency Endodontic Consult — Walk-in Trauma',
    createdAt: '2026-11-05T08:00:00Z',
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'stf-1',
    name: 'Dr. Kenji Tanaka',
    email: 'k.tanaka@reservesync.clinic',
    role: 'Doctor',
    status: 'Active',
    invitedAt: '2025-02-14',
    departmentId: 'dept-ortho',
    specialty: 'Orthopedics',
  },
  {
    id: 'stf-2',
    name: 'Dr. Elena Fischer',
    email: 'e.fischer@reservesync.clinic',
    role: 'Doctor',
    status: 'Active',
    invitedAt: '2025-04-01',
    departmentId: 'dept-dental',
    specialty: 'Dental',
  },
  {
    id: 'stf-3',
    name: 'Dr. Priya Sharma',
    email: 'p.sharma@reservesync.clinic',
    role: 'Doctor',
    status: 'Active',
    invitedAt: '2025-06-19',
    departmentId: 'dept-general',
    specialty: 'General',
  },
  {
    id: 'stf-4',
    name: 'Dr. David Morales',
    email: 'd.morales@reservesync.clinic',
    role: 'Doctor',
    status: 'Active',
    invitedAt: '2025-07-08',
    departmentId: 'dept-cardio',
    specialty: 'Cardiology',
  },
  // Orthopedics Specialty Receptionists
  {
    id: 'rec-ortho-1',
    name: 'Hannah Abbott',
    email: 'h.abbott@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2025-09-10',
    departmentId: 'dept-ortho',
    specialty: 'Orthopedics',
    directPhone: '+1 (415) 890-2101',
    extension: '2101',
    deskStatus: 'Available',
    isPrimaryDesk: true,
  },
  {
    id: 'rec-ortho-2',
    name: 'Devon Brooks',
    email: 'd.brooks@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2025-11-02',
    departmentId: 'dept-ortho',
    specialty: 'Orthopedics',
    directPhone: '+1 (415) 890-2102',
    extension: '2102',
    deskStatus: 'Available',
    isPrimaryDesk: false,
  },
  // Dental Specialty Receptionists (Primary On Call -> Backup Active)
  {
    id: 'rec-dental-1',
    name: 'Camila Reyes',
    email: 'c.reyes@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2025-08-22',
    departmentId: 'dept-dental',
    specialty: 'Dental',
    directPhone: '+1 (415) 890-2201',
    extension: '2201',
    deskStatus: 'On Call',
    isPrimaryDesk: true,
  },
  {
    id: 'rec-dental-2',
    name: 'Noah Patel',
    email: 'n.patel@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2026-01-12',
    departmentId: 'dept-dental',
    specialty: 'Dental',
    directPhone: '+1 (415) 890-2202',
    extension: '2202',
    deskStatus: 'Available',
    isPrimaryDesk: false,
  },
  // General Practice Receptionists
  {
    id: 'rec-gen-1',
    name: 'Rachel Kim',
    email: 'r.kim@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2025-05-18',
    departmentId: 'dept-general',
    specialty: 'General',
    directPhone: '+1 (415) 890-2301',
    extension: '2301',
    deskStatus: 'Available',
    isPrimaryDesk: true,
  },
  {
    id: 'rec-gen-2',
    name: 'Liam O’Connor',
    email: 'l.oconnor@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2026-02-04',
    departmentId: 'dept-general',
    specialty: 'General',
    directPhone: '+1 (415) 890-2302',
    extension: '2302',
    deskStatus: 'On Call',
    isPrimaryDesk: false,
  },
  // Cardiology Specialty Receptionists (Both currently on active calls -> Queue Overflow)
  {
    id: 'rec-cardio-1',
    name: 'Sophia Alverez',
    email: 's.alverez@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2025-10-01',
    departmentId: 'dept-cardio',
    specialty: 'Cardiology',
    directPhone: '+1 (415) 890-2401',
    extension: '2401',
    deskStatus: 'On Call',
    isPrimaryDesk: true,
  },
  {
    id: 'rec-cardio-2',
    name: 'Trevor Grant',
    email: 't.grant@reservesync.clinic',
    role: 'Receptionist',
    status: 'Active',
    invitedAt: '2026-03-15',
    departmentId: 'dept-cardio',
    specialty: 'Cardiology',
    directPhone: '+1 (415) 890-2402',
    extension: '2402',
    deskStatus: 'On Call',
    isPrimaryDesk: false,
  },
];

export const INITIAL_TRIAGE_MESSAGES: TriageMessage[] = [
  {
    id: 'msg-1',
    sender: 'bot',
    text: 'Hello! I am the live ReserveSync Clinical Triage Agent. Describe your symptoms, ask how to prepare for a visit, or ask me to find the earliest specialist slot or reception desk hotline.',
    timestamp: 'Live Now',
  },
];

export function normalizeDialHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned || '+14158900100'}`;
}

export function resolveDepartmentCallRouting(
  department: DepartmentDesk,
  staffMembers: StaffMember[]
): DepartmentCallRouting {
  const deptReceptionists = staffMembers.filter(
    (s) =>
      s.role === 'Receptionist' &&
      (s.departmentId === department.id || s.specialty === department.specialty)
  );

  const available = deptReceptionists.filter((r) => r.deskStatus === 'Available');
  const onCall = deptReceptionists.filter((r) => r.deskStatus === 'On Call');
  const primaryAvailable = available.find((r) => r.isPrimaryDesk) ?? null;
  const backupAvailable = available.filter((r) => !r.isPrimaryDesk);

  if (!department.acceptingCalls) {
    return {
      state: 'after_hours',
      statusLabel: 'After Hours — Central Triage',
      shortStatus: 'After Hours',
      detailMessage:
        'This specialty desk is currently closed. Calls route automatically to the 24/7 Central Nurse Triage Desk.',
      activeCoordinator: null,
      backupCoordinators: [],
      dialPhone: department.fallbackPhone || CENTRAL_TRIAGE_PHONE,
      dialHref: normalizeDialHref(department.fallbackPhone || CENTRAL_TRIAGE_PHONE),
      extension: '0100',
      availableCount: 0,
      onCallCount: onCall.length,
      totalReceptionists: deptReceptionists.length,
    };
  }

  if (primaryAvailable) {
    return {
      state: 'primary_available',
      statusLabel: 'Available Now',
      shortStatus: 'Primary Active',
      detailMessage: `Direct answer by ${primaryAvailable.name} (${department.specialty} Primary Desk).`,
      activeCoordinator: primaryAvailable,
      backupCoordinators: backupAvailable,
      dialPhone: department.mainPhone,
      dialHref: normalizeDialHref(department.dialablePhone || department.mainPhone),
      extension: primaryAvailable.extension || department.extension,
      availableCount: available.length,
      onCallCount: onCall.length,
      totalReceptionists: deptReceptionists.length,
    };
  }

  if (backupAvailable.length > 0) {
    const promoted = backupAvailable[0];
    return {
      state: 'backup_available',
      statusLabel: 'Backup Coordinator Active',
      shortStatus: 'Backup Active',
      detailMessage: `Primary line busy or off shift — calls auto-route to backup coordinator ${promoted.name}.`,
      activeCoordinator: promoted,
      backupCoordinators: backupAvailable.slice(1),
      dialPhone: department.mainPhone,
      dialHref: normalizeDialHref(department.dialablePhone || department.mainPhone),
      extension: promoted.extension || department.extension,
      availableCount: available.length,
      onCallCount: onCall.length,
      totalReceptionists: deptReceptionists.length,
    };
  }

  if (onCall.length > 0) {
    const leadBusy = onCall.find((r) => r.isPrimaryDesk) ?? onCall[0];
    return {
      state: 'busy_overflow',
      statusLabel: 'High Call Volume — Queue Active',
      shortStatus: 'Busy Queue',
      detailMessage: `All ${onCall.length} on-shift coordinator(s) are assisting callers. Your call enters the priority ${department.specialty} queue.`,
      activeCoordinator: leadBusy,
      backupCoordinators: onCall.filter((r) => r.id !== leadBusy.id),
      dialPhone: department.mainPhone,
      dialHref: normalizeDialHref(department.dialablePhone || department.mainPhone),
      extension: department.extension,
      availableCount: 0,
      onCallCount: onCall.length,
      totalReceptionists: deptReceptionists.length,
    };
  }

  return {
    state: 'after_hours',
    statusLabel: 'Off Shift — Central Triage Overflow',
    shortStatus: 'Central Overflow',
    detailMessage:
      'No specialty receptionists are currently on shift. Calls forward automatically to the 24/7 Central Triage Desk.',
    activeCoordinator: null,
    backupCoordinators: [],
    dialPhone: department.fallbackPhone || CENTRAL_TRIAGE_PHONE,
    dialHref: normalizeDialHref(department.fallbackPhone || CENTRAL_TRIAGE_PHONE),
    extension: '0100',
    availableCount: 0,
    onCallCount: 0,
    totalReceptionists: deptReceptionists.length,
  };
}

export function updateDepartmentDesk(
  departments: DepartmentDesk[],
  departmentId: string,
  updates: Partial<
    Pick<
      DepartmentDesk,
      'mainPhone' | 'extension' | 'wingLocation' | 'deskHoursLabel' | 'acceptingCalls' | 'averageWaitLabel'
    >
  >
): { departments: DepartmentDesk[]; error?: string } {
  if (updates.mainPhone !== undefined) {
    const digits = updates.mainPhone.replace(/\D/g, '');
    if (digits.length < 7) {
      return {
        departments,
        error: 'Please enter a valid department phone number (at least 7 digits).',
      };
    }
  }
  if (updates.extension !== undefined && updates.extension.trim().length < 2) {
    return {
      departments,
      error: 'Please enter a valid internal extension (at least 2 digits).',
    };
  }

  const next = departments.map((dept) => {
    if (dept.id !== departmentId) return dept;
    const nextMainPhone = updates.mainPhone?.trim() ?? dept.mainPhone;
    const nextDialable = nextMainPhone.replace(/[^\d+]/g, '');
    return {
      ...dept,
      mainPhone: nextMainPhone,
      dialablePhone: nextDialable || dept.dialablePhone,
      extension: updates.extension?.trim() ?? dept.extension,
      wingLocation: updates.wingLocation?.trim() ?? dept.wingLocation,
      deskHoursLabel: updates.deskHoursLabel?.trim() ?? dept.deskHoursLabel,
      averageWaitLabel: updates.averageWaitLabel?.trim() ?? dept.averageWaitLabel,
      acceptingCalls:
        updates.acceptingCalls !== undefined ? updates.acceptingCalls : dept.acceptingCalls,
    };
  });

  return { departments: next };
}

export function updateStaffDeskStatus(
  staff: StaffMember[],
  staffId: string,
  deskStatus: DeskStatus
): StaffMember[] {
  return staff.map((member) =>
    member.id === staffId ? { ...member, deskStatus } : member
  );
}

export function formatHourSlot(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function parseSlotHour(slot: string): number {
  const [hourPart] = slot.split(':');
  return Number.parseInt(hourPart, 10);
}

export function formatDisplayTime(slot: string): string {
  const hour = parseSlotHour(slot);
  if (hour === 12) return '12:00 PM';
  if (hour > 12) return `${hour - 12}:00 PM`;
  return `${hour}:00 AM`;
}

export function generateTimeSlotsForShift(shift: ShiftHours): string[] {
  if (!shift.active || shift.startHour >= shift.endHour) {
    return [];
  }
  const slots: string[] = [];
  for (let h = shift.startHour; h < shift.endHour; h += 1) {
    slots.push(formatHourSlot(h));
  }
  return slots;
}

export function isSlotWithinBlockout(slot: string, blockout: BlockoutOverride): boolean {
  const slotHour = parseSlotHour(slot);
  const startHour = parseSlotHour(blockout.startSlot);
  const endHour = parseSlotHour(blockout.endSlot);
  return slotHour >= startHour && slotHour < endHour;
}

export function getSlotStatus(
  doctor: Doctor,
  day: DayOfWeek,
  slot: string,
  appointments: Appointment[],
  blockouts: BlockoutOverride[]
): 'available' | 'booked' | 'blocked' | 'off-shift' {
  const shift = doctor.weeklySchedule[day];
  const slotHour = parseSlotHour(slot);
  if (!shift || !shift.active || slotHour < shift.startHour || slotHour >= shift.endHour) {
    return 'off-shift';
  }

  const hasBlockout = blockouts.some(
    (b) => b.doctorId === doctor.id && b.day === day && isSlotWithinBlockout(slot, b)
  );
  if (hasBlockout) {
    return 'blocked';
  }

  const hasConfirmedAppointment = appointments.some(
    (a) =>
      a.doctorId === doctor.id &&
      a.day === day &&
      a.timeSlot === slot &&
      a.status === 'Confirmed'
  );
  if (hasConfirmedAppointment) {
    return 'booked';
  }

  return 'available';
}

export function validateBookingInput(input: {
  patientName: string;
  symptoms: string;
  patientPhone: string;
}): { valid: boolean; error?: string } {
  const name = input.patientName.trim();
  const symptoms = input.symptoms.trim();
  const phone = input.patientPhone.trim();

  if (name.length < 2) {
    return { valid: false, error: 'Please enter the patient full name (at least 2 characters).' };
  }
  if (symptoms.length < 4) {
    return { valid: false, error: 'Please briefly describe your primary symptoms.' };
  }
  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length < 7) {
    return { valid: false, error: 'Please enter a valid phone number for SMS OTP verification.' };
  }
  return { valid: true };
}

export function validateOtpCode(otp: string): { valid: boolean; error?: string } {
  const cleaned = otp.trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return { valid: false, error: 'Please enter a complete 6-digit numeric verification code.' };
  }
  return { valid: true };
}

export function createAppointment(
  appointments: Appointment[],
  payload: {
    doctor: Doctor;
    day: DayOfWeek;
    timeSlot: string;
    patientName: string;
    patientPhone: string;
    symptoms: string;
  }
): { appointments: Appointment[]; created: Appointment } {
  const dayMeta = DAYS_OF_WEEK.find((d) => d.key === payload.day) ?? DAYS_OF_WEEK[0];
  const nextNum = 85000 + appointments.length * 7;
  const created: Appointment = {
    id: `apt-${Date.now()}-${appointments.length + 1}`,
    referenceCode: `RS-${nextNum}`,
    doctorId: payload.doctor.id,
    doctorName: payload.doctor.name,
    specialty: payload.doctor.specialty,
    room: payload.doctor.room,
    patientName: payload.patientName.trim(),
    patientPhone: payload.patientPhone.trim(),
    symptoms: payload.symptoms.trim(),
    day: payload.day,
    dateLabel: dayMeta.fullDate,
    timeSlot: payload.timeSlot,
    status: 'Confirmed',
    internalNotes: 'Booked via Patient Smart Triage & OTP Flow.',
    createdAt: new Date().toISOString(),
    isCurrentUser: true,
  };

  return {
    appointments: [created, ...appointments],
    created,
  };
}

export function cancelAppointmentById(
  appointments: Appointment[],
  appointmentId: string
): Appointment[] {
  return appointments.map((apt) =>
    apt.id === appointmentId ? { ...apt, status: 'Cancelled' } : apt
  );
}

export function updateAppointmentNotes(
  appointments: Appointment[],
  appointmentId: string,
  internalNotes: string
): Appointment[] {
  return appointments.map((apt) =>
    apt.id === appointmentId ? { ...apt, internalNotes } : apt
  );
}

export function updateDoctorShift(
  doctors: Doctor[],
  doctorId: string,
  day: DayOfWeek,
  startHour: number,
  endHour: number,
  active = true
): { doctors: Doctor[]; error?: string } {
  if (active && startHour >= endHour) {
    return {
      doctors,
      error: 'Shift start hour must be earlier than shift end hour.',
    };
  }
  if (startHour < 6 || endHour > 21) {
    return {
      doctors,
      error: 'Clinic operating shifts must fall between 06:00 and 21:00.',
    };
  }

  const updated = doctors.map((doc) => {
    if (doc.id !== doctorId) return doc;
    return {
      ...doc,
      weeklySchedule: {
        ...doc.weeklySchedule,
        [day]: {
          startHour,
          endHour,
          active,
        },
      },
    };
  });

  return { doctors: updated };
}

export function createBlockoutOverride(
  blockouts: BlockoutOverride[],
  payload: {
    doctorId: string;
    day: DayOfWeek;
    startSlot: string;
    endSlot: string;
    reason: string;
  }
): { blockouts: BlockoutOverride[]; created?: BlockoutOverride; error?: string } {
  const startH = parseSlotHour(payload.startSlot);
  const endH = parseSlotHour(payload.endSlot);
  if (startH >= endH) {
    return {
      blockouts,
      error: 'Blockout end time must be after start time.',
    };
  }
  const cleanReason = payload.reason.trim() || 'Emergency Clinical Blockout';
  const created: BlockoutOverride = {
    id: `blk-${Date.now()}-${blockouts.length + 1}`,
    doctorId: payload.doctorId,
    day: payload.day,
    startSlot: payload.startSlot,
    endSlot: payload.endSlot,
    reason: cleanReason,
    createdAt: new Date().toISOString(),
  };

  return {
    blockouts: [created, ...blockouts],
    created,
  };
}

export function removeBlockoutOverride(
  blockouts: BlockoutOverride[],
  blockoutId: string
): BlockoutOverride[] {
  return blockouts.filter((b) => b.id !== blockoutId);
}

export function evaluateTriageSymptom(input: string): {
  replyText: string;
  recommendedSpecialty: Specialty;
  recommendedDoctorId: string;
  actionLabel: string;
} {
  const lower = input.toLowerCase();
  if (
    lower.includes('heel') ||
    lower.includes('knee') ||
    lower.includes('ankle') ||
    lower.includes('joint') ||
    lower.includes('bone') ||
    lower.includes('back') ||
    lower.includes('shoulder') ||
    lower.includes('sprain') ||
    lower.includes('ortho')
  ) {
    return {
      replyText:
        'Based on your symptoms, I recommend seeing an Orthopedic specialist. Click here to view their available times.',
      recommendedSpecialty: 'Orthopedics',
      recommendedDoctorId: 'doc-ortho-1',
      actionLabel: 'View Orthopedic Available Times →',
    };
  }

  if (
    lower.includes('tooth') ||
    lower.includes('teeth') ||
    lower.includes('molar') ||
    lower.includes('gum') ||
    lower.includes('jaw') ||
    lower.includes('crown') ||
    lower.includes('cavity') ||
    lower.includes('dental')
  ) {
    return {
      replyText:
        'Based on your dental symptoms, I recommend seeing a Dental specialist (Dr. Elena Fischer). Click here to view their available times.',
      recommendedSpecialty: 'Dental',
      recommendedDoctorId: 'doc-dental-1',
      actionLabel: 'View Dental Available Times →',
    };
  }

  if (
    lower.includes('heart') ||
    lower.includes('chest') ||
    lower.includes('palpitation') ||
    lower.includes('pulse') ||
    lower.includes('blood pressure') ||
    lower.includes('cardio')
  ) {
    return {
      replyText:
        'Based on your cardiovascular symptoms, I recommend consulting our Cardiology specialist (Dr. David Morales). Click here to view available times or call the Cardiology desk directly.',
      recommendedSpecialty: 'Cardiology',
      recommendedDoctorId: 'doc-cardio-1',
      actionLabel: 'View Cardiology Available Times →',
    };
  }

  return {
    replyText:
      'Based on your symptoms, I recommend starting with a General Practice specialist (Dr. Priya Sharma) for primary diagnostics. Click here to view their available times.',
    recommendedSpecialty: 'General',
    recommendedDoctorId: 'doc-gen-1',
    actionLabel: 'View General Practice Times →',
  };
}

export interface InviteStaffOptions {
  name?: string;
  departmentId?: string;
  specialty?: Specialty;
  extension?: string;
  isPrimaryDesk?: boolean;
}

export function inviteStaffMember(
  staff: StaffMember[],
  email: string,
  role: 'Doctor' | 'Receptionist',
  optionsOrName?: string | InviteStaffOptions
): { staff: StaffMember[]; created?: StaffMember; error?: string } {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      staff,
      error: 'Please enter a valid work email address (e.g., name@clinic.org).',
    };
  }
  if (staff.some((s) => s.email.toLowerCase() === cleanEmail)) {
    return {
      staff,
      error: 'A staff member or pending invite with this email already exists.',
    };
  }

  const options: InviteStaffOptions =
    typeof optionsOrName === 'string' ? { name: optionsOrName } : optionsOrName ?? {};

  const derivedName =
    options.name && options.name.trim().length > 0
      ? options.name.trim()
      : cleanEmail
          .split('@')[0]
          .split(/[._-]/)
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');

  const targetSpecialty: Specialty = options.specialty ?? 'General';
  const matchedDept =
    INITIAL_DEPARTMENTS.find((d) => d.id === options.departmentId) ??
    INITIAL_DEPARTMENTS.find((d) => d.specialty === targetSpecialty) ??
    INITIAL_DEPARTMENTS[2];

  const cleanExt =
    options.extension?.trim() ||
    (role === 'Receptionist'
      ? `${matchedDept.extension.slice(0, 2)}${String(10 + staff.length).slice(-2)}`
      : undefined);

  const created: StaffMember = {
    id: `stf-${Date.now()}-${staff.length + 1}`,
    name: role === 'Doctor' && !derivedName.startsWith('Dr.') ? `Dr. ${derivedName}` : derivedName,
    email: cleanEmail,
    role,
    status: 'Pending Invite',
    invitedAt: 'Just now',
    departmentId: matchedDept.id,
    specialty: matchedDept.specialty,
    ...(role === 'Receptionist'
      ? {
          directPhone: matchedDept.mainPhone,
          extension: cleanExt,
          deskStatus: 'Available' as DeskStatus,
          isPrimaryDesk: Boolean(options.isPrimaryDesk),
        }
      : {}),
  };

  return {
    staff: [created, ...staff],
    created,
  };
}

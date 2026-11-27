import {
  Appointment,
  DayOfWeek,
  DepartmentDesk,
  DeskStatus,
  Doctor,
  Specialty,
  StaffMember,
} from '../logic/schedulerEngine';

const RAW_API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/$/, '') || '';

export const isLiveApiConfigured = (): boolean => RAW_API_BASE.length > 0;

async function safeJsonFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!RAW_API_BASE) {
    return null;
  }

  try {
    const response = await fetch(`${RAW_API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });

    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchDoctorsAPI(): Promise<Doctor[] | null> {
  return safeJsonFetch<Doctor[]>('/staff?role=Doctor');
}

export async function fetchStaffAPI(): Promise<StaffMember[] | null> {
  return safeJsonFetch<StaffMember[]>('/staff');
}

export async function fetchAppointmentsAPI(): Promise<Appointment[] | null> {
  return safeJsonFetch<Appointment[]>('/appointments');
}

export async function fetchDepartmentsAPI(): Promise<DepartmentDesk[] | null> {
  return safeJsonFetch<DepartmentDesk[]>('/departments');
}

export async function bookAppointmentAPI(payload: {
  doctorId: string;
  patientName: string;
  patientPhone: string;
  symptoms: string;
  day: DayOfWeek;
  dateLabel: string;
  timeSlot: string;
}): Promise<{ referenceCode?: string; id?: string } | null> {
  const res = await safeJsonFetch<{
    data?: { id?: string; reference_code?: string; referenceCode?: string };
  }>('/appointments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!res?.data) return null;
  return {
    id: res.data.id,
    referenceCode: res.data.referenceCode || res.data.reference_code,
  };
}

export async function updateAppointmentAPI(
  appointmentId: string,
  updates: { status?: 'Confirmed' | 'Cancelled'; internalNotes?: string }
): Promise<boolean> {
  const res = await safeJsonFetch<unknown>(`/appointments/${encodeURIComponent(appointmentId)}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
  return res !== null;
}

export async function updateDepartmentDeskAPI(
  departmentId: string,
  updates: Partial<
    Pick<
      DepartmentDesk,
      'mainPhone' | 'extension' | 'wingLocation' | 'deskHoursLabel' | 'acceptingCalls' | 'averageWaitLabel'
    >
  >
): Promise<boolean> {
  const res = await safeJsonFetch<unknown>(`/departments/${encodeURIComponent(departmentId)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return res !== null;
}

export async function updateStaffDeskStatusAPI(
  staffId: string,
  deskStatus: DeskStatus
): Promise<boolean> {
  const res = await safeJsonFetch<unknown>(`/staff/${encodeURIComponent(staffId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ deskStatus }),
  });
  return res !== null;
}

export async function inviteStaffAPI(payload: {
  email: string;
  role: 'Doctor' | 'Receptionist';
  departmentId?: string;
  specialty?: Specialty;
  extension?: string;
  isPrimaryDesk?: boolean;
}): Promise<boolean> {
  const res = await safeJsonFetch<unknown>('/staff/invite', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res !== null;
}

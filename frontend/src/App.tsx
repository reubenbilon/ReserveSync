/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import {
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  INITIAL_APPOINTMENTS,
  INITIAL_BLOCKOUTS,
  INITIAL_STAFF,
  DAYS_OF_WEEK,
  Doctor,
  DayOfWeek,
  Appointment,
  BlockoutOverride,
  StaffMember,
  DepartmentDesk,
  DeskStatus,
  InviteStaffOptions,
  createAppointment,
  cancelAppointmentById,
  updateAppointmentNotes,
  updateDoctorShift,
  createBlockoutOverride,
  removeBlockoutOverride,
  inviteStaffMember,
  updateDepartmentDesk,
  updateStaffDeskStatus,
} from './logic/schedulerEngine';
import {
  isLiveApiConfigured,
  fetchDoctorsAPI,
  fetchAppointmentsAPI,
  fetchDepartmentsAPI,
  fetchStaffAPI,
  bookAppointmentAPI,
  updateAppointmentAPI,
  updateDepartmentDeskAPI,
  updateStaffDeskStatusAPI,
  inviteStaffAPI,
} from './services/api';
import { PatientApp } from './app1-patient/PatientApp';
import { AdminApp } from './app2-admin/AdminApp';

export default function App() {
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();

  const initialEnvParam = searchParams.get('app') || searchParams.get('env');
  const autostart = searchParams.get('autostart') === '1';

  const [activeEnvironment, setActiveEnvironment] = useState<'app1' | 'app2'>(
    initialEnvParam === '2' || initialEnvParam === 'admin' ? 'app2' : 'app1'
  );

  // Shared state across both isolated environments, initialized with deterministic multi-department seed data
  // and hydrated automatically from the user's local Express + PostgreSQL API when VITE_API_BASE_URL is set.
  const [departments, setDepartments] = useState<DepartmentDesk[]>(INITIAL_DEPARTMENTS);
  const [doctors, setDoctors] = useState<Doctor[]>(INITIAL_DOCTORS);
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [blockouts, setBlockouts] = useState<BlockoutOverride[]>(INITIAL_BLOCKOUTS);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);

  useEffect(() => {
    if (!isLiveApiConfigured()) return;

    let cancelled = false;
    async function hydrateFromBackend() {
      const [remoteDepts, remoteDocs, remoteStaff, remoteApts] = await Promise.all([
        fetchDepartmentsAPI(),
        fetchDoctorsAPI(),
        fetchStaffAPI(),
        fetchAppointmentsAPI(),
      ]);

      if (cancelled) return;
      if (remoteDepts && remoteDepts.length > 0) setDepartments(remoteDepts);
      if (remoteDocs && remoteDocs.length > 0) setDoctors(remoteDocs);
      if (remoteStaff && remoteStaff.length > 0) setStaff(remoteStaff);
      if (remoteApts && remoteApts.length > 0) setAppointments(remoteApts);
    }

    hydrateFromBackend();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleBookAppointment = async (payload: {
    doctor: Doctor;
    day: DayOfWeek;
    timeSlot: string;
    patientName: string;
    patientPhone: string;
    symptoms: string;
  }): Promise<{ referenceCode: string }> => {
    const dayMeta = DAYS_OF_WEEK.find((d) => d.key === payload.day) ?? DAYS_OF_WEEK[0];
    const remoteResult = await bookAppointmentAPI({
      doctorId: payload.doctor.id,
      patientName: payload.patientName,
      patientPhone: payload.patientPhone,
      symptoms: payload.symptoms,
      day: payload.day,
      dateLabel: dayMeta.fullDate,
      timeSlot: payload.timeSlot,
    });

    const { appointments: nextAppointments, created } = createAppointment(appointments, payload);
    const syncedCreated: Appointment = remoteResult?.referenceCode
      ? {
          ...created,
          id: remoteResult.id || created.id,
          referenceCode: remoteResult.referenceCode,
        }
      : created;

    setAppointments([syncedCreated, ...nextAppointments.slice(1)]);
    return { referenceCode: syncedCreated.referenceCode };
  };

  const handleCancelAppointment = (appointmentId: string) => {
    setAppointments((prev) => cancelAppointmentById(prev, appointmentId));
    void updateAppointmentAPI(appointmentId, { status: 'Cancelled' });
  };

  const handleUpdateNotes = (appointmentId: string, notes: string) => {
    setAppointments((prev) => updateAppointmentNotes(prev, appointmentId, notes));
    void updateAppointmentAPI(appointmentId, { internalNotes: notes });
  };

  const handleUpdateDoctorShift = (
    doctorId: string,
    day: DayOfWeek,
    startHour: number,
    endHour: number,
    active: boolean
  ) => {
    const result = updateDoctorShift(doctors, doctorId, day, startHour, endHour, active);
    if (!result.error) {
      setDoctors(result.doctors);
    }
    return { error: result.error };
  };

  const handleCreateBlockout = (payload: {
    doctorId: string;
    day: DayOfWeek;
    startSlot: string;
    endSlot: string;
    reason: string;
  }) => {
    const result = createBlockoutOverride(blockouts, payload);
    if (!result.error) {
      setBlockouts(result.blockouts);
    }
    return { error: result.error };
  };

  const handleRemoveBlockout = (blockoutId: string) => {
    setBlockouts((prev) => removeBlockoutOverride(prev, blockoutId));
  };

  const handleInviteStaff = (
    email: string,
    role: 'Doctor' | 'Receptionist',
    options?: InviteStaffOptions
  ) => {
    const result = inviteStaffMember(staff, email, role, options);
    if (!result.error && result.created) {
      setStaff(result.staff);
      void inviteStaffAPI({
        email: result.created.email,
        role,
        departmentId: result.created.departmentId,
        specialty: result.created.specialty,
        extension: result.created.extension,
        isPrimaryDesk: result.created.isPrimaryDesk,
      });
    }
    return { error: result.error, created: result.created };
  };

  const handleUpdateDepartmentDesk = (
    departmentId: string,
    updates: Partial<
      Pick<
        DepartmentDesk,
        'mainPhone' | 'extension' | 'wingLocation' | 'deskHoursLabel' | 'acceptingCalls'
      >
    >
  ) => {
    const result = updateDepartmentDesk(departments, departmentId, updates);
    if (!result.error) {
      setDepartments(result.departments);
      void updateDepartmentDeskAPI(departmentId, updates);
    }
    return { error: result.error };
  };

  const handleUpdateStaffDeskStatus = (staffId: string, deskStatus: DeskStatus) => {
    setStaff((prev) => updateStaffDeskStatus(prev, staffId, deskStatus));
    void updateStaffDeskStatusAPI(staffId, deskStatus);
  };

  return (
    <div className="relative min-h-screen">
      {activeEnvironment === 'app1' ? (
        <PatientApp
          doctors={doctors}
          appointments={appointments}
          blockouts={blockouts}
          departments={departments}
          staff={staff}
          onBookAppointment={handleBookAppointment}
          onCancelAppointment={handleCancelAppointment}
        />
      ) : (
        <AdminApp
          doctors={doctors}
          appointments={appointments}
          blockouts={blockouts}
          staff={staff}
          departments={departments}
          initialAuthenticated={autostart}
          onForceCancelAppointment={handleCancelAppointment}
          onUpdateAppointmentNotes={handleUpdateNotes}
          onUpdateDoctorShift={handleUpdateDoctorShift}
          onCreateBlockout={handleCreateBlockout}
          onRemoveBlockout={handleRemoveBlockout}
          onInviteStaff={handleInviteStaff}
          onUpdateDepartmentDesk={handleUpdateDepartmentDesk}
          onUpdateStaffDeskStatus={handleUpdateStaffDeskStatus}
        />
      )}

      {/* Outer Sandbox Environment Switcher (Strictly for previewing the two isolated apps) */}
      <div
        role="region"
        aria-label="Sandbox Environment Switcher"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-900/95 text-white border border-slate-700 shadow-xl backdrop-blur-xs"
      >
        <span className="px-2 py-1 text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-teal-400" />
          <span className="hidden sm:inline">Preview Environment</span>
        </span>
        <button
          type="button"
          onClick={() => setActiveEnvironment('app1')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeEnvironment === 'app1'
              ? 'bg-teal-600 text-white'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          APP 1: Patient App
        </button>
        <button
          type="button"
          onClick={() => setActiveEnvironment('app2')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeEnvironment === 'app2'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          APP 2: Clinic Admin
        </button>
      </div>
    </div>
  );
}

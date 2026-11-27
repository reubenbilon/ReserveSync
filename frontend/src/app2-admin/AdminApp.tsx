import React, { useState } from 'react';
import {
  LayoutDashboard,
  Calendar as CalendarIcon,
  Users,
  Settings,
  Ban,
  LogOut,
  X,
  AlertOctagon,
  Check,
  UserPlus,
  Mail,
  FileText,
  Sliders,
  Headphones,
} from 'lucide-react';
import {
  Doctor,
  DayOfWeek,
  Appointment,
  BlockoutOverride,
  StaffMember,
  DepartmentDesk,
  DeskStatus,
  Specialty,
  SPECIALTIES,
  InviteStaffOptions,
  DAYS_OF_WEEK,
  ALL_CLINIC_HOURS,
  getSlotStatus,
  formatDisplayTime,
  isSlotWithinBlockout,
  resolveDepartmentCallRouting,
} from '../logic/schedulerEngine';
import { AdminLogin } from './AdminLogin';
import { ReceptionDesksView } from './ReceptionDesksView';

interface AdminAppProps {
  doctors: Doctor[];
  appointments: Appointment[];
  blockouts: BlockoutOverride[];
  staff: StaffMember[];
  departments: DepartmentDesk[];
  initialAuthenticated?: boolean;
  onForceCancelAppointment: (appointmentId: string) => void;
  onUpdateAppointmentNotes: (appointmentId: string, notes: string) => void;
  onUpdateDoctorShift: (
    doctorId: string,
    day: DayOfWeek,
    startHour: number,
    endHour: number,
    active: boolean
  ) => { error?: string };
  onCreateBlockout: (payload: {
    doctorId: string;
    day: DayOfWeek;
    startSlot: string;
    endSlot: string;
    reason: string;
  }) => { error?: string };
  onRemoveBlockout: (blockoutId: string) => void;
  onInviteStaff: (
    email: string,
    role: 'Doctor' | 'Receptionist',
    options?: InviteStaffOptions
  ) => { error?: string; created?: StaffMember };
  onUpdateDepartmentDesk: (
    departmentId: string,
    updates: Partial<
      Pick<
        DepartmentDesk,
        'mainPhone' | 'extension' | 'wingLocation' | 'deskHoursLabel' | 'acceptingCalls'
      >
    >
  ) => { error?: string };
  onUpdateStaffDeskStatus: (staffId: string, deskStatus: DeskStatus) => void;
}

export const AdminApp: React.FC<AdminAppProps> = ({
  doctors,
  appointments,
  blockouts,
  staff,
  departments,
  initialAuthenticated = false,
  onForceCancelAppointment,
  onUpdateAppointmentNotes,
  onUpdateDoctorShift,
  onCreateBlockout,
  onRemoveBlockout,
  onInviteStaff,
  onUpdateDepartmentDesk,
  onUpdateStaffDeskStatus,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(initialAuthenticated);
  const [adminEmail, setAdminEmail] = useState('ops.director@reservesync.internal');
  const [activeNav, setActiveNav] = useState<
    'Dashboard' | 'Calendar' | 'Reception Desks' | 'Doctors' | 'Settings'
  >('Dashboard');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Mon');

  // Side-Drawer State for Advanced Appointment Control
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [noteSavedToast, setNoteSavedToast] = useState(false);

  // Schedule Override (Emergency Blockout) Modal State
  const [isBlockoutModalOpen, setIsBlockoutModalOpen] = useState(false);
  const [blockDoctorId, setBlockDoctorId] = useState<string>(doctors[0]?.id ?? 'doc-ortho-1');
  const [blockDay, setBlockDay] = useState<DayOfWeek>('Mon');
  const [blockStartSlot, setBlockStartSlot] = useState<string>('13:00');
  const [blockEndSlot, setBlockEndSlot] = useState<string>('15:00');
  const [blockReason, setBlockReason] = useState<string>(
    'Emergency Operating Room Consult — Unscheduled Trauma'
  );
  const [blockError, setBlockError] = useState<string | null>(null);

  // Doctor Availability Editor State
  const [editingDoctorId, setEditingDoctorId] = useState<string>(doctors[0]?.id ?? 'doc-ortho-1');
  const [shiftFeedback, setShiftFeedback] = useState<string | null>(null);
  const [shiftError, setShiftError] = useState<string | null>(null);

  // Staff Management Invite Form State (Department-Aware)
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Receptionist' | 'Doctor'>('Receptionist');
  const [inviteSpecialty, setInviteSpecialty] = useState<Specialty>('Orthopedics');
  const [inviteExtension, setInviteExtension] = useState('');
  const [invitePrimaryDesk, setInvitePrimaryDesk] = useState(false);
  const [inviteStatusMsg, setInviteStatusMsg] = useState<string | null>(null);
  const [inviteErrorMsg, setInviteErrorMsg] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <AdminLogin
        onAuthenticated={(email) => {
          setAdminEmail(email);
          setIsAuthenticated(true);
        }}
      />
    );
  }

  const selectedAppointment =
    appointments.find((a) => a.id === selectedAppointmentId) ?? null;

  const editingDoctor =
    doctors.find((d) => d.id === editingDoctorId) ?? doctors[0];

  const confirmedAppointmentsCount = appointments.filter(
    (a) => a.status === 'Confirmed'
  ).length;
  const dayAppointmentsCount = appointments.filter(
    (a) => a.day === selectedDay && a.status === 'Confirmed'
  ).length;
  const activeReceptionDesksCount = departments.filter(
    (dept) => resolveDepartmentCallRouting(dept, staff).state !== 'after_hours'
  ).length;

  const handleOpenAppointmentDrawer = (apt: Appointment) => {
    setSelectedAppointmentId(apt.id);
    setNoteDraft(apt.internalNotes);
    setNoteSavedToast(false);
  };

  const handleSaveInternalNotes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    onUpdateAppointmentNotes(selectedAppointment.id, noteDraft);
    setNoteSavedToast(true);
  };

  const handleCreateBlockoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onCreateBlockout({
      doctorId: blockDoctorId,
      day: blockDay,
      startSlot: blockStartSlot,
      endSlot: blockEndSlot,
      reason: blockReason,
    });
    if (res.error) {
      setBlockError(res.error);
      return;
    }
    setBlockError(null);
    setSelectedDay(blockDay);
    setIsBlockoutModalOpen(false);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedDept = departments.find((d) => d.specialty === inviteSpecialty);
    const res = onInviteStaff(inviteEmail, inviteRole, {
      departmentId: matchedDept?.id,
      specialty: inviteSpecialty,
      extension: inviteRole === 'Receptionist' ? inviteExtension : undefined,
      isPrimaryDesk: inviteRole === 'Receptionist' ? invitePrimaryDesk : undefined,
    });
    if (res.error) {
      setInviteErrorMsg(res.error);
      setInviteStatusMsg(null);
      return;
    }
    setInviteErrorMsg(null);
    setInviteStatusMsg(
      `Invite link dispatched to ${res.created?.email} (${res.created?.role} · ${res.created?.specialty}${
        res.created?.extension ? ` · Ext. ${res.created.extension}` : ''
      }).`
    );
    setInviteEmail('');
    setInviteExtension('');
    setInvitePrimaryDesk(false);
  };

  const timelineColsClass =
    doctors.length === 4
      ? 'grid-cols-1 xl:grid-cols-[108px_repeat(4,minmax(0,1fr))]'
      : 'grid-cols-1 md:grid-cols-[120px_repeat(3,minmax(0,1fr))]';

  const renderMasterTimeline = () => {
    const dayMeta = DAYS_OF_WEEK.find((d) => d.key === selectedDay) ?? DAYS_OF_WEEK[0];

    return (
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {/* Timeline Utility Toolbar */}
        <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white">
                Master Real-Time Daily Timeline · {dayMeta.fullDate}
              </h2>
              <p className="text-[11px] text-slate-400">
                Side-by-side multi-doctor dispatch grid. Click any booked block to inspect or force-cancel.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Day Selector Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-lg border border-slate-700">
              {DAYS_OF_WEEK.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDay(d.key)}
                  className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedDay === d.key
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {d.key} · {d.shortDate.split(' ')[1]}
                </button>
              ))}
            </div>

            {/* Quick-Action Button: Block Out Time */}
            <button
              type="button"
              onClick={() => {
                setBlockDay(selectedDay);
                setBlockError(null);
                setIsBlockoutModalOpen(true);
              }}
              className="px-3.5 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Block Out Time</span>
            </button>
          </div>
        </div>

        {/* Side-by-Side Doctor Columns Header */}
        <div className={`grid ${timelineColsClass} bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700`}>
          <div className="px-4 py-3 border-r border-slate-200 font-mono">
            Time (PT)
          </div>
          {doctors.map((doc) => {
            const shift = doc.weeklySchedule[selectedDay];
            return (
              <div
                key={doc.id}
                className="px-3.5 py-3 border-r border-slate-200 last:border-r-0 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{doc.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {doc.specialty} · {doc.room.split('·')[0].trim()}
                  </p>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-600 shrink-0">
                  {shift.active ? `${shift.startHour}:00–${shift.endHour}:00` : 'Off'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Hourly Timeline Rows */}
        <div className="divide-y divide-slate-200">
          {ALL_CLINIC_HOURS.map((slot) => (
            <div
              key={slot}
              className={`grid ${timelineColsClass} items-stretch min-h-[68px]`}
            >
              {/* Time Column */}
              <div className="px-4 py-3 border-r border-slate-200 bg-slate-50/60 flex flex-col justify-center">
                <span className="text-xs font-mono font-semibold tabular-nums text-slate-800">
                  {slot}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {formatDisplayTime(slot)}
                </span>
              </div>

              {/* Each Doctor's Cell for this Time Slot */}
              {doctors.map((doc) => {
                const status = getSlotStatus(
                  doc,
                  selectedDay,
                  slot,
                  appointments,
                  blockouts
                );

                const matchingApt = appointments.find(
                  (a) =>
                    a.doctorId === doc.id &&
                    a.day === selectedDay &&
                    a.timeSlot === slot &&
                    a.status === 'Confirmed'
                );

                const matchingBlockout = blockouts.find(
                  (b) =>
                    b.doctorId === doc.id &&
                    b.day === selectedDay &&
                    isSlotWithinBlockout(slot, b)
                );

                return (
                  <div
                    key={doc.id}
                    className="p-2 border-r border-slate-200 last:border-r-0 flex flex-col justify-center"
                  >
                    {status === 'booked' && matchingApt && (
                      <button
                        type="button"
                        onClick={() => handleOpenAppointmentDrawer(matchingApt)}
                        aria-label={`Inspect appointment for ${matchingApt.patientName} with ${doc.name} at ${slot}`}
                        className={`w-full h-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          selectedAppointmentId === matchingApt.id
                            ? 'bg-indigo-950 text-white border-indigo-700'
                            : 'bg-indigo-50/90 hover:bg-indigo-100/80 text-slate-900 border-indigo-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">
                            {matchingApt.patientName}
                          </span>
                          <span
                            className={`text-[10px] font-mono tabular-nums shrink-0 ${
                              selectedAppointmentId === matchingApt.id
                                ? 'text-indigo-200'
                                : 'text-indigo-700'
                            }`}
                          >
                            {matchingApt.referenceCode}
                          </span>
                        </div>
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            selectedAppointmentId === matchingApt.id
                              ? 'text-slate-300'
                              : 'text-slate-600'
                          }`}
                        >
                          {matchingApt.symptoms}
                        </p>
                      </button>
                    )}

                    {status === 'blocked' && (
                      <div className="w-full h-full p-2.5 rounded-lg bg-slate-200/90 border border-slate-300 text-slate-700 flex flex-col justify-center">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-mono font-bold tracking-tight text-slate-800">
                            Blocked Override
                          </span>
                          {matchingBlockout ? (
                            <button
                              type="button"
                              onClick={() => onRemoveBlockout(matchingBlockout.id)}
                              aria-label={`Unblock ${doc.name} at ${slot}`}
                              className="px-2 py-0.5 rounded bg-white hover:bg-emerald-600 text-slate-800 hover:text-white border border-slate-300 hover:border-emerald-700 text-[10px] font-semibold transition-colors cursor-pointer shrink-0"
                            >
                              Unblock
                            </button>
                          ) : (
                            <Ban className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 truncate mt-0.5">
                          {matchingBlockout?.reason || 'Emergency Doctor Unavailable'}
                        </p>
                      </div>
                    )}

                    {status === 'available' && (
                      <div className="w-full h-full px-3 py-2 rounded-lg border border-dashed border-slate-200 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono tabular-nums">Open Slot</span>
                        <button
                          type="button"
                          onClick={() => {
                            setBlockDoctorId(doc.id);
                            setBlockDay(selectedDay);
                            setBlockStartSlot(slot);
                            const nextH = Number.parseInt(slot.split(':')[0], 10) + 1;
                            setBlockEndSlot(`${String(nextH).padStart(2, '0')}:00`);
                            setIsBlockoutModalOpen(true);
                          }}
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
                        >
                          Block
                        </button>
                      </div>
                    )}

                    {status === 'off-shift' && (
                      <div className="w-full h-full px-3 py-2 rounded-lg bg-slate-100/70 text-[11px] font-mono text-slate-400 flex items-center justify-between">
                        <span>Off Shift</span>
                        <span>—</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex">
      {/* Sidebar Navigation (256px width) */}
      <aside
        aria-label="Clinic Admin Sidebar"
        className="w-64 bg-slate-950 text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800"
      >
        <div className="p-5 space-y-6">
          {/* Brand Lockup */}
          <div className="pb-4 border-b border-slate-800">
            <p className="text-xs font-mono font-semibold text-indigo-400 tracking-tight">
              RESERVESYNC OPS
            </p>
            <h1 className="text-base font-bold text-white tracking-tight mt-0.5">
              Clinic Backoffice
            </h1>
          </div>

          {/* Primary Sidebar Links */}
          <nav aria-label="Admin Sections" className="space-y-1">
            {(
              [
                { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'Calendar', label: 'Calendar', icon: CalendarIcon },
                { id: 'Reception Desks', label: 'Reception Desks', icon: Headphones },
                { id: 'Doctors', label: 'Doctors', icon: Sliders },
                { id: 'Settings', label: 'Settings', icon: Settings },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'Reception Desks' && (
                    <span
                      className={`text-[10px] font-mono tabular-nums ${
                        active ? 'text-indigo-200' : 'text-slate-500'
                      }`}
                    >
                      {activeReceptionDesksCount}/{departments.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick Emergency Override Shortcut */}
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
            <p className="text-[11px] font-semibold text-slate-200">
              Schedule Override Control
            </p>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Mark a physician unavailable immediately for emergency surgical or trauma calls.
            </p>
            <button
              type="button"
              onClick={() => {
                setBlockError(null);
                setIsBlockoutModalOpen(true);
              }}
              className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Block Out Time</span>
            </button>
          </div>
        </div>

        {/* Bottom Operator Session Profile */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{adminEmail}</p>
            <p className="text-[11px] font-mono text-slate-500">Role: Chief Operations Admin</p>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthenticated(false)}
            className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock / Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb Trail on Left — Primary Actions on Right */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="text-slate-900 font-semibold">ReserveSync Internal</span>
            <span aria-hidden="true">/</span>
            <span>San Francisco Pavilion</span>
            <span aria-hidden="true">/</span>
            <span className="text-indigo-700 font-semibold">{activeNav}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveNav('Reception Desks')}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Headphones className="w-3.5 h-3.5 text-indigo-600" />
              <span>Reception Desks</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBlockError(null);
                setIsBlockoutModalOpen(true);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Ban className="w-3.5 h-3.5 text-amber-400" />
              <span>Block Out Time</span>
            </button>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-6 pb-24 space-y-6 overflow-y-auto">
          {/* VIEW 1 & 2: DASHBOARD & MASTER REAL-TIME CALENDAR */}
          {(activeNav === 'Dashboard' || activeNav === 'Calendar') && (
            <>
              {/* High-Density Operational Metrics Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white border border-slate-200">
                  <p className="text-xs text-slate-500">Active Confirmed Bookings</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {confirmedAppointmentsCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {dayAppointmentsCount} scheduled on {selectedDay}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200">
                  <p className="text-xs text-slate-500">Doctors on Duty</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {doctors.filter((d) => d.weeklySchedule[selectedDay].active).length} /{' '}
                    {doctors.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Ortho · Dental · General · Cardio
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200">
                  <p className="text-xs text-slate-500">Active Reception Desks</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                    {activeReceptionDesksCount} / {departments.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {staff.filter((s) => s.role === 'Receptionist').length} specialty receptionists
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200">
                  <p className="text-xs text-slate-500">Active Emergency Blockouts</p>
                  <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
                    {blockouts.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Real-time slot overrides enforced
                  </p>
                </div>
              </div>

              {/* Master Side-by-Side Daily Timeline */}
              {renderMasterTimeline()}

              {/* All Appointments & Quick Staff Invite Row on Dashboard */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Master Appointment Ledger Table */}
                <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200 overflow-hidden">
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        All Patient Appointments Ledger
                      </h3>
                      <p className="text-xs text-slate-500">
                        Click any row to open the Advanced Appointment Control drawer.
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {appointments.length} total records
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                          <th className="py-2.5 px-4 font-semibold">Ref</th>
                          <th className="py-2.5 px-4 font-semibold">Patient</th>
                          <th className="py-2.5 px-4 font-semibold">Doctor</th>
                          <th className="py-2.5 px-4 font-semibold">Day & Time</th>
                          <th className="py-2.5 px-4 font-semibold">Status</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {appointments.map((apt) => (
                          <tr
                            key={apt.id}
                            onClick={() => handleOpenAppointmentDrawer(apt)}
                            className="hover:bg-slate-50 cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-800">
                              {apt.referenceCode}
                            </td>
                            <td className="py-2.5 px-4">
                              <p className="font-semibold text-slate-900">{apt.patientName}</p>
                              <p className="text-[11px] text-slate-500 truncate max-w-[180px]">
                                {apt.symptoms}
                              </p>
                            </td>
                            <td className="py-2.5 px-4 text-slate-700">
                              {apt.doctorName} · {apt.specialty}
                            </td>
                            <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                              {apt.day} · {apt.timeSlot}
                            </td>
                            <td className="py-2.5 px-4">
                              <span
                                className={`font-semibold ${
                                  apt.status === 'Confirmed'
                                    ? 'text-emerald-700'
                                    : 'text-red-600 line-through'
                                }`}
                              >
                                {apt.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenAppointmentDrawer(apt);
                                }}
                                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
                              >
                                Manage →
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Quick Staff Invite & Active Blockouts Panel */}
                <div className="lg:col-span-4 space-y-6">
                  {/* Staff Management Quick Invite Card */}
                  <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Invite Department Staff
                        </h3>
                        <p className="text-xs text-slate-500">
                          Assign a new receptionist or doctor directly to a specialty desk.
                        </p>
                      </div>
                      <UserPlus className="w-4 h-4 text-slate-400" />
                    </div>

                    {inviteErrorMsg && (
                      <p
                        role="alert"
                        className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200"
                      >
                        {inviteErrorMsg}
                      </p>
                    )}
                    {inviteStatusMsg && (
                      <p
                        role="status"
                        className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200"
                      >
                        {inviteStatusMsg}
                      </p>
                    )}

                    <form onSubmit={handleInviteSubmit} className="space-y-3">
                      <div>
                        <label
                          htmlFor="dashboard-invite-email"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Staff Email Address
                        </label>
                        <input
                          id="dashboard-invite-email"
                          type="email"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="r.chen@reservesync.clinic"
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="dashboard-invite-role"
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Role
                          </label>
                          <select
                            id="dashboard-invite-role"
                            value={inviteRole}
                            onChange={(e) =>
                              setInviteRole(e.target.value as 'Receptionist' | 'Doctor')
                            }
                            className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          >
                            <option value="Receptionist">Receptionist</option>
                            <option value="Doctor">Doctor</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="dashboard-invite-specialty"
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Specialty Desk
                          </label>
                          <select
                            id="dashboard-invite-specialty"
                            value={inviteSpecialty}
                            onChange={(e) => setInviteSpecialty(e.target.value as Specialty)}
                            className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          >
                            {SPECIALTIES.map((spec) => (
                              <option key={spec} value={spec}>
                                {spec}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Send Invite Link
                      </button>
                    </form>
                  </div>

                  {/* Active Schedule Overrides List */}
                  <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        Active Emergency Blockouts
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {blockouts.length} active
                      </span>
                    </div>
                    {blockouts.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">
                        No emergency blockouts active. All shifts are operating normally.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {blockouts.map((blk) => {
                          const doc = doctors.find((d) => d.id === blk.doctorId);
                          return (
                            <div
                              key={blk.id}
                              className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                                <span>{doc?.name}</span>
                                <span className="font-mono tabular-nums text-amber-800">
                                  {blk.day} · {blk.startSlot}–{blk.endSlot}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-slate-600 truncate">{blk.reason}</p>
                                <button
                                  type="button"
                                  onClick={() => onRemoveBlockout(blk.id)}
                                  className="px-2.5 py-1 rounded-md bg-white hover:bg-emerald-600 text-slate-700 hover:text-white border border-slate-300 hover:border-emerald-700 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
                                >
                                  Unblock
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* VIEW 3: ENTERPRISE RECEPTION DESKS & CALL ROUTING CONSOLE */}
          {activeNav === 'Reception Desks' && (
            <ReceptionDesksView
              departments={departments}
              staff={staff}
              onUpdateDepartmentDesk={onUpdateDepartmentDesk}
              onUpdateStaffDeskStatus={onUpdateStaffDeskStatus}
              onQuickAddReceptionist={(specialty) => {
                setInviteRole('Receptionist');
                setInviteSpecialty(specialty);
                setInviteErrorMsg(null);
                setInviteStatusMsg(null);
                setActiveNav('Settings');
              }}
            />
          )}

          {/* VIEW 4: DOCTOR AVAILABILITY EDITOR */}
          {activeNav === 'Doctors' && (
            <div className="space-y-6">
              <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Doctor Availability & Weekly Shift Editor
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Modify weekly operating hours per physician. Changes immediately recalculate available slots on both Admin and Patient calendars.
                    </p>
                  </div>

                  {/* Select Doctor to Edit */}
                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    {doctors.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => {
                          setEditingDoctorId(doc.id);
                          setShiftFeedback(null);
                          setShiftError(null);
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                          doc.id === editingDoctor.id
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {doc.name} ({doc.specialty})
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Example Action */}
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-indigo-950">
                      Quick Shift Adjustment · {editingDoctor.name}
                    </p>
                    <p className="text-xs text-indigo-900">
                      Example workflow: Update Monday shift from 09:00–17:00 (9 AM–5 PM) to 10:00–14:00 (10 AM–2 PM).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onUpdateDoctorShift(editingDoctor.id, 'Mon', 10, 14, true);
                      if (res.error) {
                        setShiftError(res.error);
                      } else {
                        setShiftError(null);
                        setShiftFeedback(
                          `Updated ${editingDoctor.name}'s Monday shift to 10:00 AM – 2:00 PM (10:00–14:00).`
                        );
                      }
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Apply Monday 10 AM – 2 PM Shift
                  </button>
                </div>

                {shiftFeedback && (
                  <div
                    role="status"
                    className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>{shiftFeedback}</span>
                  </div>
                )}

                {shiftError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800"
                  >
                    {shiftError}
                  </div>
                )}

                {/* Weekly Schedule Table Editor */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                        <th className="py-3 px-4 font-semibold">Day of Week</th>
                        <th className="py-3 px-4 font-semibold">Shift Status</th>
                        <th className="py-3 px-4 font-semibold">Start Hour</th>
                        <th className="py-3 px-4 font-semibold">End Hour</th>
                        <th className="py-3 px-4 font-semibold">Active Bookable Window</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {DAYS_OF_WEEK.map((dayObj) => {
                        const shift = editingDoctor.weeklySchedule[dayObj.key];
                        return (
                          <tr key={dayObj.key} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {dayObj.label}{' '}
                              <span className="font-mono font-normal text-slate-500">
                                ({dayObj.shortDate})
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={shift.active}
                                  onChange={(e) => {
                                    const res = onUpdateDoctorShift(
                                      editingDoctor.id,
                                      dayObj.key,
                                      shift.startHour,
                                      shift.endHour,
                                      e.target.checked
                                    );
                                    if (!res.error) {
                                      setShiftFeedback(
                                        `Updated ${editingDoctor.name}'s ${dayObj.label} status.`
                                      );
                                    }
                                  }}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="font-medium text-slate-800">
                                  {shift.active ? 'On Duty' : 'Off Duty'}
                                </span>
                              </label>
                            </td>
                            <td className="py-3.5 px-4">
                              <label htmlFor={`start-${dayObj.key}`} className="sr-only">
                                {dayObj.label} Start Hour
                              </label>
                              <select
                                id={`start-${dayObj.key}`}
                                disabled={!shift.active}
                                value={shift.startHour}
                                onChange={(e) => {
                                  const newStart = Number.parseInt(e.target.value, 10);
                                  const res = onUpdateDoctorShift(
                                    editingDoctor.id,
                                    dayObj.key,
                                    newStart,
                                    shift.endHour,
                                    shift.active
                                  );
                                  if (res.error) {
                                    setShiftError(res.error);
                                  } else {
                                    setShiftError(null);
                                    setShiftFeedback(
                                      `Saved ${editingDoctor.name} ${dayObj.label} start time: ${newStart}:00.`
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums bg-white text-slate-900"
                              >
                                {[8, 9, 10, 11, 12, 13, 14, 15].map((h) => (
                                  <option key={h} value={h}>
                                    {String(h).padStart(2, '0')}:00 (
                                    {h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-4">
                              <label htmlFor={`end-${dayObj.key}`} className="sr-only">
                                {dayObj.label} End Hour
                              </label>
                              <select
                                id={`end-${dayObj.key}`}
                                disabled={!shift.active}
                                value={shift.endHour}
                                onChange={(e) => {
                                  const newEnd = Number.parseInt(e.target.value, 10);
                                  const res = onUpdateDoctorShift(
                                    editingDoctor.id,
                                    dayObj.key,
                                    shift.startHour,
                                    newEnd,
                                    shift.active
                                  );
                                  if (res.error) {
                                    setShiftError(res.error);
                                  } else {
                                    setShiftError(null);
                                    setShiftFeedback(
                                      `Saved ${editingDoctor.name} ${dayObj.label} end time: ${newEnd}:00.`
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums bg-white text-slate-900"
                              >
                                {[11, 12, 13, 14, 15, 16, 17, 18].map((h) => (
                                  <option key={h} value={h}>
                                    {String(h).padStart(2, '0')}:00 (
                                    {h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700">
                              {shift.active
                                ? `${String(shift.startHour).padStart(2, '0')}:00 – ${String(
                                    shift.endHour
                                  ).padStart(2, '0')}:00 (${shift.endHour - shift.startHour} hrs)`
                                : 'Closed / Off Shift'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 5: STAFF MANAGEMENT & CLINIC SETTINGS */}
          {activeNav === 'Settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Invite New Staff Member Form */}
              <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Department Staff Onboarding
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Provision a new specialty receptionist or physician and bind them directly to a clinical department desk.
                  </p>
                </div>

                {inviteErrorMsg && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
                  >
                    {inviteErrorMsg}
                  </div>
                )}

                {inviteStatusMsg && (
                  <div
                    role="status"
                    className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{inviteStatusMsg}</span>
                  </div>
                )}

                <form onSubmit={handleInviteSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="settings-invite-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Staff Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="settings-invite-email"
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="new.staff@reservesync.clinic"
                        className="w-full pl-10 pr-4 py-2.5 text-xs rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="settings-invite-role"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Access Role & Permissions
                    </label>
                    <select
                      id="settings-invite-role"
                      value={inviteRole}
                      onChange={(e) =>
                        setInviteRole(e.target.value as 'Receptionist' | 'Doctor')
                      }
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    >
                      <option value="Receptionist">
                        Receptionist (Specialty Desk Call Routing & Intake)
                      </option>
                      <option value="Doctor">
                        Doctor (Clinical Notes & Shift Management)
                      </option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="settings-invite-specialty"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Assigned Specialty Desk
                      </label>
                      <select
                        id="settings-invite-specialty"
                        value={inviteSpecialty}
                        onChange={(e) => setInviteSpecialty(e.target.value as Specialty)}
                        className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      >
                        {SPECIALTIES.map((spec) => (
                          <option key={spec} value={spec}>
                            {spec}
                          </option>
                        ))}
                      </select>
                    </div>

                    {inviteRole === 'Receptionist' && (
                      <div>
                        <label
                          htmlFor="settings-invite-ext"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Direct Extension (Optional)
                        </label>
                        <input
                          id="settings-invite-ext"
                          type="text"
                          value={inviteExtension}
                          onChange={(e) => setInviteExtension(e.target.value)}
                          placeholder="e.g. 2105"
                          className="w-full px-3 py-2.5 text-xs font-mono tabular-nums rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                        />
                      </div>
                    )}
                  </div>

                  {inviteRole === 'Receptionist' && (
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={invitePrimaryDesk}
                        onChange={(e) => setInvitePrimaryDesk(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                      />
                      <span>Designate as Primary Desk Coordinator for {inviteSpecialty}</span>
                    </label>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Send Invite Link
                  </button>
                </form>
              </div>

              {/* Staff Directory Table */}
              <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Multi-Specialty Staff Directory
                    </h3>
                    <p className="text-xs text-slate-500">
                      Partitioned doctors, department receptionists, and pending invitations
                    </p>
                  </div>
                  <Users className="w-4 h-4 text-slate-400" />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                        <th className="py-3 px-4 font-semibold">Name & Email</th>
                        <th className="py-3 px-4 font-semibold">Role</th>
                        <th className="py-3 px-4 font-semibold">Specialty Desk</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {staff.map((member) => (
                        <tr key={member.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{member.name}</p>
                            <p className="text-[11px] font-mono text-slate-500">
                              {member.email}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            <p className="font-medium">{member.role}</p>
                            {member.extension && (
                              <p className="text-[11px] font-mono tabular-nums text-slate-500">
                                Ext. {member.extension}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-medium">
                            {member.specialty || 'Clinic-Wide'}
                          </td>
                          <td className="py-3 px-4">
                            <p
                              className={`font-semibold ${
                                member.status === 'Active'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {member.status}
                            </p>
                            {member.role === 'Receptionist' && member.deskStatus && (
                              <p className="text-[11px] font-mono text-slate-500">
                                Desk: {member.deskStatus}
                              </p>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* 3. ADVANCED APPOINTMENT CONTROL SIDE-DRAWER */}
      {selectedAppointment && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-appointment-title"
        >
          <div className="w-full max-w-md bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div className="p-6 space-y-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs font-mono font-semibold text-indigo-700">
                    RECORD {selectedAppointment.referenceCode} ·{' '}
                    {selectedAppointment.status.toUpperCase()}
                  </p>
                  <h2
                    id="drawer-appointment-title"
                    className="text-lg font-bold text-slate-900 mt-0.5"
                  >
                    {selectedAppointment.patientName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAppointmentId(null)}
                  aria-label="Close appointment drawer"
                  className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Patient & Slot Metadata */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Assigned Physician</span>
                  <span className="font-semibold text-slate-900">
                    {selectedAppointment.doctorName} ({selectedAppointment.specialty})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Scheduled Slot</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {selectedAppointment.dateLabel} · {selectedAppointment.timeSlot}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Patient Phone</span>
                  <span className="font-mono text-slate-800 tabular-nums">
                    {selectedAppointment.patientPhone}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Clinical Suite</span>
                  <span className="text-slate-800">{selectedAppointment.room}</span>
                </div>
              </div>

              {/* Reported Patient Symptoms */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-700">
                  Patient Reported Triage Symptoms
                </h3>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed">
                  {selectedAppointment.symptoms}
                </div>
              </div>

              {/* Internal Clinical / Dispatch Notes Form */}
              <form onSubmit={handleSaveInternalNotes} className="space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="drawer-internal-notes"
                    className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    <span>Internal Backoffice Notes (Staff Only)</span>
                  </label>
                  {noteSavedToast && (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Saved to chart
                    </span>
                  )}
                </div>
                <textarea
                  id="drawer-internal-notes"
                  rows={4}
                  value={noteDraft}
                  onChange={(e) => {
                    setNoteDraft(e.target.value);
                    setNoteSavedToast(false);
                  }}
                  placeholder="Add private clinical prep notes, insurance authorization codes, or lab orders..."
                  className="w-full p-3 text-xs rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Save Internal Notes
                </button>
              </form>
            </div>

            {/* Danger Zone: Force Cancel Appointment */}
            <div className="p-6 border-t border-slate-200 bg-red-50/60 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertOctagon className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs text-red-950">
                  <p className="font-bold">Administrative Override</p>
                  <p className="text-red-800 mt-0.5">
                    Force-canceling immediately revokes this reservation and releases the time slot.
                  </p>
                </div>
              </div>

              {selectedAppointment.status === 'Confirmed' ? (
                <button
                  type="button"
                  onClick={() => {
                    onForceCancelAppointment(selectedAppointment.id);
                    setSelectedAppointmentId(null);
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                >
                  Force Cancel Appointment
                </button>
              ) : (
                <div className="py-2 px-3 rounded-lg bg-red-100 border border-red-200 text-center text-xs font-mono font-semibold text-red-800">
                  APPOINTMENT ALREADY CANCELLED
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. SCHEDULE OVERRIDES (EMERGENCY BLOCKOUTS) MODAL */}
      {isBlockoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="blockout-modal-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ban className="w-4 h-4 text-amber-400" />
                <h2 id="blockout-modal-title" className="text-sm font-bold">
                  Emergency Schedule Override (Block Out Time)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsBlockoutModalOpen(false)}
                aria-label="Close blockout modal"
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBlockoutSubmit} className="p-6 space-y-4 text-xs">
              {blockError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800"
                >
                  {blockError}
                </div>
              )}

              <div>
                <label
                  htmlFor="block-doctor-select"
                  className="block font-semibold text-slate-700 mb-1"
                >
                  Target Physician
                </label>
                <select
                  id="block-doctor-select"
                  value={blockDoctorId}
                  onChange={(e) => setBlockDoctorId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} ({doc.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="block-day-select"
                    className="block font-semibold text-slate-700 mb-1"
                  >
                    Day
                  </label>
                  <select
                    id="block-day-select"
                    value={blockDay}
                    onChange={(e) => setBlockDay(e.target.value as DayOfWeek)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.key}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="block-start-select"
                    className="block font-semibold text-slate-700 mb-1"
                  >
                    Start Time
                  </label>
                  <select
                    id="block-start-select"
                    value={blockStartSlot}
                    onChange={(e) => setBlockStartSlot(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                  >
                    {ALL_CLINIC_HOURS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="block-end-select"
                    className="block font-semibold text-slate-700 mb-1"
                  >
                    End Time
                  </label>
                  <select
                    id="block-end-select"
                    value={blockEndSlot}
                    onChange={(e) => setBlockEndSlot(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                  >
                    {['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map(
                      (slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="block-reason-input"
                  className="block font-semibold text-slate-700 mb-1"
                >
                  Override Reason
                </label>
                <input
                  id="block-reason-input"
                  type="text"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBlockoutModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg cursor-pointer"
                >
                  Confirm Blockout Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

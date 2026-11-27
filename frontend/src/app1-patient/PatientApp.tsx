import React, { useState, useRef } from 'react';
import {
  Search,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  X,
  UserCheck,
  ArrowRight,
  Shield,
  PhoneCall,
} from 'lucide-react';
import {
  Doctor,
  Specialty,
  SPECIALTIES,
  DayOfWeek,
  Appointment,
  BlockoutOverride,
  DepartmentDesk,
  StaffMember,
  DAYS_OF_WEEK,
  ALL_CLINIC_HOURS,
  getSlotStatus,
  formatDisplayTime,
  resolveDepartmentCallRouting,
} from '../logic/schedulerEngine';
import { BookingModal } from './BookingModal';
import { TriageChatbot } from './TriageChatbot';
import { ReceptionDirectoryModal } from './ReceptionDirectoryModal';

interface PatientAppProps {
  doctors: Doctor[];
  appointments: Appointment[];
  blockouts: BlockoutOverride[];
  departments: DepartmentDesk[];
  staff: StaffMember[];
  onBookAppointment: (payload: {
    doctor: Doctor;
    day: DayOfWeek;
    timeSlot: string;
    patientName: string;
    patientPhone: string;
    symptoms: string;
  }) => Promise<{ referenceCode: string }>;
  onCancelAppointment: (appointmentId: string) => void;
}

function getDoctorInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export const PatientApp: React.FC<PatientAppProps> = ({
  doctors,
  appointments,
  blockouts,
  departments,
  staff,
  onBookAppointment,
  onCancelAppointment,
}) => {
  const [activeTab, setActiveTab] = useState<'discover' | 'portal'>('discover');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<'All' | Specialty>('All');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('doc-ortho-1');
  const [triageSymptomPrefill, setTriageSymptomPrefill] = useState<string>(
    'Sharp pain in right heel when bearing weight'
  );

  // Active slot modal state
  const [bookingSlot, setBookingSlot] = useState<{
    doctor: Doctor;
    day: DayOfWeek;
    timeSlot: string;
  } | null>(null);

  // Department Phone Directory Modal state
  const [receptionModal, setReceptionModal] = useState<{
    specialty: 'All' | Specialty;
    contextNote?: string;
  } | null>(null);

  // Cancellation Confirmation Modal state in Patient Portal
  const [appointmentToCancel, setAppointmentToCancel] = useState<Appointment | null>(null);

  const scheduleSectionRef = useRef<HTMLElement | null>(null);

  if (doctors.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        Loading clinic specialists and department reception desks...
      </div>
    );
  }

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSpecialty =
      selectedSpecialty === 'All' || doc.specialty === selectedSpecialty;
    const query = searchQuery.trim().toLowerCase();
    if (!query) return matchesSpecialty;
    return (
      matchesSpecialty &&
      (doc.name.toLowerCase().includes(query) ||
        doc.specialty.toLowerCase().includes(query) ||
        doc.subspecialty.toLowerCase().includes(query) ||
        doc.bio.toLowerCase().includes(query))
    );
  });

  const activeDoctor =
    doctors.find((d) => d.id === selectedDoctorId) ??
    filteredDoctors[0] ??
    doctors[0];

  const activeDoctorDesk = departments.find(
    (d) => d.id === activeDoctor.departmentId || d.specialty === activeDoctor.specialty
  );

  const myUpcomingAppointments = appointments.filter(
    (apt) => apt.isCurrentUser && apt.status === 'Confirmed'
  );

  const myCancelledAppointments = appointments.filter(
    (apt) => apt.isCurrentUser && apt.status === 'Cancelled'
  );

  const handleOpenReceptionDirectory = (
    specialty: 'All' | Specialty,
    contextNote?: string
  ) => {
    setReceptionModal({ specialty, contextNote });
  };

  const handleSelectDoctorAndScroll = (
    doctorId: string,
    specialty?: Specialty,
    symptomNote?: string
  ) => {
    setSelectedDoctorId(doctorId);
    if (specialty) {
      setSelectedSpecialty(specialty);
    }
    if (symptomNote) {
      setTriageSymptomPrefill(symptomNote);
    }
    setActiveTab('discover');
    setTimeout(() => {
      scheduleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (Single-line Nav Links) — Zone 3 (1 Primary CTA) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-6 px-6 lg:px-10 py-4 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('discover');
          }}
          className="text-lg font-bold tracking-tight text-teal-950 whitespace-nowrap shrink-0"
        >
          ReserveSync Care
        </a>

        {/* Zone 2: Concise Single-Line Nav Links */}
        <nav
          aria-label="Patient Navigation"
          className="flex items-center gap-6 text-sm font-medium text-slate-600 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className={`hover:text-teal-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
              activeTab === 'discover'
                ? 'text-teal-900 font-semibold border-b-2 border-teal-700'
                : ''
            }`}
          >
            Find Specialists
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('discover');
              setTimeout(() => {
                scheduleSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }, 50);
            }}
            className="hover:text-teal-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Weekly Schedule
          </button>
          <button
            type="button"
            onClick={() =>
              handleOpenReceptionDirectory(
                selectedSpecialty,
                'Every clinical specialty has a dedicated reception desk with direct phone routing.'
              )
            }
            className="hover:text-teal-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
          >
            <PhoneCall className="w-3.5 h-3.5 text-teal-700" />
            <span>Reception Desks</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('portal')}
            className={`hover:text-teal-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
              activeTab === 'portal'
                ? 'text-teal-900 font-semibold border-b-2 border-teal-700'
                : ''
            }`}
          >
            Patient Portal ({myUpcomingAppointments.length})
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('discover');
              setTimeout(() => {
                scheduleSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }, 50);
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Appointment
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'discover' ? (
          <div>
            {/* 1. Patient Discovery & Triage Hero */}
            <section className="bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 lg:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                  {/* Left Column: Search, Specialty Selection, Proposition */}
                  <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <p className="text-xs font-semibold text-teal-700 tracking-normal">
                        Multi-Specialty Outpatient Care · Dedicated Department Reception Desks
                      </p>
                      <h1
                        className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15]"
                        style={{ textWrap: 'balance' }}
                      >
                        Same-week specialist care with direct department coordination.
                      </h1>
                      <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                        Book online across Orthopedics, Dental, General Medicine, and Cardiology,
                        or call each specialty’s dedicated reception desk directly when you need
                        pre-visit instructions or scheduling assistance.
                      </p>
                    </div>

                    {/* Search & Specialty Filter Bar */}
                    <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <label htmlFor="doctor-search-input" className="sr-only">
                          Search doctors by name, specialty, or symptom
                        </label>
                        <input
                          id="doctor-search-input"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search by doctor name, specialty, or symptom (e.g. heel pain, molar, cardiology)..."
                          className="w-full pl-10 pr-4 py-3 text-sm bg-white rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg">
                          {(['All', ...SPECIALTIES] as const).map((spec) => (
                            <button
                              key={spec}
                              type="button"
                              onClick={() => {
                                setSelectedSpecialty(spec);
                                if (spec !== 'All') {
                                  const match = doctors.find((d) => d.specialty === spec);
                                  if (match) setSelectedDoctorId(match.id);
                                }
                              }}
                              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                selectedSpecialty === spec
                                  ? 'bg-white text-teal-950 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {spec === 'All' ? 'All Specialties' : spec}
                            </button>
                          ))}
                        </div>

                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          Showing {filteredDoctors.length} of {doctors.length} specialists
                        </span>
                      </div>
                    </div>

                    {/* Trust Metadata Line (Zero-Pill Unboxed Text) */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
                      <span>{departments.length} Dedicated Specialty Desks</span>
                      <span aria-hidden="true">·</span>
                      <span>SMS 6-Digit Slot Protection</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenReceptionDirectory(
                            selectedSpecialty,
                            'Select any clinical specialty below to view desk hours and call directly.'
                          )
                        }
                        className="font-semibold text-teal-800 hover:text-teal-950 underline cursor-pointer"
                      >
                        View All Specialty Phone Lines
                      </button>
                    </div>
                  </div>

                  {/* Right Column: High-Impact Architectural Clinic Photography */}
                  <div className="lg:col-span-5 flex flex-col">
                    <div className="relative flex-1 min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-teal-900 via-slate-800 to-slate-900">
                      <img
                        src="/src/assets/images/clinic_hero_interior_1793867779582.jpg"
                        alt="ReserveSync Care sunlit clinical reception lounge and consultation suites"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex flex-col justify-end p-6 text-white">
                        <p className="text-xs text-teal-300 font-medium">
                          San Francisco Medical Pavilion · 4 Clinical Wings
                        </p>
                        <p className="text-base font-semibold mt-0.5">
                          Orthopedics, Dental, Internal Medicine & Cardiology
                        </p>
                        <p className="text-xs text-slate-300 mt-1 font-mono tabular-nums">
                          Mon–Fri · 08:00 AM – 06:00 PM PT · Direct Specialty Desks
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Specialist Directory Cards */}
            <section className="max-w-7xl mx-auto px-6 lg:px-10 py-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Available Clinic Specialists
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Inspect weekly availability or call each specialty’s dedicated reception desk directly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleOpenReceptionDirectory(
                      selectedSpecialty,
                      'Compare operating hours, on-duty coordinators, and direct phone extensions across all specialties.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-950 underline cursor-pointer self-start sm:self-auto"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Open Department Phone Directory ({departments.length} Desks)</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredDoctors.map((doc) => {
                  const isSelected = doc.id === activeDoctor.id;
                  const dept = departments.find(
                    (d) => d.id === doc.departmentId || d.specialty === doc.specialty
                  );
                  const routing = dept ? resolveDepartmentCallRouting(dept, staff) : null;

                  let openCount = 0;
                  DAYS_OF_WEEK.forEach((d) => {
                    ALL_CLINIC_HOURS.forEach((slot) => {
                      if (getSlotStatus(doc, d.key, slot, appointments, blockouts) === 'available') {
                        openCount += 1;
                      }
                    });
                  });

                  return (
                    <article
                      key={doc.id}
                      className={`rounded-xl bg-white border transition-colors p-6 flex flex-col justify-between ${
                        isSelected
                          ? 'border-teal-700 ring-2 ring-teal-700/15'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-start gap-4">
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-teal-950 text-teal-100 border border-slate-200 shrink-0 flex items-center justify-center">
                            {doc.avatarUrl ? (
                              <img
                                src={doc.avatarUrl}
                                alt={`${doc.name}, ${doc.specialty}`}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-base font-bold tracking-tight">
                                {getDoctorInitials(doc.name)}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-teal-700">
                              {doc.specialty} · {doc.subspecialty.split('&')[0].trim()}
                            </p>
                            <h3 className="text-base font-bold text-slate-900 truncate mt-0.5">
                              {doc.name}, {doc.credentials}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              {doc.room} · {doc.experienceYears} yrs exp
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed mt-4">
                          {doc.bio}
                        </p>

                        {dept && routing && (
                          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                            <span className="font-mono tabular-nums text-slate-700">
                              {dept.specialty} Desk · Ext. {routing.extension}
                            </span>
                            <span
                              className={`font-semibold ${
                                routing.state === 'primary_available'
                                  ? 'text-emerald-700'
                                  : routing.state === 'backup_available'
                                  ? 'text-teal-700'
                                  : routing.state === 'busy_overflow'
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {routing.statusLabel}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
                          {openCount} open slots this week
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenReceptionDirectory(
                                doc.specialty,
                                `Direct reception line for ${doc.name} (${doc.specialty}).`
                              )
                            }
                            className="px-3 py-2 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <PhoneCall className="w-3.5 h-3.5 text-teal-700" />
                            <span>Call {doc.specialty} Desk</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectDoctorAndScroll(doc.id)}
                            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-teal-700 text-white hover:bg-teal-800'
                                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                            }`}
                          >
                            <span>{isSelected ? 'Viewing Schedule' : 'View Weekly Slots'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* 2. Smart Booking & OTP Flow: Weekly Calendar Grid */}
            <section
              ref={scheduleSectionRef}
              id="weekly-schedule"
              className="max-w-7xl mx-auto px-6 lg:px-10 pb-24 pt-4"
            >
              <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                {/* Schedule Header */}
                <div className="p-6 bg-slate-50 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-teal-700 font-semibold">
                      <Calendar className="w-4 h-4" />
                      <span>Interactive Weekly Availability · Week of Nov 9 – Nov 13, 2026</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-xl font-bold text-slate-900">
                        {activeDoctor.name} ({activeDoctor.specialty})
                      </h2>
                      {activeDoctorDesk && (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenReceptionDirectory(
                              activeDoctor.specialty,
                              `Speak with the ${activeDoctor.specialty} reception desk about ${activeDoctor.name}’s schedule.`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-teal-900 bg-white hover:bg-teal-50 border border-teal-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-teal-700" />
                          <span>
                            Call {activeDoctor.specialty} Desk · Ext. {activeDoctorDesk.extension}
                          </span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {activeDoctor.room} · Click any green available time slot to open the SMS OTP booking modal.
                    </p>
                  </div>

                  {/* Doctor Switcher Segmented Control */}
                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/75 rounded-lg">
                    {doctors.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedDoctorId(doc.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          doc.id === activeDoctor.id
                            ? 'bg-white text-teal-950 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {doc.name} · {doc.specialty}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Legend Bar */}
                <div className="px-6 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-6">
                    <span className="inline-flex items-center gap-2">
                      <span className="w-3 h-3 rounded-xs bg-emerald-100 border border-emerald-500 inline-block" />
                      <span>Available Slot (Click to Book)</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="w-3 h-3 rounded-xs bg-slate-100 border border-slate-300 inline-block" />
                      <span>Reserved / Patient Booked</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="w-3 h-3 rounded-xs bg-slate-200/70 border border-slate-300 inline-block" />
                      <span>Clinic Blockout / Off-Shift</span>
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    All times displayed in Pacific Time (PT)
                  </span>
                </div>

                {/* 5-Day Column Schedule Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                  {DAYS_OF_WEEK.map((dayObj) => {
                    const shift = activeDoctor.weeklySchedule[dayObj.key];
                    return (
                      <div key={dayObj.key} className="p-4 flex flex-col">
                        <div className="pb-3 mb-3 border-b border-slate-100">
                          <p className="text-xs font-bold text-slate-900">{dayObj.label}</p>
                          <p className="text-xs font-mono tabular-nums text-slate-500">
                            {dayObj.shortDate} ·{' '}
                            {shift.active
                              ? `${shift.startHour}:00–${shift.endHour}:00`
                              : 'Off Duty'}
                          </p>
                        </div>

                        <div className="space-y-2 flex-1">
                          {ALL_CLINIC_HOURS.map((slot) => {
                            const status = getSlotStatus(
                              activeDoctor,
                              dayObj.key,
                              slot,
                              appointments,
                              blockouts
                            );

                            if (status === 'available') {
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() =>
                                    setBookingSlot({
                                      doctor: activeDoctor,
                                      day: dayObj.key,
                                      timeSlot: slot,
                                    })
                                  }
                                  aria-label={`Book ${activeDoctor.name} on ${dayObj.label} at ${formatDisplayTime(slot)}`}
                                  className="w-full px-3 py-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-950 hover:text-white border border-emerald-300 hover:border-emerald-700 transition-colors flex items-center justify-between text-xs font-mono tabular-nums font-semibold cursor-pointer group"
                                >
                                  <span>{formatDisplayTime(slot)}</span>
                                  <span className="text-[11px] font-sans font-semibold text-emerald-700 group-hover:text-emerald-100">
                                    Available
                                  </span>
                                </button>
                              );
                            }

                            if (status === 'booked') {
                              return (
                                <div
                                  key={slot}
                                  className="w-full px-3 py-2.5 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 flex items-center justify-between text-xs font-mono tabular-nums select-none"
                                >
                                  <span className="line-through">{formatDisplayTime(slot)}</span>
                                  <span className="text-[11px] font-sans">Booked</span>
                                </div>
                              );
                            }

                            if (status === 'blocked') {
                              return (
                                <div
                                  key={slot}
                                  className="w-full px-3 py-2.5 rounded-lg bg-slate-200/75 text-slate-500 border border-slate-300 flex items-center justify-between text-xs font-mono tabular-nums select-none"
                                  title="Doctor unavailable due to schedule override"
                                >
                                  <span className="line-through">{formatDisplayTime(slot)}</span>
                                  <span className="text-[11px] font-sans font-medium text-slate-600">
                                    Unavailable
                                  </span>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={slot}
                                className="w-full px-3 py-2.5 rounded-lg bg-slate-50/60 text-slate-300 border border-slate-100 flex items-center justify-between text-xs font-mono tabular-nums select-none"
                              >
                                <span>{formatDisplayTime(slot)}</span>
                                <span className="text-[11px] font-sans">Off Shift</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* 3. Patient Portal: Upcoming Appointments & Cancellation Modal */
          <section className="max-w-5xl mx-auto px-6 lg:px-10 py-10 pb-24 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
                  <UserCheck className="w-4 h-4" />
                  <span>Authenticated Patient Session · Maya Lin (+1 415-890-4312)</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  Upcoming Appointments
                </h1>
                <p className="text-xs text-slate-600 mt-1">
                  Manage your confirmed visits, call the assigned specialty reception desk, or cancel to release your slot.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleOpenReceptionDirectory(
                      'All',
                      'Call any specialty reception desk for rescheduling, insurance verification, or arrival help.'
                    )
                  }
                  className="px-3.5 py-2.5 text-xs font-semibold text-teal-900 bg-white hover:bg-teal-50 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-teal-700" />
                  <span>Reception Desks</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('discover')}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + Book Another Visit
                </button>
              </div>
            </div>

            {myUpcomingAppointments.length === 0 ? (
              <div className="rounded-xl bg-white border border-slate-200 p-10 text-center space-y-4">
                <Calendar className="w-8 h-8 text-slate-400 mx-auto" />
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900">
                    No Upcoming Appointments Scheduled
                  </h2>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    You have no active appointments on file. Browse our specialist schedule to book a new consultation time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('discover')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
                >
                  Browse Specialist Availability
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {myUpcomingAppointments.map((apt) => (
                  <article
                    key={apt.id}
                    className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirmed Visit
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">Ref {apt.referenceCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{apt.specialty}</span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-900">
                        {apt.doctorName}
                      </h2>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-teal-700" />
                          {apt.dateLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-teal-700" />
                          {formatDisplayTime(apt.timeSlot)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-sans">
                          <MapPin className="w-3.5 h-3.5 text-teal-700" />
                          {apt.room}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 pt-1">
                        <span className="font-semibold text-slate-700">Triage Note:</span>{' '}
                        {apt.symptoms}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenReceptionDirectory(
                            apt.specialty,
                            `Direct support for Ref ${apt.referenceCode} with ${apt.doctorName} (${apt.dateLabel}).`
                          )
                        }
                        className="px-3.5 py-2.5 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-teal-700" />
                        <span>Call {apt.specialty} Desk</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAppointmentToCancel(apt)}
                        className="px-4 py-2.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Cancel Appointment
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {myCancelledAppointments.length > 0 && (
              <div className="pt-6 border-t border-slate-200 space-y-3">
                <h3 className="text-xs font-semibold text-slate-500">
                  Recently Cancelled Visits (Slots Released)
                </h3>
                <div className="space-y-2">
                  {myCancelledAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="px-4 py-3 rounded-lg bg-slate-100 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
                    >
                      <div>
                        <span className="line-through font-medium text-slate-700">
                          {apt.doctorName} ({apt.specialty})
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono">
                          {apt.dateLabel} at {formatDisplayTime(apt.timeSlot)}
                        </span>
                      </div>
                      <span className="font-mono text-red-700">Cancelled · Slot Freed</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Quiet Patient Footer (Zero links to Admin Portal) */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 lg:px-10 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-teal-700" />
            <span className="font-semibold text-slate-800">ReserveSync Care</span>
            <span aria-hidden="true">·</span>
            <span>HIPAA-Compliant Patient Scheduling Portal</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span>24/7 Central Triage: (415) 890-0100</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleOpenReceptionDirectory('All')}
              className="font-semibold text-teal-800 hover:text-teal-950 underline cursor-pointer"
            >
              Specialty Reception Directory
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Real-Time AI Triage Agent Widget (Bottom Right) */}
      <TriageChatbot
        doctors={doctors}
        appointments={appointments}
        blockouts={blockouts}
        departments={departments}
        staff={staff}
        onSelectRecommendation={(specialty, doctorId, symptomNote) =>
          handleSelectDoctorAndScroll(doctorId, specialty, symptomNote)
        }
        onQuickBookSlot={(doctor, day, timeSlot, symptomNote) => {
          setSelectedDoctorId(doctor.id);
          setSelectedSpecialty(doctor.specialty);
          if (symptomNote) setTriageSymptomPrefill(symptomNote);
          setBookingSlot({ doctor, day, timeSlot });
        }}
        onCallSpecialtyDesk={(specialty, contextNote) =>
          handleOpenReceptionDirectory(specialty, contextNote)
        }
      />

      {/* Smart Booking & 6-Digit OTP Modal */}
      {bookingSlot && (
        <BookingModal
          doctor={bookingSlot.doctor}
          day={bookingSlot.day}
          timeSlot={bookingSlot.timeSlot}
          departmentDesk={departments.find(
            (d) =>
              d.id === bookingSlot.doctor.departmentId ||
              d.specialty === bookingSlot.doctor.specialty
          )}
          initialSymptoms={triageSymptomPrefill}
          onClose={() => setBookingSlot(null)}
          onOpenReceptionDirectory={(specialty, contextNote) =>
            handleOpenReceptionDirectory(specialty, contextNote)
          }
          onConfirmBooking={onBookAppointment}
          onNavigateToPortal={() => setActiveTab('portal')}
        />
      )}

      {/* Department Phone Directory Modal */}
      {receptionModal && (
        <ReceptionDirectoryModal
          departments={departments}
          staff={staff}
          initialSpecialty={receptionModal.specialty}
          contextNote={receptionModal.contextNote}
          onClose={() => setReceptionModal(null)}
        />
      )}

      {/* Cancel Appointment Confirmation Modal */}
      {appointmentToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="cancel-modal-title" className="text-base font-bold text-slate-900">
                    Cancel Appointment?
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Ref {appointmentToCancel.referenceCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAppointmentToCancel(null)}
                aria-label="Close cancellation dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              Are you sure? This frees up the slot for others and removes your reservation with{' '}
              <span className="font-semibold text-slate-900">
                {appointmentToCancel.doctorName}
              </span>{' '}
              on{' '}
              <span className="font-mono font-semibold text-slate-900">
                {appointmentToCancel.dateLabel} at {formatDisplayTime(appointmentToCancel.timeSlot)}
              </span>
              .
            </p>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAppointmentToCancel(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Keep Appointment
              </button>
              <button
                type="button"
                onClick={() => {
                  onCancelAppointment(appointmentToCancel.id);
                  setAppointmentToCancel(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Yes, Cancel Appointment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

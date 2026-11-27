import React, { useEffect, useState } from 'react';
import {
  PhoneCall,
  Headphones,
  Clock,
  Moon,
  MapPin,
  Copy,
  Check,
  Search,
  X,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import {
  CENTRAL_TRIAGE_PHONE,
  DepartmentDesk,
  SPECIALTIES,
  Specialty,
  StaffMember,
  normalizeDialHref,
  resolveDepartmentCallRouting,
} from '../logic/schedulerEngine';

interface ReceptionDirectoryModalProps {
  departments: DepartmentDesk[];
  staff: StaffMember[];
  initialSpecialty: 'All' | Specialty;
  contextNote?: string;
  onClose: () => void;
}

export const ReceptionDirectoryModal: React.FC<ReceptionDirectoryModalProps> = ({
  departments,
  staff,
  initialSpecialty,
  contextNote,
  onClose,
}) => {
  const [selectedSpecialty, setSelectedSpecialty] = useState<'All' | Specialty>(initialSpecialty);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedSpecialty(initialSpecialty);
  }, [initialSpecialty]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCopyNumber = async (id: string, phone: string, extension?: string) => {
    const textToCopy = extension ? `${phone} (Ext. ${extension})` : phone;
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      // Clipboard API may be unavailable in restricted contexts; still provide confirmation feedback.
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const filteredDepartments = departments.filter((dept) => {
    const matchesSpec =
      selectedSpecialty === 'All' || dept.specialty === selectedSpecialty;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesSpec;

    const deptStaff = staff.filter(
      (s) =>
        s.role === 'Receptionist' &&
        (s.departmentId === dept.id || s.specialty === dept.specialty)
    );
    const staffMatch = deptStaff.some(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.extension && r.extension.toLowerCase().includes(q))
    );

    return (
      matchesSpec &&
      (dept.departmentName.toLowerCase().includes(q) ||
        dept.specialty.toLowerCase().includes(q) ||
        dept.wingLocation.toLowerCase().includes(q) ||
        dept.mainPhone.toLowerCase().includes(q) ||
        dept.extension.toLowerCase().includes(q) ||
        staffMatch)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reception-directory-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[88vh] rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div>
            <p className="text-xs font-semibold text-teal-700">
              Direct Specialty Reception Directory · Dedicated Department Desks
            </p>
            <h2
              id="reception-directory-title"
              className="text-lg font-bold text-slate-900 mt-0.5"
            >
              Call a Specialty Receptionist
            </h2>
            {contextNote && (
              <p className="text-xs text-slate-600 mt-1">{contextNote}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reception directory"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Specialty Filter Strip */}
        <div className="px-6 py-3.5 bg-white border-b border-slate-200 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="reception-directory-search" className="sr-only">
              Search specialty desks, wing locations, receptionists, or extensions
            </label>
            <input
              id="reception-directory-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by specialty, wing, receptionist name, or extension (e.g. Orthopedics, 2100)..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 rounded-lg border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
              {(['All', ...SPECIALTIES] as const).map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => setSelectedSpecialty(spec)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedSpecialty === spec
                      ? 'bg-white text-teal-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {spec === 'All' ? `All Desks (${departments.length})` : spec}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              Showing {filteredDepartments.length} specialty desk{filteredDepartments.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Department Desk Cards List */}
        <div className="p-6 overflow-y-auto space-y-4 bg-slate-50/70 flex-1">
          {filteredDepartments.length === 0 ? (
            <div className="rounded-xl bg-white border border-slate-200 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-900">
                No matching specialty reception desks
              </p>
              <p className="text-xs text-slate-500">
                Try clearing your search filter or select All Desks to view every clinical department line.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSpecialty('All');
                }}
                className="mt-2 px-3.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
              >
                Show All Desks
              </button>
            </div>
          ) : (
            filteredDepartments.map((dept) => {
              const routing = resolveDepartmentCallRouting(dept, staff);
              const isCopied = copiedId === dept.id;

              const statusStyles =
                routing.state === 'primary_available'
                  ? {
                      text: 'text-emerald-800',
                      bg: 'bg-emerald-50 border-emerald-200',
                      Icon: PhoneCall,
                    }
                  : routing.state === 'backup_available'
                  ? {
                      text: 'text-teal-800',
                      bg: 'bg-teal-50 border-teal-200',
                      Icon: Headphones,
                    }
                  : routing.state === 'busy_overflow'
                  ? {
                      text: 'text-amber-800',
                      bg: 'bg-amber-50 border-amber-200',
                      Icon: Clock,
                    }
                  : {
                      text: 'text-slate-700',
                      bg: 'bg-slate-100 border-slate-300',
                      Icon: Moon,
                    };

              const StatusIcon = statusStyles.Icon;

              return (
                <article
                  key={dept.id}
                  data-specialty={dept.specialty}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-4"
                >
                  {/* Top Row: Department Name + Live Routing Status */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-teal-800">{dept.specialty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {dept.wingLocation}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {dept.departmentName}
                      </h3>
                      <p className="text-xs font-mono tabular-nums text-slate-600 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {dept.deskHoursLabel}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-sans text-slate-500">{dept.averageWaitLabel}</span>
                      </p>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold shrink-0 ${statusStyles.bg} ${statusStyles.text}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{routing.statusLabel}</span>
                    </div>
                  </div>

                  {/* Routing Details & On-Duty Coordinator */}
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-900 font-semibold">
                        <UserCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        {routing.activeCoordinator ? (
                          <span>
                            On-Duty Lead: {routing.activeCoordinator.name}{' '}
                            <span className="font-normal text-slate-500">
                              ({routing.activeCoordinator.isPrimaryDesk ? 'Primary Desk' : 'Backup Desk'})
                            </span>
                          </span>
                        ) : (
                          <span>Routing to 24/7 Central Nurse Triage Desk</span>
                        )}
                      </div>
                      <p className="text-slate-600">{routing.detailMessage}</p>
                    </div>

                    <div className="text-left sm:text-right font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                      <p>
                        {routing.availableCount} available · {routing.onCallCount} on call
                      </p>
                      <p>{routing.totalReceptionists} assigned staff</p>
                    </div>
                  </div>

                  {/* Direct Phone & Explicit Call Actions */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">
                        Direct Department Line
                      </p>
                      <div className="flex items-baseline gap-2.5 mt-0.5">
                        <span className="text-base font-bold font-mono tabular-nums text-slate-950">
                          {routing.dialPhone}
                        </span>
                        <span className="text-xs font-mono tabular-nums font-semibold text-teal-800">
                          Ext. {routing.extension}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyNumber(dept.id, routing.dialPhone, routing.extension)
                        }
                        className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span className="text-emerald-800">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            <span>Copy Number</span>
                          </>
                        )}
                      </button>

                      <a
                        href={routing.dialHref}
                        className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Call {dept.specialty} Desk</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Footer: 24/7 Central Triage Line */}
        <div className="px-6 py-3.5 bg-slate-950 text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
            <span>
              After-hours or unsure which specialty? Call 24/7 Central Triage:{' '}
              <span className="font-mono tabular-nums font-semibold text-white">
                {CENTRAL_TRIAGE_PHONE}
              </span>
            </span>
          </div>
          <a
            href={normalizeDialHref(CENTRAL_TRIAGE_PHONE)}
            className="text-teal-300 hover:text-white font-semibold underline whitespace-nowrap shrink-0"
          >
            Dial Central Triage →
          </a>
        </div>
      </div>
    </div>
  );
};

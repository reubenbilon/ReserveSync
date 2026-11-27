import React, { useState } from 'react';
import {
  PhoneCall,
  Headphones,
  Clock,
  Moon,
  Search,
  Edit3,
  Check,
  X,
  UserPlus,
  MapPin,
} from 'lucide-react';
import {
  DepartmentDesk,
  DeskStatus,
  SPECIALTIES,
  Specialty,
  StaffMember,
  resolveDepartmentCallRouting,
} from '../logic/schedulerEngine';

interface ReceptionDesksViewProps {
  departments: DepartmentDesk[];
  staff: StaffMember[];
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
  onQuickAddReceptionist: (specialty: Specialty) => void;
}

const DESK_STATUS_OPTIONS: DeskStatus[] = ['Available', 'On Call', 'Off Shift'];

export const ReceptionDesksView: React.FC<ReceptionDesksViewProps> = ({
  departments,
  staff,
  onUpdateDepartmentDesk,
  onUpdateStaffDeskStatus,
  onQuickAddReceptionist,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSpecialty, setFilterSpecialty] = useState<'All' | Specialty>('All');

  // Inline desk editor state
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [editPhone, setEditPhone] = useState('');
  const [editExtension, setEditExtension] = useState('');
  const [editWing, setEditWing] = useState('');
  const [editHours, setEditHours] = useState('');
  const [editAccepting, setEditAccepting] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);
  const [savedDeptToast, setSavedDeptToast] = useState<string | null>(null);

  const allReceptionists = staff.filter((s) => s.role === 'Receptionist');
  const availableReceptionists = allReceptionists.filter(
    (r) => r.deskStatus === 'Available'
  ).length;
  const onCallReceptionists = allReceptionists.filter(
    (r) => r.deskStatus === 'On Call'
  ).length;

  const activeDesksCount = departments.filter((dept) => {
    const routing = resolveDepartmentCallRouting(dept, staff);
    return routing.state !== 'after_hours';
  }).length;

  const startEditingDesk = (dept: DepartmentDesk) => {
    setEditingDeptId(dept.id);
    setEditPhone(dept.mainPhone);
    setEditExtension(dept.extension);
    setEditWing(dept.wingLocation);
    setEditHours(dept.deskHoursLabel);
    setEditAccepting(dept.acceptingCalls);
    setEditError(null);
    setSavedDeptToast(null);
  };

  const handleSaveDesk = (e: React.FormEvent, deptId: string) => {
    e.preventDefault();
    const res = onUpdateDepartmentDesk(deptId, {
      mainPhone: editPhone,
      extension: editExtension,
      wingLocation: editWing,
      deskHoursLabel: editHours,
      acceptingCalls: editAccepting,
    });
    if (res.error) {
      setEditError(res.error);
      return;
    }
    setEditError(null);
    setEditingDeptId(null);
    setSavedDeptToast(deptId);
    window.setTimeout(() => {
      setSavedDeptToast((prev) => (prev === deptId ? null : prev));
    }, 3000);
  };

  const filteredDepartments = departments.filter((dept) => {
    const matchesSpec = filterSpecialty === 'All' || dept.specialty === filterSpecialty;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesSpec;
    const deptStaff = allReceptionists.filter(
      (r) => r.departmentId === dept.id || r.specialty === dept.specialty
    );
    return (
      matchesSpec &&
      (dept.departmentName.toLowerCase().includes(q) ||
        dept.specialty.toLowerCase().includes(q) ||
        dept.wingLocation.toLowerCase().includes(q) ||
        dept.mainPhone.toLowerCase().includes(q) ||
        dept.extension.toLowerCase().includes(q) ||
        deptStaff.some(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            (r.extension && r.extension.toLowerCase().includes(q))
        ))
    );
  });

  return (
    <div className="space-y-6">
      {/* Operational KPIs for Multi-Specialty Reception */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Active Specialty Desks</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {activeDesksCount} / {departments.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Dedicated department phone queues
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Receptionists Available</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {availableReceptionists}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Ready to answer direct calls
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Coordinators On Call</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {onCallReceptionists}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Assisting active patient inquiries
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Total Assigned Receptionists</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {allReceptionists.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Partitioned across {departments.length} specialties
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="admin-desk-search" className="sr-only">
            Filter department desks or receptionists
          </label>
          <input
            id="admin-desk-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by specialty, receptionist name, wing, or extension..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 rounded-lg border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          {(['All', ...SPECIALTIES] as const).map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() => setFilterSpecialty(spec)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterSpecialty === spec
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {spec === 'All' ? 'All Specialties' : spec}
            </button>
          ))}
        </div>
      </div>

      {/* Department Desk Control Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {filteredDepartments.map((dept) => {
          const routing = resolveDepartmentCallRouting(dept, staff);
          const deptReceptionists = allReceptionists.filter(
            (r) => r.departmentId === dept.id || r.specialty === dept.specialty
          );
          const isEditing = editingDeptId === dept.id;

          const routingBadge =
            routing.state === 'primary_available'
              ? {
                  cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                  Icon: PhoneCall,
                }
              : routing.state === 'backup_available'
              ? {
                  cls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                  Icon: Headphones,
                }
              : routing.state === 'busy_overflow'
              ? {
                  cls: 'bg-amber-50 text-amber-800 border-amber-200',
                  Icon: Clock,
                }
              : {
                  cls: 'bg-slate-100 text-slate-700 border-slate-300',
                  Icon: Moon,
                };

          const RoutingIcon = routingBadge.Icon;

          return (
            <section
              key={dept.id}
              data-admin-desk={dept.specialty}
              className="rounded-xl bg-white border border-slate-200 overflow-hidden flex flex-col"
            >
              {/* Desk Header */}
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-indigo-700">
                    <span>{dept.specialty.toUpperCase()}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-500 font-normal inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {dept.wingLocation}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 truncate">
                    {dept.departmentName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-mono tabular-nums text-slate-600">
                    <span className="font-semibold text-slate-800 whitespace-nowrap">
                      {dept.mainPhone} · Ext. {dept.extension}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="whitespace-nowrap">{dept.deskHoursLabel}</span>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold shrink-0 ${routingBadge.cls}`}
                >
                  <RoutingIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{routing.shortStatus}</span>
                </span>
              </div>

              {/* Live Computed Routing Summary */}
              <div className="px-5 py-3 bg-white border-b border-slate-200 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">
                    Live Call Target:{' '}
                    <span className="text-indigo-700">
                      {routing.activeCoordinator
                        ? `${routing.activeCoordinator.name} (Ext. ${routing.extension})`
                        : `Central Triage Overflow (Ext. ${routing.extension})`}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{routing.detailMessage}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {savedDeptToast === dept.id && (
                    <span className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Saved
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => (isEditing ? setEditingDeptId(null) : startEditingDesk(dept))}
                    className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{isEditing ? 'Close Editor' : 'Edit Desk'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAddReceptionist(dept.specialty)}
                    className="px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Add Staff</span>
                  </button>
                </div>
              </div>

              {/* Inline Desk Settings Editor */}
              {isEditing && (
                <form
                  onSubmit={(e) => handleSaveDesk(e, dept.id)}
                  className="p-5 bg-slate-50 border-b border-slate-200 space-y-3 text-xs"
                >
                  {editError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800"
                    >
                      {editError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`edit-phone-${dept.id}`}
                        className="block font-semibold text-slate-700 mb-1"
                      >
                        Direct Hotline
                      </label>
                      <input
                        id={`edit-phone-${dept.id}`}
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`edit-ext-${dept.id}`}
                        className="block font-semibold text-slate-700 mb-1"
                      >
                        Extension
                      </label>
                      <input
                        id={`edit-ext-${dept.id}`}
                        type="text"
                        value={editExtension}
                        onChange={(e) => setEditExtension(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={`edit-wing-${dept.id}`}
                        className="block font-semibold text-slate-700 mb-1"
                      >
                        Wing / Desk Location
                      </label>
                      <input
                        id={`edit-wing-${dept.id}`}
                        type="text"
                        value={editWing}
                        onChange={(e) => setEditWing(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`edit-hours-${dept.id}`}
                        className="block font-semibold text-slate-700 mb-1"
                      >
                        Desk Operating Hours
                      </label>
                      <input
                        id={`edit-hours-${dept.id}`}
                        type="text"
                        value={editHours}
                        onChange={(e) => setEditHours(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={editAccepting}
                        onChange={(e) => setEditAccepting(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                      />
                      <span>Desk Open & Accepting Calls (uncheck for After-Hours Overflow)</span>
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingDeptId(null)}
                        className="px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
                      >
                        Save Desk Settings
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Assigned Specialty Receptionists Roster */}
              <div className="divide-y divide-slate-200 flex-1">
                {deptReceptionists.length === 0 ? (
                  <div className="p-5 text-xs text-slate-500">
                    No receptionists assigned to {dept.specialty}. Calls currently route to Central Triage.
                  </div>
                ) : (
                  deptReceptionists.map((rec) => {
                    const currentStatus = rec.deskStatus ?? 'Off Shift';
                    return (
                      <div
                        key={rec.id}
                        className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {rec.name}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              {rec.isPrimaryDesk ? 'Primary Desk' : 'Backup Desk'}
                            </span>
                            {rec.status === 'Pending Invite' && (
                              <span className="text-[10px] font-mono font-semibold text-amber-700">
                                (Pending Invite)
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono tabular-nums text-slate-500">
                            Ext. {rec.extension || dept.extension} · {rec.email}
                          </p>
                        </div>

                        {/* Live 3-State Shift Status Toggle */}
                        <div
                          role="group"
                          aria-label={`Shift status for ${rec.name}`}
                          className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200 shrink-0 self-start sm:self-auto"
                        >
                          {DESK_STATUS_OPTIONS.map((statusOption) => {
                            const active = currentStatus === statusOption;
                            const activeStyle =
                              statusOption === 'Available'
                                ? 'bg-emerald-600 text-white'
                                : statusOption === 'On Call'
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-700 text-white';

                            return (
                              <button
                                key={statusOption}
                                type="button"
                                onClick={() => onUpdateStaffDeskStatus(rec.id, statusOption)}
                                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                                  active
                                    ? activeStyle
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {statusOption}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

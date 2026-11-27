import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  INITIAL_APPOINTMENTS,
  INITIAL_BLOCKOUTS,
  INITIAL_STAFF,
  generateTimeSlotsForShift,
  getSlotStatus,
  validateBookingInput,
  validateOtpCode,
  createAppointment,
  cancelAppointmentById,
  updateDoctorShift,
  createBlockoutOverride,
  removeBlockoutOverride,
  evaluateTriageSymptom,
  inviteStaffMember,
  resolveDepartmentCallRouting,
  updateDepartmentDesk,
  updateStaffDeskStatus,
} from './schedulerEngine';

test('generateTimeSlotsForShift generates exact hourly intervals for shift', () => {
  const slots = generateTimeSlotsForShift({ startHour: 10, endHour: 14, active: true });
  assert.deepEqual(slots, ['10:00', '11:00', '12:00', '13:00']);

  const inactive = generateTimeSlotsForShift({ startHour: 9, endHour: 17, active: false });
  assert.deepEqual(inactive, []);
});

test('getSlotStatus identifies booked, blocked, available, and off-shift slots', () => {
  const orthoDoc = INITIAL_DOCTORS[0]; // Dr. Kenji Tanaka
  const dentalDoc = INITIAL_DOCTORS[1]; // Dr. Elena Fischer

  assert.equal(
    getSlotStatus(orthoDoc, 'Mon', '09:00', INITIAL_APPOINTMENTS, INITIAL_BLOCKOUTS),
    'booked'
  );
  assert.equal(
    getSlotStatus(orthoDoc, 'Mon', '10:00', INITIAL_APPOINTMENTS, INITIAL_BLOCKOUTS),
    'available'
  );
  assert.equal(
    getSlotStatus(dentalDoc, 'Mon', '14:00', INITIAL_APPOINTMENTS, INITIAL_BLOCKOUTS),
    'blocked'
  );
  assert.equal(
    getSlotStatus(orthoDoc, 'Fri', '16:00', INITIAL_APPOINTMENTS, INITIAL_BLOCKOUTS),
    'off-shift'
  );
});

test('validateBookingInput and validateOtpCode enforce input rules', () => {
  assert.equal(
    validateBookingInput({ patientName: '', symptoms: 'Heel pain', patientPhone: '4158904312' }).valid,
    false
  );
  assert.equal(
    validateBookingInput({ patientName: 'Alex Rivera', symptoms: 'Sharp heel pain', patientPhone: '415-890-4312' }).valid,
    true
  );
  assert.equal(validateOtpCode('12345').valid, false);
  assert.equal(validateOtpCode('482910').valid, true);
});

test('createAppointment and cancelAppointmentById transition slot availability', () => {
  const orthoDoc = INITIAL_DOCTORS[0];
  const { appointments, created } = createAppointment(INITIAL_APPOINTMENTS, {
    doctor: orthoDoc,
    day: 'Tue',
    timeSlot: '10:00',
    patientName: 'Jordan Lee',
    patientPhone: '415-222-3344',
    symptoms: 'Right ankle instability',
  });

  assert.equal(
    getSlotStatus(orthoDoc, 'Tue', '10:00', appointments, INITIAL_BLOCKOUTS),
    'booked'
  );

  const afterCancel = cancelAppointmentById(appointments, created.id);
  assert.equal(
    getSlotStatus(orthoDoc, 'Tue', '10:00', afterCancel, INITIAL_BLOCKOUTS),
    'available'
  );
});

test('updateDoctorShift modifies doctor working hours and off-shift boundaries', () => {
  const { doctors, error } = updateDoctorShift(INITIAL_DOCTORS, 'doc-ortho-1', 'Mon', 10, 14, true);
  assert.equal(error, undefined);
  const updatedOrtho = doctors.find((d) => d.id === 'doc-ortho-1')!;
  assert.equal(updatedOrtho.weeklySchedule.Mon.startHour, 10);
  assert.equal(updatedOrtho.weeklySchedule.Mon.endHour, 14);
  assert.equal(
    getSlotStatus(updatedOrtho, 'Mon', '15:00', INITIAL_APPOINTMENTS, INITIAL_BLOCKOUTS),
    'off-shift'
  );
});

test('createBlockoutOverride blocks out doctor time slots and removeBlockoutOverride unblocks them', () => {
  const orthoDoc = INITIAL_DOCTORS[0];
  const { blockouts, error } = createBlockoutOverride(INITIAL_BLOCKOUTS, {
    doctorId: orthoDoc.id,
    day: 'Mon',
    startSlot: '13:00',
    endSlot: '15:00',
    reason: 'Emergency Surgery Call',
  });
  assert.equal(error, undefined);
  assert.equal(
    getSlotStatus(orthoDoc, 'Mon', '13:00', INITIAL_APPOINTMENTS, blockouts),
    'blocked'
  );
  assert.equal(
    getSlotStatus(orthoDoc, 'Mon', '14:00', INITIAL_APPOINTMENTS, blockouts),
    'blocked'
  );

  const createdBlockoutId = blockouts[0].id;
  const afterUnblock = removeBlockoutOverride(blockouts, createdBlockoutId);
  assert.equal(
    getSlotStatus(orthoDoc, 'Mon', '13:00', INITIAL_APPOINTMENTS, afterUnblock),
    'available'
  );
});

test('evaluateTriageSymptom routes heel, tooth, and heart symptoms to the right specialty', () => {
  const heel = evaluateTriageSymptom('I have a sharp pain in my heel');
  assert.equal(heel.recommendedSpecialty, 'Orthopedics');
  assert.equal(heel.recommendedDoctorId, 'doc-ortho-1');

  const tooth = evaluateTriageSymptom('My upper molar tooth hurts');
  assert.equal(tooth.recommendedSpecialty, 'Dental');

  const cardio = evaluateTriageSymptom('Mild heart palpitations and high blood pressure');
  assert.equal(cardio.recommendedSpecialty, 'Cardiology');
  assert.equal(cardio.recommendedDoctorId, 'doc-cardio-1');
});

test('resolveDepartmentCallRouting handles primary -> backup -> queue -> central triage failover', () => {
  const orthoDept = INITIAL_DEPARTMENTS.find((d) => d.id === 'dept-ortho')!;

  // 1. Primary (Hannah Abbott) is Available
  const initialRouting = resolveDepartmentCallRouting(orthoDept, INITIAL_STAFF);
  assert.equal(initialRouting.state, 'primary_available');
  assert.equal(initialRouting.activeCoordinator?.name, 'Hannah Abbott');
  assert.equal(initialRouting.dialHref, 'tel:+14158902100');

  // 2. Primary goes Off Shift -> automatically promotes Backup (Devon Brooks)
  const staffAfterPrimaryOff = updateStaffDeskStatus(INITIAL_STAFF, 'rec-ortho-1', 'Off Shift');
  const backupRouting = resolveDepartmentCallRouting(orthoDept, staffAfterPrimaryOff);
  assert.equal(backupRouting.state, 'backup_available');
  assert.equal(backupRouting.activeCoordinator?.name, 'Devon Brooks');

  // 3. Backup switches to On Call -> High Call Volume Queue Active
  const staffAllBusy = updateStaffDeskStatus(staffAfterPrimaryOff, 'rec-ortho-2', 'On Call');
  const busyRouting = resolveDepartmentCallRouting(orthoDept, staffAllBusy);
  assert.equal(busyRouting.state, 'busy_overflow');
  assert.equal(busyRouting.onCallCount, 1);

  // 4. All Ortho receptionists Off Shift -> routes to Central Triage Overflow
  const staffAllOff = updateStaffDeskStatus(staffAfterPrimaryOff, 'rec-ortho-2', 'Off Shift');
  const overflowRouting = resolveDepartmentCallRouting(orthoDept, staffAllOff);
  assert.equal(overflowRouting.state, 'after_hours');
  assert.equal(overflowRouting.extension, '0100');
  assert.equal(overflowRouting.dialHref, 'tel:+14158900100');
});

test('updateDepartmentDesk validates phone/extension and updates hotline cleanly', () => {
  const badPhone = updateDepartmentDesk(INITIAL_DEPARTMENTS, 'dept-ortho', { mainPhone: '123' });
  assert.ok(badPhone.error);

  const ok = updateDepartmentDesk(INITIAL_DEPARTMENTS, 'dept-ortho', {
    mainPhone: '+1 (415) 890-2199',
    extension: '2199',
    deskHoursLabel: 'Mon–Sat · 08:00 AM – 06:00 PM PT',
  });
  assert.equal(ok.error, undefined);
  const updated = ok.departments.find((d) => d.id === 'dept-ortho')!;
  assert.equal(updated.mainPhone, '+1 (415) 890-2199');
  assert.equal(updated.dialablePhone, '+14158902199');
  assert.equal(updated.extension, '2199');
});

test('inviteStaffMember validates email and binds receptionist to target specialty department', () => {
  const invalid = inviteStaffMember(INITIAL_STAFF, 'not-an-email', 'Receptionist');
  assert.ok(invalid.error);

  const valid = inviteStaffMember(INITIAL_STAFF, 's.connor@reservesync.clinic', 'Receptionist', {
    specialty: 'Cardiology',
    extension: '2409',
  });
  assert.equal(valid.error, undefined);
  assert.equal(valid.created?.status, 'Pending Invite');
  assert.equal(valid.created?.specialty, 'Cardiology');
  assert.equal(valid.created?.departmentId, 'dept-cardio');
  assert.equal(valid.created?.extension, '2409');
  assert.equal(valid.created?.deskStatus, 'Available');
  assert.equal(valid.staff.length, INITIAL_STAFF.length + 1);
});

import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Phone,
  PhoneCall,
  ShieldCheck,
  User,
  X,
  AlertCircle,
  Calendar,
  Clock,
} from 'lucide-react';
import {
  Doctor,
  DayOfWeek,
  DepartmentDesk,
  Specialty,
  DAYS_OF_WEEK,
  formatDisplayTime,
  validateBookingInput,
  validateOtpCode,
} from '../logic/schedulerEngine';

interface BookingModalProps {
  doctor: Doctor;
  day: DayOfWeek;
  timeSlot: string;
  departmentDesk?: DepartmentDesk;
  initialSymptoms?: string;
  onClose: () => void;
  onOpenReceptionDirectory: (specialty: Specialty, contextNote?: string) => void;
  onConfirmBooking: (payload: {
    doctor: Doctor;
    day: DayOfWeek;
    timeSlot: string;
    patientName: string;
    patientPhone: string;
    symptoms: string;
  }) => Promise<{ referenceCode: string }>;
  onNavigateToPortal: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  doctor,
  day,
  timeSlot,
  departmentDesk,
  initialSymptoms = '',
  onClose,
  onOpenReceptionDirectory,
  onConfirmBooking,
  onNavigateToPortal,
}) => {
  const [step, setStep] = useState<'details' | 'otp' | 'confirmed'>('details');
  const [patientName, setPatientName] = useState('Maya Lin');
  const [symptoms, setSymptoms] = useState(
    initialSymptoms || 'Sharp pain in right heel when walking'
  );
  const [patientPhone, setPatientPhone] = useState('+1 (415) 890-4312');
  const [otpCode, setOtpCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedRef, setConfirmedRef] = useState<string>('RS-85042');

  const dayMeta = DAYS_OF_WEEK.find((d) => d.key === day) ?? DAYS_OF_WEEK[0];

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateBookingInput({ patientName, symptoms, patientPhone });
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Please check your input fields.');
      return;
    }
    setErrorMsg(null);
    setStep('otp');
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateOtpCode(otpCode);
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Invalid 6-digit OTP code.');
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await onConfirmBooking({
        doctor,
        day,
        timeSlot,
        patientName,
        patientPhone,
        symptoms,
      });
      setConfirmedRef(result.referenceCode);
      setStep('confirmed');
    } catch {
      setErrorMsg('Unable to confirm booking right now. Please try again or call the specialty desk.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpDigitChange = (index: number, value: string) => {
    const cleanChar = value.replace(/\D/g, '').slice(-1);
    const currentChars = otpCode.padEnd(6, ' ').split('');
    currentChars[index] = cleanChar || ' ';
    const nextOtp = currentChars.join('').replace(/ /g, '');
    setOtpCode(nextOtp);
    if (errorMsg) setErrorMsg(null);

    if (cleanChar && index < 5) {
      const nextInput = document.getElementById(`otp-digit-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleCallDeskClick = () => {
    onOpenReceptionDirectory(
      doctor.specialty,
      `Booking assistance for ${doctor.name} (${dayMeta.fullDate} at ${formatDisplayTime(timeSlot)}).`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-teal-700">
              {step === 'details' && 'Step 1 of 2 · Patient Intake & Triage Notes'}
              {step === 'otp' && 'Step 2 of 2 · SMS Security Verification'}
              {step === 'confirmed' && 'Reservation Complete · Slot Locked'}
            </p>
            <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900">
              {step === 'details' && 'Confirm Appointment Slot'}
              {step === 'otp' && 'Enter 6-Digit Verification Code'}
              {step === 'confirmed' && 'Booking Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Appointment Summary Banner */}
        <div className="px-6 py-3.5 bg-teal-950 text-white flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-teal-200">{doctor.name}</span>
            <span aria-hidden="true" className="text-teal-600">·</span>
            <span className="text-slate-200">{doctor.specialty}</span>
          </div>
          <div className="flex items-center gap-3 font-mono tabular-nums text-teal-100">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-teal-400" />
              {dayMeta.fullDate}
            </span>
            <span aria-hidden="true" className="text-teal-600">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-white">
              <Clock className="w-3.5 h-3.5 text-teal-400" />
              {formatDisplayTime(timeSlot)}
            </span>
          </div>
        </div>

        {/* Step 1: Patient Details Form */}
        {step === 'details' && (
          <form onSubmit={handleDetailsSubmit} className="p-6 space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="booking-patient-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Patient Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="booking-patient-name"
                  type="text"
                  value={patientName}
                  onChange={(e) => {
                    setPatientName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="e.g., Maya Lin"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-symptoms"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Primary Symptoms & Clinical Reason
              </label>
              <textarea
                id="booking-symptoms"
                rows={3}
                value={symptoms}
                onChange={(e) => {
                  setSymptoms(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Describe your symptoms, onset, and severity..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="booking-phone"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mobile Phone Number (for 6-Digit SMS OTP)
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="booking-phone"
                  type="tel"
                  value={patientPhone}
                  onChange={(e) => {
                    setPatientPhone(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="+1 (415) 890-4312"
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>
            </div>

            {/* Contextual Call Specialty Receptionist Helper */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                Prefer to book by phone or need pre-visit instructions?
              </span>
              <button
                type="button"
                onClick={handleCallDeskClick}
                className="inline-flex items-center gap-1.5 font-semibold text-teal-800 hover:text-teal-950 underline cursor-pointer whitespace-nowrap"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>
                  Call {doctor.specialty} Desk
                  {departmentDesk ? ` (Ext. ${departmentDesk.extension})` : ''}
                </span>
              </button>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </form>
        )}

        {/* Step 2: 6-Digit OTP Input Screen */}
        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit} className="p-6 space-y-5">
            <div className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 leading-relaxed">
                We dispatched a 6-digit verification code to{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {patientPhone}
                </span>
                . Enter any 6 digits below (or click quick-fill) to lock your slot.
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="otp-master-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  6-Digit SMS Verification Code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setOtpCode('482910');
                    setErrorMsg(null);
                  }}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline cursor-pointer"
                >
                  Auto-Fill Demo OTP (482910)
                </button>
              </div>

              <div className="grid grid-cols-6 gap-2.5 mb-3">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <input
                    key={idx}
                    id={`otp-digit-${idx}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`OTP digit ${idx + 1}`}
                    value={otpCode[idx] ?? ''}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    className="w-full h-12 text-center text-lg font-mono font-bold tabular-nums rounded-lg border border-slate-300 bg-slate-50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                  />
                ))}
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="otp-master-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Type 6-digit code (e.g. 482910)"
                  className="w-full pl-10 pr-4 py-2 text-xs font-mono tabular-nums rounded-lg border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Trouble receiving SMS?</span>
              <button
                type="button"
                onClick={handleCallDeskClick}
                className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:text-teal-950 underline cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call {doctor.specialty} Receptionist</span>
              </button>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setStep('details');
                  setErrorMsg(null);
                }}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ← Back to Details
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSubmitting ? 'Confirming Slot...' : 'Verify & Confirm Booking'}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Booking Confirmed Success State */}
        {step === 'confirmed' && (
          <div className="p-6 text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-mono uppercase tracking-wider text-emerald-700 font-semibold">
                Confirmation Ref · {confirmedRef}
              </p>
              <h3 className="text-xl font-bold text-slate-900">Booking Confirmed</h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Your appointment with <span className="font-semibold text-slate-800">{doctor.name}</span> is
                locked in for <span className="font-mono font-semibold text-slate-800">{dayMeta.fullDate}</span> at{' '}
                <span className="font-mono font-semibold text-slate-800">{formatDisplayTime(timeSlot)}</span>.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-left text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient</span>
                <span className="font-semibold text-slate-900">{patientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Location</span>
                <span className="text-slate-800">{doctor.room}</span>
              </div>
              {departmentDesk && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{doctor.specialty} Desk</span>
                  <span className="font-mono tabular-nums text-teal-800 font-semibold">
                    {departmentDesk.mainPhone} · Ext. {departmentDesk.extension}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Reported Symptoms</span>
                <span className="text-slate-800 truncate max-w-[240px]">{symptoms}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToPortal();
                }}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View in Patient Portal →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

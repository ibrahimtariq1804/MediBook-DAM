"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import {
  cardClass,
  formatCurrency,
  getInitials,
  ghostBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
} from "@/lib/ui-styles";
import type { Service, Staff, TimeSlot } from "@/types";

const STEPS = ["Service", "Doctor", "Schedule", "Confirm"] as const;

export default function BookPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((data) => setServices(Array.isArray(data) ? data : []))
      .catch(() => {
        toast({ type: "error", title: "Failed to load services" });
      });
  }, [toast]);

  useEffect(() => {
    if (!selectedService) {
      setStaff([]);
      setSelectedStaff(null);
      return;
    }
    fetch(`/api/staff?serviceId=${selectedService}`)
      .then((r) => r.json())
      .then((data) => setStaff(Array.isArray(data) ? data : []))
      .catch(() => {
        toast({ type: "error", title: "Failed to load doctors" });
      });
    setSelectedStaff(null);
    setSelectedSlot(null);
    setSelectedDate("");
  }, [selectedService, toast]);

  useEffect(() => {
    if (!selectedStaff || !selectedDate) {
      setSlots([]);
      setSelectedSlot(null);
      return;
    }
    setSlotsLoading(true);
    fetch(`/api/slots?staffId=${selectedStaff}&date=${selectedDate}`)
      .then((r) => r.json())
      .then((data) => setSlots(Array.isArray(data) ? data : []))
      .catch(() => {
        toast({ type: "error", title: "Failed to load time slots" });
      })
      .finally(() => setSlotsLoading(false));
    setSelectedSlot(null);
  }, [selectedStaff, selectedDate, toast]);

  const selectedServiceObj = useMemo(
    () => services.find((s) => s.ServiceId === selectedService),
    [services, selectedService]
  );

  const selectedStaffObj = useMemo(
    () => staff.find((s) => s.StaffId === selectedStaff),
    [staff, selectedStaff]
  );

  const selectedSlotObj = useMemo(
    () => slots.find((s) => s.TimeSlotId === selectedSlot),
    [slots, selectedSlot]
  );

  const minDate = new Date().toISOString().split("T")[0];

  function validateStep(): boolean {
    if (step === 0 && !selectedService) {
      toast({ type: "warning", title: "Select a service", message: "Choose a service to continue." });
      return false;
    }
    if (step === 1 && !selectedStaff) {
      toast({ type: "warning", title: "Select a doctor", message: "Choose a doctor to continue." });
      return false;
    }
    if (step === 2 && (!selectedDate || !selectedSlot)) {
      toast({
        type: "warning",
        title: "Select date and time",
        message: "Pick an available date and time slot.",
      });
      return false;
    }
    return true;
  }

  function goNext() {
    if (!validateStep()) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleConfirm() {
    if (!selectedService || !selectedStaff || !selectedSlot) {
      toast({ type: "warning", title: "Incomplete booking", message: "Please complete all steps." });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffId: selectedStaff,
          serviceId: selectedService,
          timeSlotId: selectedSlot,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Booking failed");
      }
      toast({
        type: "success",
        title: "Appointment booked!",
        message: "Redirecting to your dashboard…",
        duration: 2000,
      });
      setTimeout(() => router.push("/dashboard"), 1500);
    } catch (err) {
      toast({
        type: "error",
        title: "Booking failed",
        message: err instanceof Error ? err.message : "Please try again",
      });
    } finally {
      setLoading(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] pt-24">
        <Loader2 className="animate-spin text-[#7c6dfa]" size={32} />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0a0a0f] pt-24">
        <p className="text-white/50">Please sign in to book an appointment.</p>
        <Link href="/login" className={primaryBtnClass}>
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] pt-24 pb-16">
      <div className="mx-auto max-w-3xl px-6">
        <div className="mb-8 animate-in">
          <p className="text-[12px] uppercase tracking-widest text-white/30 font-[family-name:var(--font-syne)]">
            Book
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-syne)] text-[28px] font-bold text-white">
            New Appointment
          </h1>
        </div>

        <div className="mb-8 flex items-center justify-between">
          {STEPS.map((label, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <div key={label} className="flex flex-1 flex-col items-center">
                <div className="flex w-full items-center">
                  {i > 0 ? (
                    <div
                      className={`h-px flex-1 ${done || active ? "bg-[#7c6dfa]" : "bg-white/10"}`}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border text-[12px] font-bold font-[family-name:var(--font-syne)] transition-all ${
                      done
                        ? "border-[#7c6dfa] bg-[#7c6dfa] text-white"
                        : active
                          ? "border-[#7c6dfa] bg-[#7c6dfa]/20 text-[#a89cfc]"
                          : "border-white/15 bg-white/[0.03] text-white/30"
                    }`}
                  >
                    {done ? <Check size={14} /> : i + 1}
                  </div>
                  {i < STEPS.length - 1 ? (
                    <div
                      className={`h-px flex-1 ${done ? "bg-[#7c6dfa]" : "bg-white/10"}`}
                    />
                  ) : (
                    <div className="flex-1" />
                  )}
                </div>
                <span
                  className={`mt-2 text-[10px] font-medium ${
                    active ? "text-[#a89cfc]" : "text-white/30"
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        <div className={`${cardClass} p-6 animate-in anim-d2`}>
          {step === 0 && (
            <div>
              <h2 className="mb-4 font-[family-name:var(--font-syne)] text-[16px] font-semibold text-white">
                Choose a service
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {services.map((s) => (
                  <button
                    key={s.ServiceId}
                    type="button"
                    onClick={() => setSelectedService(s.ServiceId)}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      selectedService === s.ServiceId
                        ? "border-[#7c6dfa]/50 bg-[#7c6dfa]/10"
                        : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.14] hover:bg-white/[0.05]"
                    }`}
                  >
                    <p className="font-[family-name:var(--font-syne)] text-[14px] font-semibold text-[#e8e6f0]">
                      {s.ServiceName}
                    </p>
                    <p className="mt-1 text-[12px] text-white/40">
                      {s.DurationMinutes} min · {formatCurrency(s.BasePrice)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="mb-4 font-[family-name:var(--font-syne)] text-[16px] font-semibold text-white">
                Choose your doctor
              </h2>
              {staff.length === 0 ? (
                <p className="text-[13px] text-white/40">No doctors available for this service.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {staff.map((doc) => {
                    const name = `${doc.FirstName} ${doc.LastName}`;
                    return (
                      <button
                        key={doc.StaffId}
                        type="button"
                        onClick={() => setSelectedStaff(doc.StaffId)}
                        className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                          selectedStaff === doc.StaffId
                            ? "border-[#7c6dfa]/50 bg-[#7c6dfa]/10"
                            : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.14] hover:bg-white/[0.05]"
                        }`}
                      >
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#7c6dfa]/20 font-[family-name:var(--font-syne)] text-[13px] font-bold text-[#a89cfc]">
                          {getInitials(name)}
                        </div>
                        <div>
                          <p className="font-[family-name:var(--font-syne)] text-[14px] font-semibold text-[#e8e6f0]">
                            {name}
                          </p>
                          {doc.Specialization ? (
                            <p className="text-[12px] text-white/40">{doc.Specialization}</p>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="font-[family-name:var(--font-syne)] text-[16px] font-semibold text-white">
                Pick date & time
              </h2>
              <div>
                <label htmlFor="appt-date" className={labelClass}>
                  Appointment date
                </label>
                <input
                  id="appt-date"
                  type="date"
                  value={selectedDate}
                  min={minDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <p className={labelClass}>Available slots</p>
                {slotsLoading ? (
                  <div className="flex items-center gap-2 text-[13px] text-white/40">
                    <Loader2 className="animate-spin" size={16} />
                    Loading slots…
                  </div>
                ) : !selectedDate ? (
                  <p className="text-[13px] text-white/40">Select a date first.</p>
                ) : slots.length === 0 ? (
                  <p className="text-[13px] text-white/40">No slots available for this date.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot.TimeSlotId}
                        type="button"
                        onClick={() => setSelectedSlot(slot.TimeSlotId)}
                        className={`rounded-xl border px-4 py-2 text-[12px] font-medium transition-all ${
                          selectedSlot === slot.TimeSlotId
                            ? "border-[#7c6dfa]/50 bg-[#7c6dfa]/15 text-[#a89cfc]"
                            : "border-white/[0.08] bg-white/[0.03] text-white/55 hover:border-white/[0.14]"
                        }`}
                      >
                        {slot.StartTime} – {slot.EndTime}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="notes" className={labelClass}>
                  Notes (optional)
                </label>
                <textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className={inputClass}
                  placeholder="Any special requests…"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="mb-4 font-[family-name:var(--font-syne)] text-[16px] font-semibold text-white">
                Confirm your booking
              </h2>
              <div className="space-y-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-5">
                <div className="flex justify-between text-[13px]">
                  <span className="text-white/40">Service</span>
                  <span className="font-medium text-[#e8e6f0]">
                    {selectedServiceObj?.ServiceName}
                  </span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-white/40">Doctor</span>
                  <span className="font-medium text-[#e8e6f0]">
                    {selectedStaffObj
                      ? `${selectedStaffObj.FirstName} ${selectedStaffObj.LastName}`
                      : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-white/40">Date</span>
                  <span className="font-medium text-[#e8e6f0]">{selectedDate}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-white/40">Time</span>
                  <span className="font-medium text-[#e8e6f0]">
                    {selectedSlotObj
                      ? `${selectedSlotObj.StartTime} – ${selectedSlotObj.EndTime}`
                      : "—"}
                  </span>
                </div>
                <div className="border-t border-white/[0.06] pt-3">
                  <div className="flex justify-between text-[13px]">
                    <span className="text-white/40">Fee</span>
                    <span className="font-[family-name:var(--font-syne)] font-bold text-[#a89cfc]">
                      {selectedServiceObj
                        ? formatCurrency(selectedServiceObj.BasePrice)
                        : "—"}
                    </span>
                  </div>
                </div>
                {notes.trim() ? (
                  <div className="flex justify-between gap-4 text-[13px]">
                    <span className="text-white/40">Notes</span>
                    <span className="max-w-[60%] text-right text-[#e8e6f0]">{notes}</span>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          <div className="mt-6 flex gap-3">
            {step > 0 ? (
              <button type="button" onClick={goBack} className={`${ghostBtnClass} flex items-center gap-1`}>
                <ChevronLeft size={16} />
                Back
              </button>
            ) : (
              <div />
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={goNext}
                className={`${primaryBtnClass} ml-auto flex items-center gap-1`}
              >
                Continue
                <ChevronRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleConfirm()}
                disabled={loading}
                className={`${primaryBtnClass} ml-auto flex items-center gap-2`}
              >
                {loading ? <Loader2 className="animate-spin" size={16} /> : null}
                {loading ? "Booking…" : "Confirm Booking"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Loader2,
  Plus,
} from "lucide-react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import {
  cardClass,
  getGreeting,
  getInitials,
  ghostBtnClass,
  mapAppointmentStatus,
  primaryBtnClass,
  statusBadgeClass,
} from "@/lib/ui-styles";
import type { Appointment } from "@/types";
import type { PaymentsListResponse, UserPayment } from "@/types/payments";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<UserPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aptsRes, payRes] = await Promise.all([
        fetch("/api/appointments"),
        fetch("/api/payments"),
      ]);
      const aptsData = await aptsRes.json();
      const payData = (await payRes.json()) as PaymentsListResponse | { error?: string };

      if (!aptsRes.ok) {
        throw new Error(
          typeof aptsData === "object" && aptsData?.error
            ? aptsData.error
            : "Failed to load appointments"
        );
      }

      setAppointments(Array.isArray(aptsData) ? aptsData : []);
      setPayments(
        payRes.ok && "payments" in payData ? payData.payments : []
      );
    } catch (err) {
      toast({
        type: "error",
        title: "Could not load dashboard",
        message: err instanceof Error ? err.message : "Something went wrong",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (status === "authenticated") {
      void loadData();
    } else if (status === "unauthenticated") {
      setLoading(false);
    }
  }, [status, loadData]);

  const paidAppointmentIds = useMemo(
    () =>
      new Set(
        payments
          .filter((p) => p.paymentStatus === "Completed")
          .map((p) => p.appointmentId)
      ),
    [payments]
  );

  const stats = useMemo(() => {
    const total = appointments.length;
    const confirmed = appointments.filter((a) => a.Status === "Scheduled").length;
    const cancelled = appointments.filter((a) => a.Status === "Cancelled").length;
    const pending = appointments.filter(
      (a) =>
        a.Status !== "Cancelled" &&
        (a.Status === "NoShow" || !paidAppointmentIds.has(a.AppointmentId))
    ).length;
    return { total, confirmed, pending, cancelled };
  }, [appointments, paidAppointmentIds]);

  const firstName = session?.user?.name?.split(" ")[0] ?? "there";

  async function handleCancelConfirm() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch(
        `/api/appointments/${cancelTarget.AppointmentId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Cancellation failed");
      }
      setAppointments((prev) =>
        prev.filter((a) => a.AppointmentId !== cancelTarget.AppointmentId)
      );
      toast({
        type: "success",
        title: "Appointment cancelled",
        message: `${cancelTarget.ServiceName} has been removed from your schedule.`,
      });
      setCancelTarget(null);
    } catch (err) {
      toast({
        type: "error",
        title: "Cancellation failed",
        message: err instanceof Error ? err.message : "Please try again",
      });
    } finally {
      setCancelling(false);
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
        <p className="text-white/50">You must be logged in to view this page.</p>
        <Link href="/login" className={primaryBtnClass}>
          Sign In
        </Link>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Appointments",
      value: stats.total,
      icon: Calendar,
      accent: "text-[#a89cfc]",
      bg: "bg-[#7c6dfa]/10 border-[#7c6dfa]/20",
    },
    {
      label: "Confirmed",
      value: stats.confirmed,
      icon: CalendarCheck,
      accent: "text-teal-400",
      bg: "bg-teal-400/10 border-teal-400/20",
    },
    {
      label: "Pending",
      value: stats.pending,
      icon: CalendarClock,
      accent: "text-amber-400",
      bg: "bg-amber-400/10 border-amber-400/20",
    },
    {
      label: "Cancelled",
      value: stats.cancelled,
      icon: CalendarX,
      accent: "text-rose-400",
      bg: "bg-rose-400/10 border-rose-400/20",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] pt-24 pb-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 animate-in">
          <div>
            <p className="text-[12px] uppercase tracking-widest text-white/30 font-[family-name:var(--font-syne)]">
              Dashboard
            </p>
            <h1 className="mt-1 font-[family-name:var(--font-syne)] text-[28px] font-bold text-white">
              Good {getGreeting()}, {firstName}
            </h1>
            <p className="mt-1 text-[14px] text-white/40">
              Manage your appointments and health visits
            </p>
          </div>
          <Link href="/book" className={`${primaryBtnClass} inline-flex items-center gap-2`}>
            <Plus size={16} />
            Book Appointment
          </Link>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card, i) => (
            <div
              key={card.label}
              className={`${cardClass} p-5 anim-d${i + 1} animate-in`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[12px] text-white/40">{card.label}</p>
                  <p className="mt-2 font-[family-name:var(--font-syne)] text-[32px] font-bold text-white">
                    {loading ? "—" : card.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border ${card.bg}`}
                >
                  <card.icon className={card.accent} size={20} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className={`${cardClass} overflow-hidden animate-in anim-d5`}>
          <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
            <h2 className="font-[family-name:var(--font-syne)] text-[16px] font-semibold text-white">
              My Appointments
            </h2>
            <Link
              href="/payments"
              className="text-[12px] font-medium text-[#a89cfc] transition-colors hover:text-[#c4b8fd]"
            >
              View payments →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton h-14 w-full" />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-[14px] text-white/40">No appointments yet.</p>
              <Link
                href="/book"
                className="mt-4 inline-block text-[13px] font-medium text-[#a89cfc] hover:underline"
              >
                Book your first appointment
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wide text-white/35">
                    <th className="px-6 py-3 font-medium">Doctor</th>
                    <th className="px-6 py-3 font-medium">Service</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 font-medium">Time</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {appointments.map((apt) => {
                    const displayStatus = mapAppointmentStatus(apt.Status);
                    const staffName = apt.StaffName ?? "Doctor";
                    return (
                      <tr
                        key={apt.AppointmentId}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#7c6dfa]/20 font-[family-name:var(--font-syne)] text-[12px] font-bold text-[#a89cfc]">
                              {getInitials(staffName)}
                            </div>
                            <span className="font-medium text-[#e8e6f0]">{staffName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-white/55">
                          {apt.ServiceName ?? "—"}
                        </td>
                        <td className="px-6 py-4 text-white/55">{apt.AppointmentDate}</td>
                        <td className="px-6 py-4 text-white/55">
                          {apt.StartTime} – {apt.EndTime}
                        </td>
                        <td className="px-6 py-4">
                          <span className={statusBadgeClass(displayStatus)}>
                            {displayStatus}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {apt.Status === "Scheduled" ? (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(apt)}
                              className="rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-1.5 text-[12px] font-medium text-rose-400 transition-colors hover:bg-rose-400/20"
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="text-white/20">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={cancelTarget !== null}
        onClose={() => {
          if (!cancelling) setCancelTarget(null);
        }}
        onConfirm={handleCancelConfirm}
        type="danger"
        title="Cancel appointment?"
        description={
          cancelTarget ? (
            <>
              This will cancel your{" "}
              <span className="text-white/70">{cancelTarget.ServiceName}</span> with{" "}
              <span className="text-white/70">{cancelTarget.StaffName}</span> on{" "}
              <span className="text-white/70">{cancelTarget.AppointmentDate}</span>.
            </>
          ) : (
            ""
          )
        }
        confirmLabel="Yes, cancel"
        cancelLabel="Keep appointment"
        isLoading={cancelling}
      />
    </div>
  );
}

"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Calendar,
  CalendarRange,
  CheckCircle2,
  DollarSign,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import {
  statusBadgeClass,
  type AdminAppointmentStatus,
} from "@/lib/status-map";
import {
  cardClass,
  formatCurrency,
  ghostBtnClass,
  primaryBtnClass,
} from "@/lib/ui-styles";
import type {
  AdminAppointmentRow,
  AdminAppointmentsListResponse,
  AdminStatsResponse,
} from "@/types/admin";

type PendingAction =
  | { kind: "cancel"; id: number; patientName: string }
  | { kind: "delete"; id: number; patientName: string };

function StatCardSkeleton() {
  return (
    <div className={`${cardClass} p-6`}>
      <div className="skeleton mb-3 h-4 w-28" />
      <div className="skeleton h-9 w-20" />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className={`${cardClass} p-6 ${accent}`}>
      <div className="mb-2 flex items-center gap-2 text-[12px] font-medium text-white/50">
        {icon}
        {label}
      </div>
      <p className="font-[family-name:var(--font-syne)] text-3xl font-bold text-[#e8e6f0]">
        {value}
      </p>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3 p-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="skeleton h-11 w-full" />
      ))}
    </div>
  );
}

function AdminDashboardContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();

  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [appointments, setAppointments] = useState<AdminAppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [dialogLoading, setDialogLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, appointmentsRes] = await Promise.all([
        fetch("/api/admin/stats"),
        fetch("/api/admin/appointments?page=1&limit=50"),
      ]);

      const statsData = await statsRes.json();
      const appointmentsData = await appointmentsRes.json();

      if (!statsRes.ok) {
        throw new Error(statsData.error ?? "Failed to load stats");
      }
      if (!appointmentsRes.ok) {
        throw new Error(appointmentsData.error ?? "Failed to load appointments");
      }

      setStats(statsData as AdminStatsResponse);
      setAppointments(
        (appointmentsData as AdminAppointmentsListResponse).appointments
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.replace("/login");
      return;
    }
    if (session.user?.role !== "admin") {
      router.replace("/dashboard");
      return;
    }
    void loadData();
  }, [session, status, router, loadData]);

  const patchStatus = async (
    appointmentId: number,
    newStatus: AdminAppointmentStatus
  ) => {
    setActionLoading(appointmentId);
    try {
      const res = await fetch(`/api/admin/appointments/${appointmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Update failed");
      }
      toast({
        type: "success",
        title: "Appointment updated",
        message: `Status set to ${newStatus}.`,
      });
      await loadData();
    } catch (err) {
      toast({
        type: "error",
        title: "Update failed",
        message: err instanceof Error ? err.message : "Could not update appointment.",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const deleteAppointment = async (appointmentId: number) => {
    setDialogLoading(true);
    try {
      const res = await fetch(`/api/admin/appointments/${appointmentId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Delete failed");
      }
      toast({
        type: "success",
        title: "Appointment deleted",
        message: "The appointment was removed permanently.",
      });
      setPendingAction(null);
      await loadData();
    } catch (err) {
      toast({
        type: "error",
        title: "Delete failed",
        message: err instanceof Error ? err.message : "Could not delete appointment.",
      });
    } finally {
      setDialogLoading(false);
    }
  };

  const handleDialogConfirm = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    if (action.kind === "cancel") {
      setPendingAction(null);
      setDialogLoading(true);
      await patchStatus(action.id, "Cancelled");
      setDialogLoading(false);
      return;
    }
    await deleteAppointment(action.id);
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-white/50">
        Loading admin panel...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 animate-in">
          <div>
            <h1 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#e8e6f0]">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-[13px] text-white/45">
              Overview of appointments, revenue, and users
            </p>
          </div>
          <Link href="/admin/users" className={ghostBtnClass}>
            Manage Users →
          </Link>
        </div>

        {error ? (
          <div
            className={`${cardClass} mb-6 border-rose-400/20 bg-rose-400/5 p-5 anim-d2 animate-in`}
          >
            <p className="font-[family-name:var(--font-syne)] text-[14px] font-semibold text-rose-400">
              Failed to load dashboard
            </p>
            <p className="mt-1 text-[13px] text-white/45">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className={`${primaryBtnClass} mt-4`}
            >
              Retry
            </button>
          </div>
        ) : null}

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loading ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <StatCard
                icon={<Calendar size={16} className="text-blue-400" />}
                label="Today's Appointments"
                value={String(stats?.todayAppointments ?? 0)}
                accent="border-l-2 border-l-blue-400/60 anim-d1 animate-in"
              />
              <StatCard
                icon={<CalendarRange size={16} className="text-violet-400" />}
                label="This Week"
                value={String(stats?.weekAppointments ?? 0)}
                accent="border-l-2 border-l-violet-400/60 anim-d2 animate-in"
              />
              <StatCard
                icon={<DollarSign size={16} className="text-teal-400" />}
                label="Total Revenue"
                value={formatCurrency(stats?.totalRevenue ?? 0)}
                accent="border-l-2 border-l-teal-400/60 anim-d3 animate-in"
              />
              <StatCard
                icon={<Users size={16} className="text-amber-400" />}
                label="Total Users"
                value={String(stats?.totalUsers ?? 0)}
                accent="border-l-2 border-l-amber-400/60 anim-d4 animate-in"
              />
            </>
          )}
        </div>

        <section className={`${cardClass} overflow-hidden anim-d5 animate-in`}>
          <div className="border-b border-white/[0.07] px-6 py-4">
            <h2 className="font-[family-name:var(--font-syne)] text-[16px] font-semibold text-[#e8e6f0]">
              Appointments
            </h2>
            <p className="mt-0.5 text-[12px] text-white/40">
              {loading ? "Loading…" : `${appointments.length} shown (latest 50)`}
            </p>
          </div>

          {loading ? (
            <TableSkeleton />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wide text-white/40">
                    <th className="px-6 py-3 font-medium">Patient</th>
                    <th className="px-6 py-3 font-medium">Service</th>
                    <th className="px-6 py-3 font-medium">Doctor</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {appointments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-white/40">
                        No appointments yet
                      </td>
                    </tr>
                  ) : (
                    appointments.map((apt) => {
                      const busy = actionLoading === apt.appointmentId;
                      const st = apt.appointmentStatus;
                      return (
                        <tr
                          key={apt.appointmentId}
                          className="transition-colors hover:bg-white/[0.03]"
                        >
                          <td className="px-6 py-4">
                            <p className="font-medium text-[#e8e6f0]">{apt.patientName}</p>
                            <p className="text-[11px] text-white/35">{apt.patientEmail}</p>
                          </td>
                          <td className="px-6 py-4 text-white/70">{apt.serviceName}</td>
                          <td className="px-6 py-4 text-white/70">{apt.staffName}</td>
                          <td className="px-6 py-4 text-white/70">
                            <p>{apt.appointmentDate}</p>
                            <p className="text-[11px] text-white/35">
                              {apt.startTime} – {apt.endTime}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <span className={statusBadgeClass(st)}>
                              {st}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap items-center gap-2">
                              {st === "Pending" ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void patchStatus(apt.appointmentId, "Confirmed")
                                  }
                                  className="rounded-lg border border-teal-400/25 bg-teal-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-teal-400 transition-all hover:bg-teal-400/20 disabled:opacity-50"
                                >
                                  <div className="flex items-center gap-1">
                                    <CheckCircle2 size={12} />
                                    Confirm
                                  </div>
                                </button>
                              ) : null}
                              {st === "Confirmed" ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void patchStatus(apt.appointmentId, "Completed")
                                  }
                                  className="rounded-lg border border-green-400/25 bg-green-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-green-400 transition-all hover:bg-green-400/20 disabled:opacity-50"
                                >
                                  <div className="flex items-center gap-1">
                                    <CheckCircle2 size={12} />
                                    Complete
                                  </div>
                                </button>
                              ) : null}
                              {st !== "Cancelled" && st !== "Completed" ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    setPendingAction({
                                      kind: "cancel",
                                      id: apt.appointmentId,
                                      patientName: apt.patientName,
                                    })
                                  }
                                  className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-400 transition-all hover:bg-amber-400/20 disabled:opacity-50"
                                >
                                  <div className="flex items-center gap-1">
                                    <XCircle size={12} />
                                    Cancel
                                  </div>
                                </button>
                              ) : null}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  setPendingAction({
                                    kind: "delete",
                                    id: apt.appointmentId,
                                    patientName: apt.patientName,
                                  })
                                }
                                className="rounded-lg border border-rose-400/25 bg-rose-400/10 p-1.5 text-rose-400 transition-all hover:bg-rose-400/20 disabled:opacity-50"
                                aria-label={`Delete appointment for ${apt.patientName}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {!loading && stats ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 anim-d6 animate-in">
            <div className={`${cardClass} p-6`}>
              <p className="text-[12px] text-white/45">This Month</p>
              <p className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-bold text-[#e8e6f0]">
                {stats.monthAppointments}
              </p>
              <p className="mt-1 text-[12px] text-white/35">appointments in the last 30 days</p>
            </div>
            <div className={`${cardClass} p-6`}>
              <p className="text-[12px] text-white/45">Pending Refunds</p>
              <p className="mt-1 font-[family-name:var(--font-syne)] text-2xl font-bold text-amber-400">
                {stats.pendingRefunds}
              </p>
              <p className="mt-1 text-[12px] text-white/35">
                payments marked as refunded after cancellations
              </p>
            </div>
          </div>
        ) : null}
      </main>

      <ConfirmDialog
        isOpen={pendingAction?.kind === "cancel"}
        onClose={() => !dialogLoading && setPendingAction(null)}
        onConfirm={handleDialogConfirm}
        type="danger"
        title="Cancel appointment?"
        description={
          pendingAction?.kind === "cancel" ? (
            <span>
              This will cancel the appointment for{" "}
              <strong className="text-white/70">{pendingAction.patientName}</strong> and
              process any applicable refund.
            </span>
          ) : (
            ""
          )
        }
        confirmLabel="Cancel appointment"
        isLoading={dialogLoading}
      />

      <ConfirmDialog
        isOpen={pendingAction?.kind === "delete"}
        onClose={() => !dialogLoading && setPendingAction(null)}
        onConfirm={handleDialogConfirm}
        type="danger"
        title="Delete appointment?"
        description={
          pendingAction?.kind === "delete" ? (
            <span>
              Permanently delete the appointment for{" "}
              <strong className="text-white/70">{pendingAction.patientName}</strong>? This
              cannot be undone.
            </span>
          ) : (
            ""
          )
        }
        confirmLabel="Delete"
        isLoading={dialogLoading}
      />
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ToastProvider>
      <AdminDashboardContent />
    </ToastProvider>
  );
}

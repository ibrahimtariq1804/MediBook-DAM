"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CreditCard, Loader2, Receipt, Wallet } from "lucide-react";
import PaymentDialog from "@/components/ui/PaymentDialog";
import { useToast } from "@/components/ui/Toast";
import {
  cardClass,
  formatCurrency,
  primaryBtnClass,
  statusBadgeClass,
} from "@/lib/ui-styles";
import type {
  PaymentMethod,
  PaymentsListResponse,
  PendingAppointmentPayment,
  UserPayment,
} from "@/types/payments";

type PayTarget =
  | { kind: "payment"; row: UserPayment }
  | { kind: "pending"; row: PendingAppointmentPayment };

function formatPaymentDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export default function PaymentsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();

  const [payments, setPayments] = useState<UserPayment[]>([]);
  const [pendingAppointments, setPendingAppointments] = useState<
    PendingAppointmentPayment[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState<PayTarget | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to load payments");
      }
      const payload = data as PaymentsListResponse;
      setPayments(payload.payments);
      setPendingAppointments(payload.pendingAppointments);
    } catch (err) {
      toast({
        type: "error",
        title: "Could not load payments",
        message: err instanceof Error ? err.message : "Something went wrong",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.replace("/login");
      return;
    }
    void loadPayments();
  }, [session, status, router, loadPayments]);

  const totalPaid = useMemo(
    () =>
      payments
        .filter((p) => p.paymentStatus === "Completed")
        .reduce((sum, p) => sum + p.amount, 0),
    [payments]
  );

  const pendingCount = useMemo(() => {
    const pendingPayments = payments.filter((p) => p.paymentStatus === "Pending").length;
    return pendingPayments + pendingAppointments.length;
  }, [payments, pendingAppointments]);

  const completedCount = useMemo(
    () => payments.filter((p) => p.paymentStatus === "Completed").length,
    [payments]
  );

  const dialogProps = useMemo(() => {
    if (!payTarget) return null;
    if (payTarget.kind === "payment") {
      const p = payTarget.row;
      return {
        appointmentId: p.appointmentId,
        amount: p.amount,
        serviceName: p.serviceName,
        staffName: p.staffName,
        appointmentDate: p.appointmentDate,
      };
    }
    const a = payTarget.row;
    return {
      appointmentId: a.appointmentId,
      amount: a.suggestedAmount,
      serviceName: a.serviceName,
      staffName: a.staffName,
      appointmentDate: a.appointmentDate,
    };
  }, [payTarget]);

  async function handlePaymentConfirm(method: PaymentMethod) {
    if (!dialogProps) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: dialogProps.appointmentId,
          amount: dialogProps.amount,
          paymentMethod: method,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Payment failed");
      }
      setPayTarget(null);
      toast({
        type: "success",
        title: "Payment successful",
        message: `${formatCurrency(dialogProps.amount)} paid via ${method}.`,
      });
      await loadPayments();
    } catch (err) {
      toast({
        type: "error",
        title: "Payment failed",
        message: err instanceof Error ? err.message : "Please try again",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] pt-24">
        <Loader2 className="animate-spin text-[#7c6dfa]" size={32} />
      </div>
    );
  }

  if (!session) return null;

  const hasRows = payments.length > 0 || pendingAppointments.length > 0;

  const summaryCards = [
    {
      label: "Total Paid",
      value: formatCurrency(totalPaid),
      icon: Wallet,
      accent: "text-green-400",
      bg: "bg-green-400/10 border-green-400/20",
    },
    {
      label: "Pending",
      value: String(pendingCount),
      icon: CreditCard,
      accent: "text-amber-400",
      bg: "bg-amber-400/10 border-amber-400/20",
    },
    {
      label: "Completed",
      value: String(completedCount),
      icon: Receipt,
      accent: "text-[#a89cfc]",
      bg: "bg-[#7c6dfa]/10 border-[#7c6dfa]/20",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] pt-24 pb-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-8 animate-in">
          <p className="text-[12px] uppercase tracking-widest text-white/30 font-[family-name:var(--font-syne)]">
            Billing
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-syne)] text-[28px] font-bold text-white">
            My Payments
          </h1>
          <p className="mt-1 text-[14px] text-white/40">
            View payment history and pay for upcoming appointments
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          {summaryCards.map((card, i) => (
            <div key={card.label} className={`${cardClass} p-5 anim-d${i + 1} animate-in`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[12px] text-white/40">{card.label}</p>
                  <p className="mt-2 font-[family-name:var(--font-syne)] text-[26px] font-bold text-white">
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

        <div className={`${cardClass} overflow-hidden animate-in anim-d4`}>
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : !hasRows ? (
            <div className="px-6 py-14 text-center">
              <p className="text-[14px] text-white/40">No payment records found.</p>
              <Link
                href="/book"
                className={`${primaryBtnClass} mt-4 inline-block`}
              >
                Book an appointment
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wide text-white/35">
                    <th className="px-6 py-3 font-medium">Service</th>
                    <th className="px-6 py-3 font-medium">Doctor</th>
                    <th className="px-6 py-3 font-medium">Appt. Date</th>
                    <th className="px-6 py-3 font-medium">Amount</th>
                    <th className="px-6 py-3 font-medium">Method</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Paid On</th>
                    <th className="px-6 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {payments.map((p) => (
                    <tr
                      key={`pay-${p.paymentId}`}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="px-6 py-4 font-medium text-[#e8e6f0]">{p.serviceName}</td>
                      <td className="px-6 py-4 text-white/55">{p.staffName}</td>
                      <td className="px-6 py-4 text-white/55">{p.appointmentDate}</td>
                      <td className="px-6 py-4 text-[#e8e6f0]">{formatCurrency(p.amount)}</td>
                      <td className="px-6 py-4 text-white/55">{p.paymentMethod || "—"}</td>
                      <td className="px-6 py-4">
                        <span className={statusBadgeClass(p.paymentStatus)}>
                          {p.paymentStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-white/55">
                        {formatPaymentDate(p.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {p.paymentStatus === "Pending" ? (
                          <button
                            type="button"
                            onClick={() => setPayTarget({ kind: "payment", row: p })}
                            className={primaryBtnClass}
                          >
                            Pay
                          </button>
                        ) : (
                          <span className="text-white/20">—</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {pendingAppointments.map((apt) => (
                    <tr
                      key={`pending-${apt.appointmentId}`}
                      className="bg-amber-400/[0.03] transition-colors hover:bg-amber-400/[0.05]"
                    >
                      <td className="px-6 py-4 font-medium text-[#e8e6f0]">{apt.serviceName}</td>
                      <td className="px-6 py-4 text-white/55">{apt.staffName}</td>
                      <td className="px-6 py-4 text-white/55">{apt.appointmentDate}</td>
                      <td className="px-6 py-4 text-[#e8e6f0]">
                        {formatCurrency(apt.suggestedAmount)}
                      </td>
                      <td className="px-6 py-4 text-white/30">—</td>
                      <td className="px-6 py-4">
                        <span className={statusBadgeClass("Pending")}>Pending</span>
                      </td>
                      <td className="px-6 py-4 text-white/30">—</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setPayTarget({ kind: "pending", row: apt })}
                          className={primaryBtnClass}
                        >
                          Pay
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {dialogProps ? (
        <PaymentDialog
          isOpen={payTarget !== null}
          onClose={() => {
            if (!submitting) setPayTarget(null);
          }}
          onConfirm={handlePaymentConfirm}
          serviceName={dialogProps.serviceName}
          staffName={dialogProps.staffName}
          appointmentDate={dialogProps.appointmentDate}
          amount={dialogProps.amount}
          isLoading={submitting}
        />
      ) : null}
    </div>
  );
}

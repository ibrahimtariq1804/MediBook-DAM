"use client";

import { useEffect, useState } from "react";
import { Banknote, CreditCard, Globe, Loader2, X } from "lucide-react";
import {
  formatCurrency,
  ghostBtnClass,
  primaryBtnClass,
} from "@/lib/ui-styles";
import type { PaymentMethod } from "@/types/payments";

export interface PaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (method: PaymentMethod) => void | Promise<void>;
  serviceName: string;
  staffName: string;
  appointmentDate: string;
  amount: number;
  isLoading?: boolean;
}

const METHODS: {
  value: PaymentMethod;
  label: string;
  icon: typeof CreditCard;
}[] = [
  { value: "Cash", label: "Cash", icon: Banknote },
  { value: "Card", label: "Card", icon: CreditCard },
  { value: "Online", label: "Online", icon: Globe },
];

export default function PaymentDialog({
  isOpen,
  onClose,
  onConfirm,
  serviceName,
  staffName,
  appointmentDate,
  amount,
  isLoading = false,
}: PaymentDialogProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("Card");

  useEffect(() => {
    if (!isOpen) return;
    setSelectedMethod("Card");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose, isLoading]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!isLoading) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#13131a] p-7 animate-scale-in"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-[family-name:var(--font-syne)] text-[18px] font-bold text-white">
              Complete Payment
            </h2>
            <p className="mt-1 text-[12px] text-white/40">
              Choose a payment method to continue
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg p-1.5 text-white/30 transition-colors hover:bg-white/[0.06] hover:text-white/60 disabled:opacity-40"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mb-5 space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
          <div className="flex justify-between gap-4 text-[13px]">
            <span className="text-white/40">Service</span>
            <span className="text-right font-medium text-[#e8e6f0]">{serviceName}</span>
          </div>
          <div className="flex justify-between gap-4 text-[13px]">
            <span className="text-white/40">Doctor</span>
            <span className="text-right font-medium text-[#e8e6f0]">{staffName}</span>
          </div>
          <div className="flex justify-between gap-4 text-[13px]">
            <span className="text-white/40">Date</span>
            <span className="text-right font-medium text-[#e8e6f0]">{appointmentDate}</span>
          </div>
          <div className="my-2 border-t border-white/[0.06]" />
          <div className="flex justify-between gap-4 text-[13px]">
            <span className="text-white/40">Amount</span>
            <span className="font-[family-name:var(--font-syne)] text-[15px] font-bold text-[#a89cfc]">
              {formatCurrency(amount)}
            </span>
          </div>
        </div>

        <p className="mb-3 font-[family-name:var(--font-syne)] text-[12px] font-medium text-white/50">
          Payment method
        </p>
        <div className="mb-6 grid grid-cols-3 gap-2">
          {METHODS.map(({ value, label, icon: Icon }) => {
            const active = selectedMethod === value;
            return (
              <button
                key={value}
                type="button"
                disabled={isLoading}
                onClick={() => setSelectedMethod(value)}
                className={`flex flex-col items-center gap-2 rounded-xl border px-3 py-3.5 transition-all ${
                  active
                    ? "border-[#7c6dfa]/50 bg-[#7c6dfa]/15 text-[#a89cfc]"
                    : "border-white/[0.08] bg-white/[0.03] text-white/45 hover:border-white/[0.14] hover:bg-white/[0.06]"
                } disabled:opacity-50`}
              >
                <Icon size={20} />
                <span className="font-[family-name:var(--font-syne)] text-[11px] font-semibold">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            className={`${ghostBtnClass} flex-1`}
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`${primaryBtnClass} flex flex-1 items-center justify-center gap-2`}
            disabled={isLoading}
            onClick={() => void onConfirm(selectedMethod)}
          >
            {isLoading ? <Loader2 className="animate-spin" size={16} /> : null}
            {isLoading ? "Processing..." : "Confirm Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}

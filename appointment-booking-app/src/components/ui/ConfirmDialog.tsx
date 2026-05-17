"use client";

import { useEffect, type ReactNode } from "react";
import { AlertOctagon, AlertTriangle, Info, Loader2 } from "lucide-react";
import { ghostBtnClass } from "@/lib/ui-styles";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  type?: "danger" | "warning" | "info";
  title: string;
  description: string | ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
}

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  type = "danger",
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  isLoading = false,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const iconWrap =
    type === "danger"
      ? "bg-rose-400/10 border border-rose-400/20"
      : type === "warning"
        ? "bg-amber-400/10 border border-amber-400/20"
        : "bg-violet-400/10 border border-violet-400/20";

  const confirmClass =
    type === "danger"
      ? "flex-1 rounded-xl bg-[#fb7185] py-2.5 font-[family-name:var(--font-syne)] text-[13px] font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#fd9aaa] disabled:opacity-50"
      : type === "warning"
        ? "flex-1 rounded-xl bg-[#f59e0b] py-2.5 font-[family-name:var(--font-syne)] text-[13px] font-semibold text-[#0a0a0f] transition-all hover:-translate-y-0.5 hover:bg-[#f7b731] disabled:opacity-50"
        : "flex-1 rounded-xl bg-[#7c6dfa] py-2.5 font-[family-name:var(--font-syne)] text-[13px] font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#9283fb] disabled:opacity-50";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-white/[0.09] bg-[#13131a] p-7 animate-scale-in"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <div
          className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${iconWrap}`}
        >
          {type === "danger" ? (
            <AlertOctagon color="#fb7185" size={26} />
          ) : type === "warning" ? (
            <AlertTriangle color="#f59e0b" size={26} />
          ) : (
            <Info color="#a89cfc" size={26} />
          )}
        </div>
        <h2 className="mb-2 text-center font-[family-name:var(--font-syne)] text-[17px] font-bold text-white">
          {title}
        </h2>
        <div className="mb-6 text-center text-[13px] leading-relaxed text-white/45">
          {description}
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            className={`${ghostBtnClass} flex-1`}
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`${confirmClass} flex items-center justify-center gap-2`}
            disabled={isLoading}
            onClick={() => void onConfirm()}
          >
            {isLoading ? <Loader2 className="animate-spin" size={16} /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

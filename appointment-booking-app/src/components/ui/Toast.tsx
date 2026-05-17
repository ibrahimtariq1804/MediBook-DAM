"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCcw,
  X,
  XCircle,
} from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastInput {
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  visible: boolean;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_TOASTS = 4;

function ToastIcon({ type }: { type: ToastType }) {
  const box = "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg";
  switch (type) {
    case "success":
      return (
        <div className={`${box} bg-green-400/[0.12]`}>
          <CheckCircle2 className="text-green-400" size={15} />
        </div>
      );
    case "error":
      return (
        <div className={`${box} bg-rose-400/[0.12]`}>
          <XCircle className="text-rose-400" size={15} />
        </div>
      );
    case "warning":
      return (
        <div className={`${box} bg-amber-400/[0.12]`}>
          <AlertTriangle className="text-amber-400" size={15} />
        </div>
      );
    case "info":
    default:
      return (
        <div className={`${box} bg-violet-400/[0.12]`}>
          <RefreshCcw className="text-violet-400" size={15} />
        </div>
      );
  }
}

function accentColor(type: ToastType): string {
  switch (type) {
    case "success":
      return "#4ade80";
    case "error":
      return "#fb7185";
    case "warning":
      return "#f59e0b";
    case "info":
    default:
      return "#7c6dfa";
  }
}

function borderClass(type: ToastType): string {
  switch (type) {
    case "success":
      return "border border-green-400/25";
    case "error":
      return "border border-rose-400/25";
    case "warning":
      return "border border-amber-400/25";
    case "info":
    default:
      return "border border-violet-400/25";
  }
}

function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="pointer-events-none fixed top-5 right-5 z-[9999] flex w-[300px] flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-3 ${borderClass(t.type)} bg-[rgba(10,10,15,0.97)] backdrop-blur-xl`}
          style={{
            animation: t.visible
              ? "toastIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both"
              : "toastOut 0.3s ease-in both",
          }}
        >
          <div
            className="absolute top-0 bottom-0 left-0 w-[3px] rounded-l-2xl"
            style={{ backgroundColor: accentColor(t.type) }}
          />
          <ToastIcon type={t.type} />
          <div className="min-w-0 flex-1">
            <p className="font-[family-name:var(--font-syne)] text-[13px] font-semibold text-[#e8e6f0]">
              {t.title}
            </p>
            {t.message ? (
              <p className="mt-0.5 text-[11px] text-white/40">{t.message}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="ml-1 cursor-pointer text-white/25 transition-colors hover:text-white/60"
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
          {t.visible ? (
            <div
              className="absolute right-0 bottom-0 left-0 h-[2px] rounded-bl-2xl"
              style={{
                backgroundColor: accentColor(t.type),
                animation: `progressShrink ${t.duration ?? 3500}ms linear forwards`,
              }}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissToast = useCallback(
    (id: string) => {
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, visible: false } : t))
      );
      setTimeout(() => removeToast(id), 300);
    },
    [removeToast]
  );

  const toast = useCallback(
    (input: ToastInput) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const duration = input.duration ?? 3500;
      const item: ToastItem = { ...input, id, visible: true, duration };

      setToasts((prev) => {
        const next = [...prev, item];
        return next.slice(-MAX_TOASTS);
      });

      setTimeout(() => dismissToast(id), duration);
    },
    [dismissToast]
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

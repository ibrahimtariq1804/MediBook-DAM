/** Shared Tailwind class strings for the MediBook dark design system */

export const inputClass =
  "w-full bg-white/[0.05] border border-white/[0.10] rounded-xl text-[#e8e6f0] placeholder:text-white/25 focus:border-[#7c6dfa] focus:ring-1 focus:ring-[#7c6dfa]/50 outline-none transition-all p-3 text-[14px] font-[family-name:var(--font-dm)]";

export const labelClass =
  "text-[12px] text-white/50 mb-1.5 block font-[family-name:var(--font-syne)] font-medium";

export const primaryBtnClass =
  "bg-[#7c6dfa] hover:bg-[#9283fb] text-white rounded-xl px-5 py-2.5 font-[family-name:var(--font-syne)] font-semibold text-[13px] transition-all hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-50 disabled:hover:translate-y-0";

export const ghostBtnClass =
  "border border-white/[0.08] bg-white/[0.04] text-white/55 rounded-xl px-5 py-2.5 hover:bg-white/[0.09] hover:text-white/80 transition-all font-[family-name:var(--font-syne)] font-semibold text-[13px]";

export const cardClass =
  "rounded-2xl border border-white/[0.07] bg-white/[0.03] backdrop-blur-sm hover:bg-white/[0.06] hover:border-white/[0.13] transition-all duration-200";

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function mapAppointmentStatus(dbStatus: string): string {
  switch (dbStatus) {
    case "Scheduled":
      return "Confirmed";
    case "Cancelled":
      return "Cancelled";
    case "Completed":
      return "Completed";
    case "NoShow":
      return "Pending";
    default:
      return dbStatus;
  }
}

export function statusBadgeClass(status: string): string {
  const base =
    "inline-block rounded-full px-3 py-0.5 text-[11px] font-medium border";
  switch (status) {
    case "Confirmed":
    case "Scheduled":
      return `${base} bg-teal-400/10 text-teal-400 border-teal-400/20`;
    case "Pending":
      return `${base} bg-amber-400/10 text-amber-400 border-amber-400/20`;
    case "Cancelled":
      return `${base} bg-rose-400/10 text-rose-400 border-rose-400/20`;
    case "Completed":
      return `${base} bg-green-400/10 text-green-400 border-green-400/20`;
    case "Refunded":
      return `${base} bg-violet-400/10 text-violet-400 border-violet-400/20`;
    default:
      return `${base} bg-white/5 text-white/50 border-white/10`;
  }
}

export function formatCurrency(amount: number): string {
  return `Rs. ${amount.toLocaleString()}`;
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  return "evening";
}

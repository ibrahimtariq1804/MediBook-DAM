/**
 * Maps between admin API status labels and app.Appointments.Status values.
 * DB constraint: Scheduled | Completed | Cancelled | NoShow
 */
export type AdminAppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Cancelled"
  | "Completed";

const VALID_ADMIN_STATUSES: AdminAppointmentStatus[] = [
  "Pending",
  "Confirmed",
  "Cancelled",
  "Completed",
];

export function isValidAdminStatus(value: string): value is AdminAppointmentStatus {
  return VALID_ADMIN_STATUSES.includes(value as AdminAppointmentStatus);
}

export function toDbStatus(status: AdminAppointmentStatus): string {
  switch (status) {
    case "Pending":
    case "Confirmed":
      return "Scheduled";
    case "Cancelled":
      return "Cancelled";
    case "Completed":
      return "Completed";
    default:
      return "Scheduled";
  }
}

export function toDisplayStatus(
  dbStatus: string,
  paymentStatus?: string | null
): AdminAppointmentStatus {
  if (dbStatus === "Cancelled") return "Cancelled";
  if (dbStatus === "Completed") return "Completed";
  if (dbStatus === "NoShow") return "Pending";
  if (dbStatus === "Scheduled" && paymentStatus === "Completed") return "Confirmed";
  return "Pending";
}

export function statusBadgeClass(status: AdminAppointmentStatus): string {
  switch (status) {
    case "Pending":
      return "bg-yellow-100 text-yellow-800";
    case "Confirmed":
      return "bg-green-100 text-green-800";
    case "Cancelled":
      return "bg-red-100 text-red-800";
    case "Completed":
      return "bg-slate-100 text-slate-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

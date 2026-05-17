import type { AdminAppointmentStatus } from "@/lib/status-map";

export interface AdminStatsResponse {
  todayAppointments: number;
  weekAppointments: number;
  monthAppointments: number;
  totalUsers: number;
  totalRevenue: number;
  pendingRefunds: number;
  recentAppointments: AdminRecentAppointment[];
}

export interface AdminRecentAppointment {
  appointmentId: number;
  patientName: string;
  email: string;
  staffName: string;
  serviceName: string;
  appointmentDate: string;
  appointmentStatus: AdminAppointmentStatus;
  amount: number | null;
}

export interface AdminAppointmentRow {
  appointmentId: number;
  patientName: string;
  patientEmail: string;
  staffName: string;
  serviceName: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentStatus: AdminAppointmentStatus;
  paymentStatus: string | null;
  amount: number | null;
  createdAt: string;
}

export interface AdminAppointmentsListResponse {
  appointments: AdminAppointmentRow[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminUserRow {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  appointmentCount: number;
  joinedDate: string;
}

export interface AdminUsersResponse {
  users: AdminUserRow[];
}

export interface AdminPatchAppointmentBody {
  status: AdminAppointmentStatus;
}

export interface ApiErrorResponse {
  error: string;
}

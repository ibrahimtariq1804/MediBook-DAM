import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getPool } from "@/lib/db";
import { toDisplayStatus } from "@/lib/status-map";
import type { AdminStatsResponse, AdminRecentAppointment } from "@/types/admin";

interface StatsRow {
  todayAppointments: number;
  weekAppointments: number;
  monthAppointments: number;
  totalUsers: number;
  totalRevenue: number | null;
  pendingRefunds: number;
}

interface RecentRow {
  AppointmentId: number;
  PatientName: string;
  Email: string;
  StaffName: string;
  ServiceName: string;
  AppointmentDate: Date;
  DbStatus: string;
  PaymentStatus: string | null;
  Amount: number | null;
}

export async function GET() {
  try {
    const authResult = await requireAdmin();
    if ("response" in authResult) {
      return authResult.response;
    }

    const pool = await getPool();

    const statsResult = await pool.request().query<StatsRow>(`
      SELECT
        (SELECT COUNT(*) FROM app.Appointments
         WHERE AppointmentDate = CAST(GETDATE() AS DATE)) AS todayAppointments,
        (SELECT COUNT(*) FROM app.Appointments
         WHERE AppointmentDate >= DATEADD(DAY, -7, CAST(GETDATE() AS DATE))) AS weekAppointments,
        (SELECT COUNT(*) FROM app.Appointments
         WHERE AppointmentDate >= DATEADD(DAY, -30, CAST(GETDATE() AS DATE))) AS monthAppointments,
        (SELECT COUNT(*) FROM app.Users) AS totalUsers,
        (SELECT ISNULL(SUM(Amount), 0) FROM app.Payments
         WHERE Status = N'Completed') AS totalRevenue,
        (SELECT COUNT(*) FROM app.Payments
         WHERE Status = N'Refunded') AS pendingRefunds
    `);

    const stats = statsResult.recordset[0];

    const recentResult = await pool.request().query<RecentRow>(`
      SELECT TOP 10
        a.AppointmentId,
        u.FirstName + N' ' + u.LastName AS PatientName,
        u.Email,
        s.FirstName + N' ' + s.LastName AS StaffName,
        sv.ServiceName,
        a.AppointmentDate,
        a.Status AS DbStatus,
        p.Status AS PaymentStatus,
        p.Amount
      FROM app.Appointments a
      INNER JOIN app.Users u ON u.UserId = a.UserId
      INNER JOIN app.Staff s ON s.StaffId = a.StaffId
      INNER JOIN app.Services sv ON sv.ServiceId = a.ServiceId
      LEFT JOIN app.Payments p ON p.AppointmentId = a.AppointmentId
      ORDER BY a.CreatedAt DESC, a.AppointmentId DESC
    `);

    const recentAppointments: AdminRecentAppointment[] =
      recentResult.recordset.map((row) => ({
        appointmentId: row.AppointmentId,
        patientName: row.PatientName,
        email: row.Email,
        staffName: row.StaffName,
        serviceName: row.ServiceName,
        appointmentDate:
          row.AppointmentDate instanceof Date
            ? row.AppointmentDate.toISOString().slice(0, 10)
            : String(row.AppointmentDate).slice(0, 10),
        appointmentStatus: toDisplayStatus(row.DbStatus, row.PaymentStatus),
        amount: row.Amount ?? null,
      }));

    const payload: AdminStatsResponse = {
      todayAppointments: stats?.todayAppointments ?? 0,
      weekAppointments: stats?.weekAppointments ?? 0,
      monthAppointments: stats?.monthAppointments ?? 0,
      totalUsers: stats?.totalUsers ?? 0,
      totalRevenue: Number(stats?.totalRevenue ?? 0),
      pendingRefunds: stats?.pendingRefunds ?? 0,
      recentAppointments,
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Admin stats error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch admin stats";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

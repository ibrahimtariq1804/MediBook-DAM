import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getPool } from "@/lib/db";
import { toDisplayStatus } from "@/lib/status-map";
import type {
  AdminAppointmentRow,
  AdminAppointmentsListResponse,
} from "@/types/admin";
import sql from "mssql";

interface AppointmentDbRow {
  AppointmentId: number;
  PatientName: string;
  PatientEmail: string;
  StaffName: string;
  ServiceName: string;
  AppointmentDate: Date;
  StartTime: string;
  EndTime: string;
  DbStatus: string;
  PaymentStatus: string | null;
  Amount: number | null;
  CreatedAt: Date;
}

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAdmin();
    if ("response" in authResult) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10) || 20)
    );
    const offset = (page - 1) * limit;

    const pool = await getPool();

    const countResult = await pool.request().query<{ total: number }>(`
      SELECT COUNT(*) AS total FROM app.Appointments
    `);
    const total = countResult.recordset[0]?.total ?? 0;

    const listResult = await pool
      .request()
      .input("Offset", sql.Int, offset)
      .input("Limit", sql.Int, limit)
      .query<AppointmentDbRow>(`
        SELECT
          a.AppointmentId,
          u.FirstName + N' ' + u.LastName AS PatientName,
          u.Email AS PatientEmail,
          s.FirstName + N' ' + s.LastName AS StaffName,
          sv.ServiceName,
          a.AppointmentDate,
          CONVERT(VARCHAR(8), a.StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(8), a.EndTime, 108) AS EndTime,
          a.Status AS DbStatus,
          p.Status AS PaymentStatus,
          p.Amount,
          a.CreatedAt
        FROM app.Appointments a
        INNER JOIN app.Users u ON u.UserId = a.UserId
        INNER JOIN app.Staff s ON s.StaffId = a.StaffId
        INNER JOIN app.Services sv ON sv.ServiceId = a.ServiceId
        LEFT JOIN app.Payments p ON p.AppointmentId = a.AppointmentId
        ORDER BY a.CreatedAt DESC, a.AppointmentId DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const appointments: AdminAppointmentRow[] = listResult.recordset.map(
      (row) => ({
        appointmentId: row.AppointmentId,
        patientName: row.PatientName,
        patientEmail: row.PatientEmail,
        staffName: row.StaffName,
        serviceName: row.ServiceName,
        appointmentDate:
          row.AppointmentDate instanceof Date
            ? row.AppointmentDate.toISOString().slice(0, 10)
            : String(row.AppointmentDate).slice(0, 10),
        startTime: row.StartTime,
        endTime: row.EndTime,
        appointmentStatus: toDisplayStatus(row.DbStatus, row.PaymentStatus),
        paymentStatus: row.PaymentStatus,
        amount: row.Amount ?? null,
        createdAt:
          row.CreatedAt instanceof Date
            ? row.CreatedAt.toISOString()
            : String(row.CreatedAt),
      })
    );

    const payload: AdminAppointmentsListResponse = {
      appointments,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    };

    return NextResponse.json(payload);
  } catch (error) {
    console.error("Admin appointments list error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch appointments";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

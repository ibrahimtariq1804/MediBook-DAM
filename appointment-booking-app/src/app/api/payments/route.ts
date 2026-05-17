import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPool } from "@/lib/db";
import type {
  CreatePaymentBody,
  CreatePaymentResponse,
  PaymentMethod,
  PaymentsListResponse,
  PendingAppointmentPayment,
  UserPayment,
} from "@/types/payments";
import sql from "mssql";

const VALID_METHODS: PaymentMethod[] = ["Cash", "Card", "Online"];

interface PaymentDbRow {
  PaymentId: number;
  AppointmentId: number;
  Amount: number;
  PaymentStatus: string;
  PaymentMethod: string;
  ServiceName: string;
  StaffName: string;
  AppointmentDate: Date;
  AppointmentStatus: string;
  CreatedAt: Date;
}

interface PendingDbRow {
  AppointmentId: number;
  ServiceName: string;
  StaffName: string;
  AppointmentDate: Date;
  AppointmentStatus: string;
  SuggestedAmount: number;
}

function formatDate(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function formatDateTime(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value);
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = parseInt(session.user.id, 10);
    const pool = await getPool();

    const paymentsResult = await pool
      .request()
      .input("UserId", sql.Int, userId)
      .query<PaymentDbRow>(`
        SELECT
          p.PaymentId,
          p.AppointmentId,
          p.Amount,
          p.Status AS PaymentStatus,
          p.PaymentMethod,
          sv.ServiceName,
          s.FirstName + N' ' + s.LastName AS StaffName,
          a.AppointmentDate,
          a.Status AS AppointmentStatus,
          p.CreatedAt
        FROM app.Payments p
        INNER JOIN app.Appointments a ON a.AppointmentId = p.AppointmentId
        INNER JOIN app.Services sv ON sv.ServiceId = a.ServiceId
        INNER JOIN app.Staff s ON s.StaffId = a.StaffId
        WHERE a.UserId = @UserId
        ORDER BY p.CreatedAt DESC, p.PaymentId DESC
      `);

    const payments: UserPayment[] = paymentsResult.recordset.map((row) => ({
      paymentId: row.PaymentId,
      appointmentId: row.AppointmentId,
      amount: Number(row.Amount),
      paymentStatus: row.PaymentStatus,
      paymentMethod: row.PaymentMethod,
      serviceName: row.ServiceName,
      staffName: row.StaffName,
      appointmentDate: formatDate(row.AppointmentDate),
      appointmentStatus: row.AppointmentStatus,
      createdAt: formatDateTime(row.CreatedAt),
    }));

    const pendingResult = await pool
      .request()
      .input("UserId", sql.Int, userId)
      .query<PendingDbRow>(`
        SELECT
          a.AppointmentId,
          sv.ServiceName,
          st.FirstName + N' ' + st.LastName AS StaffName,
          a.AppointmentDate,
          a.Status AS AppointmentStatus,
          sv.BasePrice AS SuggestedAmount
        FROM app.Appointments a
        INNER JOIN app.Services sv ON sv.ServiceId = a.ServiceId
        INNER JOIN app.Staff st ON st.StaffId = a.StaffId
        WHERE a.UserId = @UserId
          AND a.Status NOT IN (N'Cancelled')
          AND NOT EXISTS (
            SELECT 1
            FROM app.Payments p
            WHERE p.AppointmentId = a.AppointmentId
          )
        ORDER BY a.AppointmentDate DESC, a.AppointmentId DESC
      `);

    const pendingAppointments: PendingAppointmentPayment[] =
      pendingResult.recordset.map((row) => ({
        appointmentId: row.AppointmentId,
        serviceName: row.ServiceName,
        staffName: row.StaffName,
        appointmentDate: formatDate(row.AppointmentDate),
        appointmentStatus: row.AppointmentStatus,
        suggestedAmount: Number(row.SuggestedAmount),
      }));

    const payload: PaymentsListResponse = { payments, pendingAppointments };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Payments GET error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch payments";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await request.json()) as CreatePaymentBody;
    const appointmentId = parseInt(String(body.appointmentId), 10);
    const amount = parseFloat(String(body.amount));
    const paymentMethod = body.paymentMethod;

    if (isNaN(appointmentId) || isNaN(amount) || amount < 0) {
      return NextResponse.json(
        { error: "Valid appointmentId and amount are required" },
        { status: 400 }
      );
    }

    if (!paymentMethod || !VALID_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { error: "paymentMethod must be Cash, Card, or Online" },
        { status: 400 }
      );
    }

    const userId = parseInt(session.user.id, 10);
    const pool = await getPool();

    const aptCheck = await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .input("UserId", sql.Int, userId)
      .query<{ AppointmentId: number }>(`
        SELECT AppointmentId
        FROM app.Appointments
        WHERE AppointmentId = @AppointmentId
          AND UserId = @UserId
          AND Status NOT IN (N'Cancelled')
      `);

    if (!aptCheck.recordset[0]) {
      return NextResponse.json(
        { error: "Appointment not found or not eligible for payment" },
        { status: 404 }
      );
    }

    const existing = await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .query<{ PaymentId: number; Status: string }>(`
        SELECT TOP 1 PaymentId, Status
        FROM app.Payments
        WHERE AppointmentId = @AppointmentId
        ORDER BY PaymentId DESC
      `);

    const existingPayment = existing.recordset[0];

    if (existingPayment?.Status === "Completed") {
      return NextResponse.json(
        { error: "This appointment already has a completed payment" },
        { status: 400 }
      );
    }

    let paymentId: number;

    if (existingPayment?.Status === "Pending") {
      await pool
        .request()
        .input("PaymentId", sql.Int, existingPayment.PaymentId)
        .input("Amount", sql.Decimal(10, 2), amount)
        .input("PaymentMethod", sql.VarChar(50), paymentMethod)
        .query(`
          UPDATE app.Payments
          SET
            Amount = @Amount,
            PaymentMethod = @PaymentMethod,
            Status = N'Completed',
            PaidAt = GETDATE()
          WHERE PaymentId = @PaymentId
        `);
      paymentId = existingPayment.PaymentId;
    } else {
      const insertResult = await pool
        .request()
        .input("AppointmentId", sql.Int, appointmentId)
        .input("Amount", sql.Decimal(10, 2), amount)
        .input("PaymentMethod", sql.VarChar(50), paymentMethod)
        .query<{ PaymentId: number }>(`
          INSERT INTO app.Payments (
            AppointmentId, Amount, PaymentMethod, Status, PaidAt
          )
          OUTPUT INSERTED.PaymentId
          VALUES (
            @AppointmentId, @Amount, @PaymentMethod, N'Completed', GETDATE()
          )
        `);
      paymentId = insertResult.recordset[0].PaymentId;
    }

    const payload: CreatePaymentResponse = { paymentId, success: true };
    return NextResponse.json(payload, { status: 201 });
  } catch (error) {
    console.error("Payments POST error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create payment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

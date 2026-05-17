import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getPool } from "@/lib/db";
import { isValidAdminStatus, toDbStatus } from "@/lib/status-map";
import type { AdminPatchAppointmentBody } from "@/types/admin";
import sql from "mssql";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAdmin();
    if ("response" in authResult) {
      return authResult.response;
    }

    const { id } = await params;
    const appointmentId = parseInt(id, 10);
    if (isNaN(appointmentId)) {
      return NextResponse.json({ error: "Invalid appointment ID" }, { status: 400 });
    }

    const body = (await request.json()) as AdminPatchAppointmentBody;
    if (!body?.status || !isValidAdminStatus(body.status)) {
      return NextResponse.json(
        {
          error:
            "Invalid status. Allowed: Pending, Confirmed, Cancelled, Completed",
        },
        { status: 400 }
      );
    }

    const dbStatus = toDbStatus(body.status);
    const pool = await getPool();

    const exists = await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .query<{ found: number }>(`
        SELECT 1 AS found FROM app.Appointments WHERE AppointmentId = @AppointmentId
      `);

    if (!exists.recordset[0]) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .input("Status", sql.VarChar(20), dbStatus)
      .query(`
        UPDATE app.Appointments
        SET Status = @Status, UpdatedAt = GETDATE()
        WHERE AppointmentId = @AppointmentId
      `);

    if (body.status === "Cancelled") {
      await pool
        .request()
        .input("AppointmentId", sql.Int, appointmentId)
        .query(`
          UPDATE app.Payments
          SET Status = N'Refunded', UpdatedAt = GETDATE()
          WHERE AppointmentId = @AppointmentId
            AND Status = N'Completed'
        `);

      await pool
        .request()
        .input("AppointmentId", sql.Int, appointmentId)
        .query(`
          UPDATE app.TimeSlots
          SET IsBooked = 0
          WHERE TimeSlotId = (
            SELECT TimeSlotId FROM app.Appointments WHERE AppointmentId = @AppointmentId
          )
        `);
    }

    return NextResponse.json({
      success: true,
      appointmentId,
      appointmentStatus: body.status,
    });
  } catch (error) {
    console.error("Admin patch appointment error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update appointment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAdmin();
    if ("response" in authResult) {
      return authResult.response;
    }

    const { id } = await params;
    const appointmentId = parseInt(id, 10);
    if (isNaN(appointmentId)) {
      return NextResponse.json({ error: "Invalid appointment ID" }, { status: 400 });
    }

    const pool = await getPool();

    const apt = await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .query<{ TimeSlotId: number }>(`
        SELECT TimeSlotId FROM app.Appointments WHERE AppointmentId = @AppointmentId
      `);

    if (!apt.recordset[0]) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    const timeSlotId = apt.recordset[0].TimeSlotId;

    await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .query(`DELETE FROM app.Payments WHERE AppointmentId = @AppointmentId`);

    await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .query(`DELETE FROM app.Appointments WHERE AppointmentId = @AppointmentId`);

    await pool
      .request()
      .input("TimeSlotId", sql.Int, timeSlotId)
      .query(`
        UPDATE app.TimeSlots SET IsBooked = 0 WHERE TimeSlotId = @TimeSlotId
      `);

    return NextResponse.json({ success: true, appointmentId });
  } catch (error) {
    console.error("Admin delete appointment error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete appointment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

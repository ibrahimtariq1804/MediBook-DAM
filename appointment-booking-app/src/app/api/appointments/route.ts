import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPool } from "@/lib/db";
import sql from "mssql";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const fromDate = searchParams.get("fromDate") ?? undefined;
    const toDate = searchParams.get("toDate") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const pool = await getPool();
    const result = await pool
      .request()
      .input("UserId", sql.Int, parseInt(session.user.id, 10))
      .input("FromDate", sql.Date, fromDate || null)
      .input("ToDate", sql.Date, toDate || null)
      .input("Status", sql.VarChar(20), status || null)
      .execute("app.usp_GetUserAppointments");

    return NextResponse.json(result.recordset);
  } catch (error) {
    console.error("Appointments fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch appointments" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { staffId, serviceId, timeSlotId, notes } = body;

    if (!staffId || !serviceId || !timeSlotId) {
      return NextResponse.json(
        { error: "staffId, serviceId, and timeSlotId are required" },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("UserId", sql.Int, parseInt(session.user.id, 10))
      .input("StaffId", sql.Int, parseInt(staffId, 10))
      .input("ServiceId", sql.Int, parseInt(serviceId, 10))
      .input("TimeSlotId", sql.Int, parseInt(timeSlotId, 10))
      .input("Notes", sql.NVarChar(500), notes ?? null)
      .output("AppointmentId", sql.Int)
      .output("ErrorMessage", sql.NVarChar(500))
      .execute("app.usp_BookAppointment");

    const output = result.output as { AppointmentId?: number; ErrorMessage?: string };
    if (output.ErrorMessage) {
      return NextResponse.json(
        { error: output.ErrorMessage },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      appointmentId: output.AppointmentId,
    });
  } catch (error) {
    console.error("Book appointment error:", error);
    return NextResponse.json({ error: "Booking failed" }, { status: 500 });
  }
}

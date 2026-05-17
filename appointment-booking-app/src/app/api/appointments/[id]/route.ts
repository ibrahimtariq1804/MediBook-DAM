import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPool } from "@/lib/db";
import sql from "mssql";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const appointmentId = parseInt(id, 10);
    if (isNaN(appointmentId)) {
      return NextResponse.json({ error: "Invalid appointment ID" }, { status: 400 });
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("AppointmentId", sql.Int, appointmentId)
      .input("UserId", sql.Int, parseInt(session.user.id, 10))
      .output("Success", sql.Bit)
      .output("ErrorMessage", sql.NVarChar(500))
      .execute("app.usp_CancelAppointment");

    const output = result.output as { Success?: boolean; ErrorMessage?: string };
    if (!output.Success) {
      return NextResponse.json(
        { error: output.ErrorMessage ?? "Cancellation failed" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, message: "Appointment cancelled" });
  } catch (error) {
    console.error("Cancel appointment error:", error);
    return NextResponse.json({ error: "Cancellation failed" }, { status: 500 });
  }
}

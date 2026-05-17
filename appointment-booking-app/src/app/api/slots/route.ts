import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import sql from "mssql";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const staffId = searchParams.get("staffId");
    const date = searchParams.get("date");

    if (!staffId || !date) {
      return NextResponse.json(
        { error: "staffId and date are required" },
        { status: 400 }
      );
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("StaffId", sql.Int, parseInt(staffId, 10))
      .input("SlotDate", sql.Date, date)
      .execute("app.usp_GetAvailableSlots");

    return NextResponse.json(result.recordset);
  } catch (error) {
    console.error("Slots fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch slots" }, { status: 500 });
  }
}

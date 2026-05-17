import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceId = searchParams.get("serviceId");

    let sqlText = `
      SELECT s.StaffId, s.FirstName, s.LastName, s.Email, s.Specialization
      FROM app.Staff s
      WHERE s.IsActive = 1
    `;
    const params: Record<string, unknown> = {};

    if (serviceId) {
      sqlText += ` AND EXISTS (
        SELECT 1 FROM app.StaffServices ss
        WHERE ss.StaffId = s.StaffId AND ss.ServiceId = @ServiceId AND ss.IsAvailable = 1
      )`;
      params.ServiceId = parseInt(serviceId, 10);
    }

    sqlText += " ORDER BY s.LastName, s.FirstName";

    const rows = await query<Array<{ StaffId: number; FirstName: string; LastName: string; Email: string; Specialization: string | null }>>(
      sqlText,
      Object.keys(params).length ? params : undefined
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Staff fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch staff" }, { status: 500 });
  }
}

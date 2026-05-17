import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  try {
    const rows = await query<Array<{ ServiceId: number; ServiceName: string; Description: string | null; DurationMinutes: number; BasePrice: number }>>(
      "SELECT ServiceId, ServiceName, Description, DurationMinutes, BasePrice FROM app.Services WHERE IsActive = 1 ORDER BY ServiceName"
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("Services fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch services" }, { status: 500 });
  }
}

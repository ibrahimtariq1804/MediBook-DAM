import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getPool } from "@/lib/db";
import type { AdminUserRow, AdminUsersResponse } from "@/types/admin";

interface UserDbRow {
  UserId: number;
  FullName: string;
  Email: string;
  RoleName: string;
  AppointmentCount: number;
  JoinedDate: Date;
}

export async function GET() {
  try {
    const authResult = await requireAdmin();
    if ("response" in authResult) {
      return authResult.response;
    }

    const pool = await getPool();

    const result = await pool.request().query<UserDbRow>(`
      SELECT
        u.UserId,
        u.FirstName + N' ' + u.LastName AS FullName,
        u.Email,
        r.RoleName,
        (SELECT COUNT(*) FROM app.Appointments a WHERE a.UserId = u.UserId) AS AppointmentCount,
        u.CreatedAt AS JoinedDate
      FROM app.Users u
      INNER JOIN app.Roles r ON r.RoleId = u.RoleId
      ORDER BY u.CreatedAt DESC, u.UserId DESC
    `);

    const users: AdminUserRow[] = result.recordset.map((row) => ({
      userId: row.UserId,
      fullName: row.FullName,
      email: row.Email,
      role: row.RoleName.toLowerCase(),
      appointmentCount: row.AppointmentCount,
      joinedDate:
        row.JoinedDate instanceof Date
          ? row.JoinedDate.toISOString().slice(0, 10)
          : String(row.JoinedDate).slice(0, 10),
    }));

    const payload: AdminUsersResponse = { users };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Admin users error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch users";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

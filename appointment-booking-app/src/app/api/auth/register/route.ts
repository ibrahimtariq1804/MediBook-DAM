import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getPool } from "@/lib/db";
import sql from "mssql";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { email, password, firstName, lastName, phone } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 10);

    const pool = await getPool();
    const result = await pool
      .request()
      .input("Email", sql.VarChar(255), email)
      .input("PasswordHash", sql.VarChar(255), passwordHash)
      .input("FirstName", sql.VarChar(100), firstName)
      .input("LastName", sql.VarChar(100), lastName)
      .input("Phone", sql.VarChar(20), phone ?? null)
      .input("RoleId", sql.Int, 1)
      .output("UserId", sql.Int)
      .output("ErrorMessage", sql.NVarChar(500))
      .execute("app.usp_RegisterUser");

    const output = result.output as { UserId?: number; ErrorMessage?: string };
    if (output.ErrorMessage) {
      return NextResponse.json(
        { error: output.ErrorMessage },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      userId: output.UserId,
      message: "Registration successful",
    });
  } catch (error) {
    console.error("Register error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    const isDev = process.env.NODE_ENV === "development";
    return NextResponse.json(
      {
        error: "Registration failed",
        ...(isDev && { detail: message }),
      },
      { status: 500 }
    );
  }
}

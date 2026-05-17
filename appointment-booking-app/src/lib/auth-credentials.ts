/**
 * Credentials verification — loaded only on sign-in (not sign-out).
 * Keeps mssql/bcrypt out of the hot path for session/signOut routes.
 */
import bcrypt from "bcryptjs";
import sql from "mssql";
import { getPool } from "./db";

export async function verifyCredentials(emailRaw: string, password: string) {
  try {
    const email = emailRaw.trim().toLowerCase();
    const pool = await getPool();
    const result = await pool
      .request()
      .input("Email", sql.VarChar(255), email)
      .query(
        `SELECT UserId, Email, PasswordHash, FirstName, LastName, RoleId, IsActive
         FROM app.Users
         WHERE LOWER(Email) = @Email AND IsActive = 1`
      );

    const user = result.recordset[0];
    if (!user?.PasswordHash || user.PasswordHash.includes("placeholder")) {
      return null;
    }

    const valid = await bcrypt.compare(password, user.PasswordHash);
    if (!valid) {
      return null;
    }

    const roleId = user.RoleId as number;
    const role = roleId === 3 ? "admin" : roleId === 2 ? "staff" : "customer";

    return {
      id: String(user.UserId),
      email: user.Email,
      name: `${user.FirstName} ${user.LastName}`,
      roleId,
      role,
    };
  } catch (err) {
    console.error("Auth error:", err);
    return null;
  }
}

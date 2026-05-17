/**
 * Run once after database seed to set real bcrypt hash for admin user.
 * Usage: node scripts/seed-admin-password.js
 * Requires: npm install mssql bcryptjs
 */
require("dotenv").config({ path: ".env.local" });
const sql = require("mssql");
const bcrypt = require("bcryptjs");

const config = {
  server: process.env.DATABASE_SERVER || "localhost",
  database: process.env.DATABASE_NAME || "AppointmentBookingDB",
  user: process.env.DATABASE_USER || "sa",
  password: process.env.DATABASE_PASSWORD,
  options: { encrypt: true, trustServerCertificate: true },
};

async function run() {
  try {
    const hash = await bcrypt.hash("Admin@123", 10);
    const pool = await sql.connect(config);
    await pool.request()
      .input("Email", sql.VarChar(255), "admin@booking.com")
      .input("PasswordHash", sql.VarChar(255), hash)
      .query("UPDATE app.Users SET PasswordHash = @PasswordHash WHERE Email = @Email");
    console.log("Admin password updated. Login: admin@booking.com / Admin@123");
  } catch (err) {
    console.error(err);
  } finally {
    sql.close();
  }
}

run();

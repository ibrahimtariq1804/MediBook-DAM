/**
 * Set bcrypt passwords for all seed users
 * Run: node scripts/seed-all-passwords.js
 */
require("dotenv").config({ path: ".env.local" });
const sql = require("mssql");
const bcrypt = require("bcryptjs");

const users = [
  { email: "admin@booking.com", password: "Admin@123" },
  { email: "asnir@example.com", password: "Customer@123" },
  { email: "ibrahim@example.com", password: "Customer@123" },
];

const config = {
  server: process.env.DATABASE_SERVER || "localhost",
  database: process.env.DATABASE_NAME || "AppointmentBookingDB",
  user: process.env.DATABASE_USER || "app_booking",
  password: process.env.DATABASE_PASSWORD,
  options: { encrypt: false, trustServerCertificate: true },
};

async function run() {
  const pool = await sql.connect(config);
  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    await pool
      .request()
      .input("Email", sql.VarChar(255), u.email)
      .input("Hash", sql.VarChar(255), hash)
      .query("UPDATE app.Users SET PasswordHash = @Hash WHERE Email = @Email");
    console.log(`Updated: ${u.email} / ${u.password}`);
  }
  await pool.close();
  console.log("Done.");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

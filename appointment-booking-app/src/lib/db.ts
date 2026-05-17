/**
 * SQL Server database connection pool
 */
import sql from "mssql";

const useWindowsAuth = process.env.DATABASE_USE_WINDOWS_AUTH === "true";

const config: sql.config = {
  server: process.env.DATABASE_SERVER ?? "localhost",
  database: process.env.DATABASE_NAME ?? "AppointmentBookingDB",
  user: useWindowsAuth ? undefined : (process.env.DATABASE_USER ?? "app_booking"),
  password: useWindowsAuth ? undefined : (process.env.DATABASE_PASSWORD ?? ""),
  options: {
    encrypt: process.env.DATABASE_ENCRYPT === "true",
    trustServerCertificate: true,
    enableArithAbort: true,
    instanceName: process.env.DATABASE_INSTANCE || undefined,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

const globalForDb = globalThis as typeof globalThis & {
  __medibookSqlPool?: sql.ConnectionPool | null;
};

let pool: sql.ConnectionPool | null = globalForDb.__medibookSqlPool ?? null;

export async function getPool(): Promise<sql.ConnectionPool> {
  if (pool?.connected) return pool;
  pool = await sql.connect(config);
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__medibookSqlPool = pool;
  }
  return pool;
}

export async function query<T = sql.IRecordSet<unknown>>(
  queryText: string,
  params?: Record<string, unknown>
): Promise<T> {
  const p = await getPool();
  const request = p.request();
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      request.input(key, value);
    }
  }
  const result = await request.query(queryText);
  return result.recordset as T;
}

export { sql };

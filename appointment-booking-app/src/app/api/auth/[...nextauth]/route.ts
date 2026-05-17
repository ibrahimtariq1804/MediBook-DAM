import { handlers } from "@/lib/auth";

export const runtime = "nodejs"; // Required for mssql / SQL Server

export const { GET, POST } = handlers;

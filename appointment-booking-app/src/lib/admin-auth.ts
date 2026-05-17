import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export type AdminSession = {
  user: {
    id: string;
    email?: string | null;
    name?: string | null;
    role: string;
    roleId?: number;
  };
};

export function roleIdToName(roleId: number): string {
  switch (roleId) {
    case 3:
      return "admin";
    case 2:
      return "staff";
    default:
      return "customer";
  }
}

export async function requireAdmin(): Promise<
  { session: AdminSession } | { response: NextResponse }
> {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;

  if (!session?.user?.id || role !== "admin") {
    return {
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return {
    session: session as AdminSession,
  };
}

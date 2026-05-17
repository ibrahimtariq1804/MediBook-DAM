import "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    roleId?: number;
    role?: string;
  }
  interface Session {
    user: User & {
      id: string;
      roleId?: number;
      role?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    roleId?: number;
    role?: string;
  }
}

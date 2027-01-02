import { DefaultSession } from "next-auth";

// Extend next-auth types so session.user carries our role/avatar (used by guards).
declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role?: "ADMIN" | "AUTHOR" | "READER";
      avatarUrl?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "ADMIN" | "AUTHOR" | "READER";
    avatarUrl?: string;
  }
}

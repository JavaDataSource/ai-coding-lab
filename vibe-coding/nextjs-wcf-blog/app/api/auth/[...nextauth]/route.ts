import NextAuth from "next-auth";
import { authOptions } from "@/lib/nextauth";

// T005 — NextAuth route handler (FR-001/FR-002).
// App Router route handlers MUST be used for all server APIs (Constitution II).
const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

"use client";

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";
import type { ReactNode } from "react";

// Client wrapper so the next-auth session context (a React Context) can be
// instantiated. Root layout is a Server Component and cannot host the
// provider directly.
export default function SessionProvider({ children }: { children: ReactNode }) {
  return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>;
}

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GitHubProvider from "next-auth/providers/github";
import { prisma } from "./prisma";
import { isFirstUser, roleForNewUser } from "./auth";
import bcrypt from "bcryptjs";

/**
 * NextAuth config (T005, FR-001/FR-002, research R2).
 * Providers: GitHub (OAuth) + Credentials (email/password).
 * Session strategy: JWT (stateless, Vercel-friendly).
 *
 * On first sign-in the user is assigned the ADMIN role; every later user is
 * assigned READER (FR-004/FR-004a). The role is resolved here and stored on
 * the Prisma User row so later lookups don't need to re-derive it.
 */
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login" },
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID ?? "",
      clientSecret: process.env.GITHUB_SECRET ?? "",
      allowDangerousEmailAccountCreation: true,
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(creds) {
        const email = creds?.email;
        const password = creds?.password;
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;
        return { id: user.id, name: user.name, email: user.email ?? undefined };
      },
    }),
  ],
  callbacks: {
    async jwt(params) {
      // On first sign-in ensure the Prisma row exists and assign role.
      if (params.user && !params.token.sub) {
        const { email, name, id } = params.user;
        let dbUser = await prisma.user.findFirst({
          where: {
            OR: [
              id ? { id } : {},
              email ? { email } : {},
            ],
          },
        });
        if (!dbUser) {
          const first = await isFirstUser();
          dbUser = await prisma.user.create({
            data: {
              name: name ?? "User",
              email: email ?? null,
              role: roleForNewUser(first),
            },
          });
        }
        params.token.sub = dbUser.id;
        params.token.role = dbUser.role;
        params.token.name = dbUser.name;
      }
      if (params.token.sub) {
        const dbUser = await prisma.user.findUnique({
          where: { id: params.token.sub },
        });
        if (dbUser) {
          params.token.role = dbUser.role;
          params.token.name = dbUser.name;
          params.token.avatarUrl = dbUser.avatarUrl ?? undefined;
        }
      }
      return params.token;
    },
    async session(session, token) {
      if (token.sub) (session.user as Record<string, unknown>).id = token.sub;
      (session.user as Record<string, unknown>).role = token.role;
      (session.user as Record<string, unknown>).avatarUrl = token.avatarUrl;
      return session;
    },
  },
  events: {
    async signIn(message) {
      // Ensure the Prisma row exists and has the right role on first sign-in.
      const dbUser = await prisma.user.findFirst({
        where: {
          OR: [{ id: message.user.id }, { email: message.user.email ?? "" }],
        },
      });
      if (!dbUser) {
        const first = await isFirstUser();
        await prisma.user.create({
          data: {
            name: message.user.name ?? "User",
            email: message.user.email ?? null,
            role: roleForNewUser(first),
            avatarUrl: message.user.image ?? null,
          },
        });
      }
    },
  },
};

import { getServerSession } from "next-auth";
import type { Role } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Role helpers (T008, FR-004/FR-004a/FR-006/FR-007).
 * - getCurrentUser(): returns the signed-in user, or null.
 * - isAdmin(): true only for ADMIN.
 * - isFirstUser(): true when the User table is empty → next account becomes ADMIN.
 * - canManagePost(): owner (author/admin) OR any admin.
 */

export interface DbUser {
  id: string;
  email: string | null;
  name: string;
  role: Role;
  avatarUrl: string | null;
}

type SessionUser = DbUser | null;

export async function getCurrentUser(): Promise<SessionUser> {
  const session = await getServerSession();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, role: true, avatarUrl: true },
  });
}

export function isAdmin(user: SessionUser): boolean {
  return user?.role === "ADMIN";
}

export async function isFirstUser(): Promise<boolean> {
  return (await prisma.user.count()) === 0;
}

export async function canManagePost(user: SessionUser, postAuthorId: string): Promise<boolean> {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.role === "AUTHOR") return user.id === postAuthorId;
  return false;
}

/**
 * Comment moderation (comment-system design §4).
 *
 * A comment can be moderated (hidden or deleted) by:
 * - an ADMIN (any comment), OR
 * - the comment's author (comment.authorId === user.id) — account holders only.
 *
 * Guest comments have no authorId, so guests can NEVER self-moderate; only an
 * admin may moderate a guest comment (spec: "Guest moderation restrictions").
 */
export function canModerateComment(user: SessionUser, commentAuthorId: string | null): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  return commentAuthorId !== null && commentAuthorId === user.id;
}

/** FR-004a: first user → ADMIN, every later user → READER. */
export function roleForNewUser(isFirst: boolean): Role {
  return isFirst ? "ADMIN" : "READER";
}

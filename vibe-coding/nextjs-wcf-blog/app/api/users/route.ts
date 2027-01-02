import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { userRoleUpdateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";

// T034 — /api/users + /api/users/[id]/role + /api/stats/overview (FR-040/FR-044).

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, avatarUrl: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(users);
}

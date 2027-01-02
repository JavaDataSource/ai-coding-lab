import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { userRoleUpdateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";

// T034 — PATCH /api/users/[id]/role (FR-044, contracts/api.md Users).
// Admin-only. No self-promotion (FR-004a); role enum is Zod-validated.

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const admin = await getCurrentUser();
  if (!admin) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (admin.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const parsed = userRoleUpdateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }

  // Prevent an admin from demoting themselves (keeps at least one admin).
  if (admin.id === params.id) {
    return apiError(ERRORS.FORBIDDEN, "You cannot change your own role.", 403);
  }

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target) return apiError(ERRORS.NOT_FOUND, "User not found.", 404);

  const updated = await prisma.user.update({
    where: { id: params.id },
    data: { role: parsed.data.role },
  });
  return NextResponse.json({ id: updated.id, name: updated.name, email: updated.email, role: updated.role });
}

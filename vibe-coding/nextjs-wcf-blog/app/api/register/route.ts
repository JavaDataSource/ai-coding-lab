import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { isFirstUser, roleForNewUser } from "@/lib/auth";
import bcrypt from "bcryptjs";

// T022 — POST /api/register (FR-002/FR-004a, contracts/api.md Auth).
// Creates a User. First user → ADMIN; every later user → READER.
export async function POST(req: Request) {
  const parsed = registerSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }
  const { email, password, name } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return apiError(ERRORS.CONFLICT, "An account with that email already exists.", 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const first = await isFirstUser();
  const user = await prisma.user.create({
    data: { email, name, passwordHash, role: roleForNewUser(first) },
  });

  return NextResponse.json({ id: user.id, email: user.email, name: user.name, role: user.role }, { status: 201 });
}

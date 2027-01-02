import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { commentModerateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// T038 — PATCH/DELETE /api/comments/[id] (FR-045, contracts/api.md).
// Admin-only moderation: hide or delete any comment.

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const parsed = commentModerateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, "Invalid body.", 400);
  }

  const comment = await prisma.comment.update({
    where: { id: params.id },
    data: { hidden: parsed.data.hidden },
    include: { author: { select: { id: true, name: true } } },
  });
  return NextResponse.json(comment);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const comment = await prisma.comment.findUnique({ where: { id: params.id }, select: { postId: true, post: { select: { slug: true } } } });
  if (!comment) return apiError(ERRORS.NOT_FOUND, "Comment not found.", 404);

  await prisma.comment.delete({ where: { id: params.id } });
  revalidatePath("/posts/" + comment.post.slug);
  return new NextResponse(null, { status: 204 });
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { commentModerateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser, canModerateComment } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// PATCH/DELETE /api/comments/[id] (FR-045, contracts/api.md).
// Moderation: allowed for an ADMIN (any comment) or the comment's author.
// Guests (no authorId) can NEVER self-moderate — only an admin can moderate
// a guest comment (spec: "Guest moderation restrictions").

async function loadAndAuthorize(id: string) {
  const user = await getCurrentUser();
  const comment = await prisma.comment.findUnique({
    where: { id },
    include: { author: { select: { id: true, name: true } }, post: { select: { slug: true } } },
  });
  if (!comment) return { error: apiError(ERRORS.NOT_FOUND, "Comment not found.", 404) } as const;
  if (!canModerateComment(user, comment.authorId)) {
    return { error: apiError(ERRORS.FORBIDDEN, "You may not moderate this comment.", 403) } as const;
  }
  return { user, comment } as const;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { error, comment } = await loadAndAuthorize(params.id);
  if (error) return error;

  const parsed = commentModerateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, "Invalid body.", 400);
  }

  const updated = await prisma.comment.update({
    where: { id: params.id },
    data: { hidden: parsed.data.hidden },
    include: { author: { select: { id: true, name: true } } },
  });
  revalidatePath("/posts/" + comment.post.slug);
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { error, comment } = await loadAndAuthorize(params.id);
  if (error) return error;

  await prisma.comment.delete({ where: { id: params.id } });
  revalidatePath("/posts/" + comment.post.slug);
  return new NextResponse(null, { status: 204 });
}

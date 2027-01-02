import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { postStatusUpdateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { canManagePost, getCurrentUser } from "@/lib/auth";
import { revalidatePath, revalidateTag } from "next/cache";

// T028 — PATCH /api/posts/[slug]/status (FR-012/FR-013).
// Owner (author/admin) or any admin may switch status; sets publishedAt on
// the first DRAFT→PUBLISHED transition.
export async function PATCH(req: Request, { params }: { params: { slug: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);

  const post = await prisma.post.findUnique({ where: { slug: params.slug }, select: { authorId: true, publishedAt: true } });
  if (!post) return apiError(ERRORS.NOT_FOUND, "Post not found.", 404);
  if (!(await canManagePost(user, post.authorId))) {
    return apiError(ERRORS.FORBIDDEN, "You can only manage your own articles.", 403);
  }

  const parsed = postStatusUpdateSchema.safeParse(await req.json());
  if (!parsed.success) return apiError(ERRORS.BAD_REQUEST, "Invalid status.", 400);
  const status = parsed.data.status;

  const updateData: Record<string, unknown> = { status };
  if (status === "PUBLISHED") updateData.publishedAt = post.publishedAt ?? new Date();

  const updated = await prisma.post.update({
    where: { slug: params.slug },
    data: updateData,
    include: { author: true, category: true, tags: { include: { tag: true } } },
  });
  revalidateTag("posts");
  revalidatePath("/posts/" + params.slug);
  return NextResponse.json(updated);
}

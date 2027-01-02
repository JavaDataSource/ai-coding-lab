import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { commentCreateSchema, commentModerateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// T024 — GET/POST /api/comments (FR-045, contracts/api.md Comments).
// GET: public, returns only non-hidden comments for a postId.
// POST: requires auth (401 otherwise); comment is visible immediately.
// T038 — PATCH/DELETE /api/comments/[id] (admin-only moderation).

export async function GET(req: Request) {
  const postId = new URL(req.url).searchParams.get("postId");
  if (!postId) return apiError(ERRORS.BAD_REQUEST, "postId query param required.", 400);

  const comments = await prisma.comment.findMany({
    where: { postId, hidden: false },
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(comments);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required to post a comment.", 401);

  const parsed = commentCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }

  const post = await prisma.post.findUnique({ where: { id: parsed.data.postId }, select: { slug: true } });
  if (!post) return apiError(ERRORS.NOT_FOUND, "Post not found.", 404);

  const comment = await prisma.comment.create({
    data: { postId: parsed.data.postId, authorId: user.id, body: parsed.data.body },
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
  });

  revalidatePath("/posts/" + post.slug);
  return NextResponse.json(comment, { status: 201 });
}

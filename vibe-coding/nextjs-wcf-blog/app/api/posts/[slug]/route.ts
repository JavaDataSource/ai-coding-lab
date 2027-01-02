import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  postCreateSchema,
  postUpdateSchema,
  postStatusUpdateSchema,
} from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { cookies } from "next/headers";
import { canManagePost, getCurrentUser } from "@/lib/auth";
import { revalidatePath, revalidateTag } from "next/cache";

// ---------------------------------------------------------------------------
// T015 — GET /api/posts/[slug]  (FR-016/FR-016a, research R4)
// T027 — POST /api/posts       (FR-011, contracts/api.md)
// T028 — PATCH/DELETE /api/posts/[slug]
// ---------------------------------------------------------------------------

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const post = await prisma.post.findUnique({
    where: { slug: params.slug },
    include: {
      author: { select: { id: true, name: true, avatarUrl: true } },
      category: true,
      tags: { include: { tag: true } },
    },
  });
  if (!post) return apiError(ERRORS.NOT_FOUND, "Post not found.", 404);

  // Deduped view increment — one per visitor within a 30-min window (FR-016a).
  const cookieStore = cookies();
  const visitorKey = cookieStore.get("blog_visitor")?.value ?? "anon";
  const cutoff = new Date(Date.now() - 30 * 60 * 1000);
  const recent = await prisma.viewLog.findFirst({
    where: { postId: post.id, visitorKey, viewedAt: { gt: cutoff } },
    select: { id: true },
  });
  let viewCount = post.viewCount;
  if (!recent) {
    await prisma.viewLog.create({ data: { postId: post.id, visitorKey } });
    await prisma.post.update({ where: { id: post.id }, data: { viewCount: { increment: 1 } } });
    viewCount += 1;
  }
  return NextResponse.json({ ...post, viewCount });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);

  const parsed = postCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }
  const data = parsed.data;
  if (user.role === "READER") {
    return apiError(ERRORS.FORBIDDEN, "Readers cannot create articles.", 403);
  }

  const [category, tagRows] = await Promise.all([
    prisma.category.findUnique({ where: { id: data.categoryId } }),
    prisma.tag.findMany({ where: { id: { in: data.tagIds ?? [] } } }),
  ]);
  if (!category) return apiError(ERRORS.NOT_FOUND, "Category not found.", 404);
  if ((data.tagIds?.length ?? 0) > 0 && tagRows.length !== data.tagIds!.length) {
    return apiError(ERRORS.BAD_REQUEST, "One or more tag ids are invalid.", 400);
  }

  const slug = await generateSlug(data.title);
  const post = await prisma.post.create({
    data: {
      title: data.title,
      content: data.content ?? "",
      summary: data.summary,
      coverImage: data.coverImage || null,
      status: data.status ?? "DRAFT",
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      seoImage: data.seoImage || null,
      publishedAt: data.status === "PUBLISHED" ? new Date() : null,
      slug,
      authorId: user.id,
      categoryId: category.id,
      tags: { create: (data.tagIds ?? []).map((id) => ({ tagId: id })) },
    },
    include: { author: true, category: true, tags: { include: { tag: true } } },
  });

  revalidateTag("posts");
  revalidatePath("/");
  return NextResponse.json(post, { status: 201 });
}

export async function PATCH(req: Request, { params }: { params: { slug: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);

  const post = await prisma.post.findUnique({ where: { slug: params.slug }, select: { authorId: true } });
  if (!post) return apiError(ERRORS.NOT_FOUND, "Post not found.", 404);
  if (!(await canManagePost(user, post.authorId))) {
    return apiError(ERRORS.FORBIDDEN, "You can only manage your own articles.", 403);
  }

  const parsed = postUpdateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }
  const data = parsed.data;
  const updateData: Record<string, unknown> = { ...data };
  if (data.coverImage === "") updateData.coverImage = null;
  if (data.seoImage === "") updateData.seoImage = null;
  if (data.status === "PUBLISHED") updateData.publishedAt = new Date();

  const updated = await prisma.post.update({
    where: { slug: params.slug },
    data: updateData,
    include: { author: true, category: true, tags: { include: { tag: true } } },
  });
  revalidateTag("posts");
  revalidatePath("/posts/" + params.slug);
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { slug: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);

  const post = await prisma.post.findUnique({ where: { slug: params.slug }, select: { authorId: true } });
  if (!post) return apiError(ERRORS.NOT_FOUND, "Post not found.", 404);
  if (!(await canManagePost(user, post.authorId))) {
    return apiError(ERRORS.FORBIDDEN, "You can only manage your own articles.", 403);
  }

  await prisma.post.delete({ where: { slug: params.slug } });
  revalidateTag("posts");
  revalidatePath("/");
  return new NextResponse(null, { status: 204 });
}

// --- utility ---
async function generateSlug(title: string): Promise<string> {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 80) || "post";
  const existing = await prisma.post.findFirst({ where: { slug: base }, select: { id: true } });
  return existing ? `${base}-${Math.random().toString(36).slice(2, 6)}` : base;
}

// Re-export the status sub-route helper so it is discoverable (defined in ./status).
export { postStatusUpdateSchema };

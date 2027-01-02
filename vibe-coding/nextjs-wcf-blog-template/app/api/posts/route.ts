import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { postsQuerySchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";

// T014 — GET /api/posts (FR-014/FR-015, contracts/api.md Posts GET).
// Paginated public post listing with tag/category/keyword filter.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = postsQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, `Invalid query params: ${parsed.error.issues[0]?.message}`, 400);
  }
  const { page, pageSize, tag, category, q, status } = parsed.data;

  // Draft/archived posts are hidden unless the requester is authenticated and
  // explicitly asks for a non-public status (FR-015).
  const user = await getCurrentUser();
  const effectiveStatus = status ?? "PUBLISHED";

  const where = {
    ...(effectiveStatus === "PUBLISHED" ? {} : { status: effectiveStatus }),
    ...(user ? {} : { status: "PUBLISHED" as const }),
    ...(tag ? { tags: { some: { tag: { slug: tag } } } } : {}),
    ...(category
      ? { category: { slug: category } }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { content: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, items] = await prisma.$transaction([
    prisma.post.count({ where }),
    prisma.post.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { publishedAt: { sort: "desc", nulls: "last" } },
      include: { author: true, category: true, tags: { include: { tag: true } } },
    }),
  ]);

  return NextResponse.json({ items, total, page, pageSize });
}

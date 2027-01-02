import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";

// T034 — GET /api/stats/overview (FR-040, contracts/api.md Stats).
// Admin-only dashboard totals.

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const [totalPosts, totalViews, totalUsers, publishedPosts, drafts, archived, totalCategories, totalTags, totalComments] =
    await prisma.$transaction([
      prisma.post.count(),
      prisma.post.aggregate({ _sum: { viewCount: true } }),
      prisma.user.count(),
      prisma.post.count({ where: { status: "PUBLISHED" } }),
      prisma.post.count({ where: { status: "DRAFT" } }),
      prisma.post.count({ where: { status: "ARCHIVED" } }),
      prisma.category.count(),
      prisma.tag.count(),
      prisma.comment.count(),
    ]);

  return NextResponse.json({
    totalPosts,
    totalViews: totalViews._sum.viewCount ?? 0,
    totalUsers,
    publishedPosts,
    drafts,
    archived,
    totalCategories,
    totalTags,
    totalComments,
  });
}

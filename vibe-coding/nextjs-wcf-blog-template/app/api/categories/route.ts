import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { categoryCreateSchema, categoryUpdateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath, revalidateTag } from "next/cache";

// T032 — /api/categories (FR-022/FR-024a, contracts/api.md Categories).
// Admin-only. DELETE returns 409 CATEGORY_IN_USE when the category has posts.

export async function GET() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(categories);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const parsed = categoryCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }
  const name = parsed.data.name.trim();

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-") || "cat";

  try {
    const category = await prisma.category.create({ data: { name, slug } });
    revalidateTag("posts");
    return NextResponse.json(category, { status: 201 });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return apiError(ERRORS.CONFLICT, "A category with that name already exists.", 409);
    }
    throw e;
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const parsed = categoryUpdateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }

  try {
    const updated = await prisma.category.update({
      where: { id: params.id },
      data: parsed.data,
    });
    revalidateTag("posts");
    return NextResponse.json(updated);
  } catch (e) {
    if ((e as { code?: string }).code === "P2025") {
      return apiError(ERRORS.NOT_FOUND, "Category not found.", 404);
    }
    if ((e as { code?: string }).code === "P2002") {
      return apiError(ERRORS.CONFLICT, "A category with that name already exists.", 409);
    }
    throw e;
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const postCount = await prisma.post.count({ where: { categoryId: params.id } });
  if (postCount > 0) {
    return apiError(
      ERRORS.CATEGORY_IN_USE,
      `Category is in use by ${postCount} article(s). Re-home or remove the articles first.`,
      409,
    );
  }

  try {
    await prisma.category.delete({ where: { id: params.id } });
    revalidateTag("posts");
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if ((e as { code?: string }).code === "P2025") {
      return apiError(ERRORS.NOT_FOUND, "Category not found.", 404);
    }
    throw e;
  }
}

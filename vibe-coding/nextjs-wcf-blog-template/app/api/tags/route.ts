import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tagCreateSchema, tagUpdateSchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser } from "@/lib/auth";
import { revalidateTag } from "next/cache";

// T033 — /api/tags (FR-023/FR-024, contracts/api.md Tags).
// Admin-only. DELETE returns 409 TAG_IN_USE when the tag has related posts.

export async function GET() {
  const tags = await prisma.tag.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(tags);
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const parsed = tagCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }
  const name = parsed.data.name.trim();
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-") || "tag";

  try {
    const tag = await prisma.tag.create({ data: { name, slug } });
    revalidateTag("posts");
    return NextResponse.json(tag, { status: 201 });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return apiError(ERRORS.CONFLICT, "A tag with that name already exists.", 409);
    }
    throw e;
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const parsed = tagUpdateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }
  try {
    const updated = await prisma.tag.update({ where: { id: params.id }, data: parsed.data });
    revalidateTag("posts");
    return NextResponse.json(updated);
  } catch (e) {
    if ((e as { code?: string }).code === "P2025") {
      return apiError(ERRORS.NOT_FOUND, "Tag not found.", 404);
    }
    if ((e as { code?: string }).code === "P2002") {
      return apiError(ERRORS.CONFLICT, "A tag with that name already exists.", 409);
    }
    throw e;
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return apiError(ERRORS.UNAUTHORIZED, "Sign in required.", 401);
  if (user.role !== "ADMIN") return apiError(ERRORS.FORBIDDEN, "Admin role required.", 403);

  const inUse = await prisma.postTag.count({ where: { tagId: params.id } });
  if (inUse > 0) {
    return apiError(ERRORS.TAG_IN_USE, "Tag is in use and cannot be deleted.", 409);
  }
  try {
    await prisma.tag.delete({ where: { id: params.id } });
    revalidateTag("posts");
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if ((e as { code?: string }).code === "P2025") {
      return apiError(ERRORS.NOT_FOUND, "Tag not found.", 404);
    }
    throw e;
  }
}

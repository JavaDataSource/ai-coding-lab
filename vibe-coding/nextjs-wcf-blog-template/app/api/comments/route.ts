import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { commentCreateSchema, commentsQuerySchema } from "@/lib/schemas";
import { apiError, ERRORS } from "@/lib/api-error";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// T024 — GET/POST /api/comments (FR-045, contracts/api.md Comments).
// GET: public; lists non-hidden comments for a postId with optional
//       limit/cursor pagination. Admins may add ?all=1 to include hidden rows.
// POST: guests may post with just a name; authenticated users need no fields.
//       Replies nest under a parent on the same post via `parentId`.
// T038 — PATCH/DELETE /api/comments/[id] (moderation, admin OR author).

/** Resolved author display for a comment row: account name or guest name. */
type CommentAuthor = {
  name: string;
  avatarUrl: string | null;
  authorId: string | null;
  guestEmail: string | null;
};

function resolveAuthor(comment: {
  authorId: string | null;
  guestName: string | null;
  guestEmail: string | null;
  author: { name: string; avatarUrl: string | null } | null;
}): CommentAuthor {
  const name = comment.author?.name ?? comment.guestName ?? "Anonymous";
  const avatarUrl = comment.author?.avatarUrl ?? null;
  return {
    name,
    avatarUrl,
    authorId: comment.authorId,
    guestEmail: comment.guestEmail,
  };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const user = await getCurrentUser();
  const all = url.searchParams.get("all") === "1";
  if (all && !isAdmin(user)) {
    return apiError(ERRORS.FORBIDDEN, "Admin role required for ?all=1.", 403);
  }

  const querySchema = commentsQuerySchema;
  const parsed = querySchema.safeParse({
    postId: url.searchParams.get("postId") ?? "",
    limit: url.searchParams.get("limit") ?? 50,
    cursor: url.searchParams.get("cursor") ?? undefined,
  });
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid query", 400);
  }
  const { postId, limit, cursor } = parsed.data;

  // Fetch one extra row to detect "has more".
  const rows = await prisma.comment.findMany({
    where: {
      postId,
      ...(all ? {} : { hidden: false }),
    },
    include: {
      author: { select: { id: true, name: true, avatarUrl: true } },
      replies: {
        where: all ? {} : { hidden: false },
        include: {
          author: { select: { id: true, name: true, avatarUrl: true } },
          replies: {
            where: all ? {} : { hidden: false },
            include: {
              author: { select: { id: true, name: true, avatarUrl: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
    take: limit + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? page[page.length - 1]?.id ?? null : null;

  // Shape the tree: top-level comments carry a `replies` array of nested rows.
  const shaped = page.map((c) => ({
    ...c,
    author: resolveAuthor(c),
    replies: c.replies.map((r) => ({
      ...r,
      author: resolveAuthor(r),
      replies: r.replies.map((leaf) => ({
        ...leaf,
        author: resolveAuthor(leaf),
        replies: [],
      })),
    })),
  }));

  return NextResponse.json({ items: shaped, nextCursor });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const parsed = commentCreateSchema.safeParse(await req.json());
  if (!parsed.success) {
    return apiError(ERRORS.BAD_REQUEST, parsed.error.issues[0]?.message ?? "Invalid body", 400);
  }
  const { postId, body, guestName, guestEmail, parentId } = parsed.data;

  // Auth OR guest: guests must supply a display name.
  if (!user && !guestName) {
    return apiError(ERRORS.BAD_REQUEST, "guestName is required for guest comments.", 400);
  }

  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true, slug: true, status: true } });
  if (!post) return apiError(ERRORS.NOT_FOUND, "Post not found.", 404);

  // Validate the reply parent: must exist and share the target post.
  if (parentId) {
    const parent = await prisma.comment.findFirst({ where: { id: parentId, postId }, select: { id: true } });
    if (!parent) {
      return apiError(ERRORS.BAD_REQUEST, "Parent comment not found on this post.", 400);
    }
  }

  const comment = await prisma.comment.create({
    data: {
      postId,
      body,
      parentId: parentId ?? null,
      authorId: user?.id ?? null,
      guestName: user ? null : (guestName ?? null),
      guestEmail: user ? null : (guestEmail ?? null),
    },
    include: {
      author: { select: { id: true, name: true, avatarUrl: true } },
      replies: { where: { hidden: false }, include: { author: { select: { id: true, name: true, avatarUrl: true } } }, orderBy: { createdAt: "asc" } },
    },
  });

  const author = resolveAuthor(comment);
  revalidatePath("/posts/" + post.slug);
  return NextResponse.json({ ...comment, author }, { status: 201 });
}

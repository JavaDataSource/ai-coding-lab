import { z } from "zod";

// Zod schemas for every API request (Constitution IV, contracts/api.md).
// All user input MUST be validated server-side before use or persistence.

export const roleSchema = z.enum(["ADMIN", "AUTHOR", "READER"]);
export const postStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);

// --- Posts ---
export const postCreateSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().default(""),
  summary: z.string().max(500).optional(),
  coverImage: z.string().url().optional().or(z.literal("")),
  status: postStatusSchema.optional(),
  categoryId: z.string().min(1),
  tagIds: z.array(z.string().min(1)).default([]),
  seoTitle: z.string().max(200).optional(),
  seoDescription: z.string().max(300).optional(),
  seoImage: z.string().url().optional().or(z.literal("")),
});
export type PostCreateInput = z.infer<typeof postCreateSchema>;

export const postUpdateSchema = postCreateSchema.partial().omit({ tagIds: true });
export type PostUpdateInput = z.infer<typeof postUpdateSchema>;

export const postStatusUpdateSchema = z.object({ status: postStatusSchema });

export const postsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  tag: z.string().optional(),
  category: z.string().optional(),
  q: z.string().optional(),
  status: postStatusSchema.optional(), // honored only when authenticated
});

// --- Categories ---
export const categoryCreateSchema = z.object({ name: z.string().min(1).max(100) });
export const categoryUpdateSchema = z.object({ name: z.string().min(1).max(100).optional() });

// --- Tags ---
export const tagCreateSchema = z.object({ name: z.string().min(1).max(100) });
export const tagUpdateSchema = z.object({ name: z.string().min(1).max(100).optional() });

// --- Comments ---
// Authenticated users post with just a body. Guests (no session) must supply
// a display name; email is optional. `parentId` nests a reply under a comment
// on the same post.
//
// NOTE: the "guests require a name" rule is enforced in the POST route, which
// is the only place that knows whether a session exists. The schema stays
// session-agnostic: it accepts the optional guest fields and validates their
// shape when present.
export const commentCreateSchema = z.object({
  postId: z.string().min(1),
  body: z.string().min(1).max(5000),
  guestName: z.string().min(1).max(100).optional(),
  guestEmail: z.string().email().max(255).optional(),
  parentId: z.string().min(1).optional(),
});
export type CommentCreateInput = z.infer<typeof commentCreateSchema>;

export const commentModerateSchema = z.object({ hidden: z.boolean() });

// Listing: oldest-first, bounded pages via a cuid cursor.
export const commentsQuerySchema = z.object({
  postId: z.string().min(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().min(1).optional(),
  // Admin-only flag: include hidden comments and ignore the hidden filter.
  all: z.coerce.boolean().optional(),
});
export type CommentsQueryInput = z.infer<typeof commentsQuerySchema>;

// --- Users ---
export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  name: z.string().min(1).max(100),
});
export const userRoleUpdateSchema = z.object({ role: roleSchema });

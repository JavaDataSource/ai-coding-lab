# Proposal

## Why

The blog currently ships a flat, sign-in-only comment system with no way to reply to a
comment and no guest fallback. The team wants a *complete* commenting capability: nested
replies, anonymous guest comments, and self-service moderation for authors — reusing the
existing Prisma `Comment` model and `/api/comments` routes where they already fit, and
filling the gaps where they don't.

## What Changes

- **Guest comments**: signed-out visitors can post a comment with just a name (and optional
  email) instead of being forced to register.
  - New `guestName String?` / `guestEmail String?` fields on `Comment`; `authorId` becomes
    nullable. **BREAKING** for any consumer that assumes `authorId` is always set.
- **Nested replies**: a comment can reply to another comment on the same post.
  - New `parentId String?` field on `Comment` (self-relation), plus a `GET /api/comments`
    response shape that includes the reply tree (parent id or nested children).
- **Comment pagination**: list endpoints accept `limit` / `cursor` (or `page`) so long
  comment threads don't block page load.
- **Author self-moderation**: a comment's author can hide or delete their *own* comment
  without an admin.
- **Admin panel entry**: a dedicated `/admin/comments` page that lists pending/hidden
  comments across posts with hide/delete controls (today the admin stat card just links to
  `/admin/posts`).

## Capabilities

### New Capabilities

- `blog-comments`: The commenting capability for blog posts — who can post (readers,
  guests), reply threading, display/pagination, and moderation (admin + author).

### Modified Capabilities

(none — the project has no `openspec/specs/` inventory yet, so this is a net-new capability)

## Impact

- **Schema**: `prisma/schema.prisma` — `Comment` model gains `guestName`, `guestEmail`,
  nullable `authorId`, and `parentId`; a self-relation on `Comment`. Migration required.
- **API**: `app/api/comments/route.ts` (accept guest + reply + pagination),
  `app/api/comments/[id]/route.ts` (author self-moderation alongside admin).
- **UI**: `components/comments/CommentList.tsx` (render tree, author hide/delete, load-more),
  `components/comments/CommentForm.tsx` (guest fields, reply mode),
  `app/posts/[slug]/page.tsx` (pass reply context), new `app/admin/comments/` page.
- **Schemas/DTOs**: `lib/schemas.ts` — `commentCreateSchema` extended; new moderation rules.
- **No new runtime dependencies.**

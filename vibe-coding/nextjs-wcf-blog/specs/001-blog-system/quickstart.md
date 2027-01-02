# Quickstart — Personal Blog System

Runnable end-to-end validation guide. Implementation lives in `tasks.md`;
this file only verifies the feature works.

## Prerequisites

- Node 18+, pnpm
- A local PostgreSQL instance
- (Optional) a GitHub OAuth app for the OAuth flow

## Setup

```bash
cp .env.example .env.local
# set DATABASE_URL, NEXTAUTH_SECRET, GITHUB_ID/SECRET (for OAuth)
pnpm install
prisma migrate dev --name init
```

## Start

```bash
pnpm dev        # http://localhost:3000
```

## Validation scenarios

**V1. First user is admin, later users are reader (FR-004a)**
1. Register `a@x.com` → sign in → role is `ADMIN`.
2. Register `b@x.com` → role is `READER`.
3. As `a`, open `/admin/users` and promote `b` to `AUTHOR`.

**V2. Author workflow with Markdown + preview (User Story 3)**
1. As `b`, create a category and a tag in admin.
2. Create a post: title, Markdown body, summary, cover, tag, category, SEO fields.
   Live preview renders as you type.
3. Status is `DRAFT` by default → post is hidden from the home page.
4. Switch status to `PUBLISHED` → post appears on home and at `/posts/<slug>`.

**V3. Reader browsing + filter (User Story 1)**
1. Home shows the published post, paginated.
2. Open `/posts/<slug>` → Markdown rendered, author/time/tags/view count shown.
3. `/tags/<tag>` and `/categories/<category>` list the post.
4. Search by keyword finds it; a non-matching keyword shows an empty state.

**V4. View counting dedup (FR-016a)**
1. Reload `/posts/<slug>` several times as the same visitor → `viewCount` rises
   by ~1, not by the number of reloads.

**V5. Comments (User Story 5, FR-045)**
1. As signed-in `b` post a comment → visible immediately.
2. As admin `a` hide it → it disappears from the article page.

**V6. In-use protection (FR-024 / FR-024a)**
1. Try `DELETE /api/tags/<in-use>` → `409 TAG_IN_USE` with a clear message.
2. Same for an in-use category.

**V7. Admin dashboard (FR-040)**
1. `/admin` shows total posts, total views, total users, published/draft counts.

## Automated tests

```bash
pnpm test                # Vitest unit + component
pnpm test:coverage
```
API route tests assert status codes and Zod rejection (Constitution V).

## Expected outcome

All V1–V7 pass with no console errors; admin mutations trigger public-page
revalidation so the home/article pages reflect the change on next visit.

# Data Model: Personal Blog System

Prisma schema (`prisma/schema.prisma`). All relationships and invariants below
map to functional requirements in the spec.

## Entities

### User
- `id` (PK, cuid/uuid)
- `email` (unique, optional for GitHub-only accounts)
- `passwordHash` (optional; null for pure GitHub accounts)
- `name` (display name)
- `avatarUrl` (from GitHub where available)
- `role` (enum: `ADMIN` | `AUTHOR` | `READER`, default `READER`)
- `githubId` (unique, optional)
- `createdAt`, `updatedAt`

**Invariants**:
- First user created → `ADMIN`; all subsequent → `READER` (FR-004/FR-004a).
- Role changes only via admin (`PATCH /api/users/[id]`).

### Post
- `id` (PK)
- `slug` (unique, URL key for detail route)
- `title`
- `content` (Markdown source)
- `summary`
- `coverImage` (URL; local or reserved-cloud)
- `status` (enum: `DRAFT` | `PUBLISHED` | `ARCHIVED`, default `DRAFT`)
- `viewCount` (int, default 0)
- `seoTitle`, `seoDescription`, `seoImage` (optional; FR-017)
- `publishedAt` (nullable; set when first published)
- `authorId` (FK → User, required)
- `category` (FK → Category, required, single-select; FR-021)
- `tags` (M2M → Tag via `PostTag`; many; FR-020)
- `createdAt`, `updatedAt`

**Invariants**:
- Exactly one status (FR-012/FR-013).
- Only `PUBLISHED` posts appear on public pages (FR-015).
- An author may mutate only their own posts; admin may mutate all (FR-006).

### Category
- `id` (PK), `name` (unique), `slug` (unique)
- `posts` (1..n)

**Invariants**:
- A category with related posts is not deletable → `409` (FR-024a).

### Tag
- `id` (PK), `name` (unique), `slug` (unique)
- `posts` (M2M via `PostTag`)

**Invariants**:
- A tag in use is not deletable → `409` (FR-024).

### PostTag (join)
- `postId` (FK → Post), `tagId` (FK → Tag), composite PK `(postId, tagId)`

### Comment
- `id` (PK)
- `postId` (FK → Post)
- `authorId` (FK → User, the reader who posted)
- `body`
- `hidden` (bool, default false; admin can hide/delete, FR-045)
- `createdAt`

**Invariants**:
- Visible immediately on post; admin may set `hidden` or delete (FR-045).

### ViewLog (dedup support)
- `id` (PK)
- `postSlug` or `postId` (FK → Post)
- `visitorKey` (session user id, or browser cookie id)
- `viewedAt` (timestamp)

**Invariants**:
- A new view for the same `(visitorKey, post)` within the dedup window is not
  recorded; `Post.viewCount` is incremented only on a genuine new view
  (FR-016a).

## Relationships

```
User 1 ── n Post (as author)
User n ── n Post (via PostTag, as tag owner)
Post n ── 1 Category
Post n ── n Tag (via PostTag)
Post 1 ── n Comment
User 1 ── n Comment (as commenter)
Post 1 ── n ViewLog
```

## State Transitions

Post.status: `DRAFT → PUBLISHED → ARCHIVED` (and back to `DRAFT` from any);
driven by admin/author status switching (FR-013). `publishedAt` is set on the
first `DRAFT → PUBLISHED` transition.

User.role: default `READER`; `AUTHOR`/`ADMIN` assignable only by an admin.

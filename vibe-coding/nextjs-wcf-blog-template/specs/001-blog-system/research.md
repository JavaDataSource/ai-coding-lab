# Research & Open Questions Resolution: Personal Blog System

All NEEDS CLARIFICATION items from the plan are resolved here. No unresolved
unknowns remain.

## R1. Markdown rendering with live preview
- **Decision**: Use `react-markdown` + `remark-gfm` (tables, task lists) and
  `rehype-raw`/`rehype-slug` for raw HTML and anchor ids; sanitize with
  `rehype-sanitize` (or DOMPurify on the client) before rendering.
- **Rationale**: Composable, well-maintained, safe against XSS, and supports the
  live-preview requirement. Rendering for the public detail page can be
  server-side; the editor preview is client-side.
- **Alternatives**: `marked` (string output, needs manual sanitization);
  `markdown-it` (flexible but more plugin wiring). `react-markdown` keeps
  rendering React-native.

## R2. Auth: GitHub OAuth + email/password
- **Decision**: NextAuth.js with two providers — `github` (OAuth) and
  `credentials` (email + password via `bcrypt`-hashed password stored in the
  `User` model). Session strategy: JWT (stateless, Vercel-friendly).
- **Rationale**: Matches the constitution's NextAuth requirement; JWT sessions
  work serverless on Vercel without a DB-backed session table.
- **Alternatives**: DB session strategy (needs a `Session` table); separate
  password library. JWT keeps it simple.

## R3. Role model & first-user-is-admin
- **Decision**: On sign-in, look up the user. If the `User` table is empty,
  assign `admin`; otherwise assign `reader`. Admins change roles via
  `PATCH /api/users/[id]` (Zod role enum). No self-promotion.
- **Rationale**: Implements FR-004a deterministically and safely.
- **Alternatives**: Seed an admin via env/DB migrate (fragile, hard on Vercel
  deploy); a promotion-request flow (out of scope for a personal blog).

## R4. View counting with dedup
- **Decision**: On `GET` of an article detail, server-side increment the
  `Post.viewCount`, deduplicated by (visitor id, post id) within a short window
  using a `ViewLog` table (visitor key, post id, timestamp) — skip the
  increment if a recent view already exists for that visitor. Visitor key =
  session user id when authed, otherwise a persistent browser cookie id.
- **Rationale**: Satisfies FR-016a (honest count, inflation-resistant) without
  tracking every reload.
- **Alternatives**: Count every hit (inflatable); per-unique-visitor-per-day
  (loses same-day re-engagement signal and is coarser than the spec's "short
  window").

## R5. ISR for home + article pages
- **Decision**: Use `generateStaticParams` + `revalidate` (e.g. 3600s) on the
  home, tag, category, and article detail pages; `dynamic = 'force-static'`
  where appropriate. Admin changes trigger on-demand revalidation
  (`revalidatePath`/`revalidateTag`) after post/category/tag mutations so the
  public site stays fresh.
- **Rationale**: Meets FR-051 performance goal while keeping admin edits
  reflected.
- **Alternatives**: Pure SSG (stale until rebuild); fully dynamic (loses the
  performance win).

## R6. Image storage: local now, cloud reserved
- **Decision**: Define a `StorageProvider` interface (`put`, `getPublicUrl`,
  `delete`) in `lib/storage.ts`. Ship a `LocalStorageProvider` (writes under
  `public/uploads/` or a server storage dir); the cloud provider (S3/R2) is a
  stub behind the same interface, selected via env `IMAGE_STORAGE_DRIVER`.
- **Rationale**: Meets FR-018 / FR-052 — swappable, no caller changes when
  moving to cloud.
- **Alternatives**: Hard-code S3 (no v1 fallback, requires credentials); no
  interface (rewiring later). The interface keeps both.

## R7. In-use protection for tags & categories
- **Decision**: `DELETE` on a tag/category returns `409 Conflict` when related
  posts exist; the response body explains the constraint. Same invariant for
  tags (FR-024) and categories (FR-024a).
- **Rationale**: Uniform, data-safe rule; clear non-broken feedback (SC-006).
- **Alternatives**: Cascade delete (data loss); silent no-op (confusing).

## R8. SEO metadata
- **Decision**: Per-post `meta` fields (`seoTitle`, `seoDescription`,
  `seoImage`) fall back to post title/summary/cover when unset; exposed via
  `generateMetadata` on the detail route and og:image set from the cover/seo
  image.
- **Rationale**: Meets FR-017 with sensible defaults.

No further NEEDS CLARIFICATION remains.

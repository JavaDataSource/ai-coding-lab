---

description: "Task list for the Personal Blog System feature"
---

# Tasks: Personal Blog System

**Input**: [Design documents](./)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

**Tests**: Included where they add safety (API status codes, in-use 409, view dedup, role gating). Tests are optional and were chosen because the constitution mandates Vitest + Testing Library and the plan/quickstart define explicit validation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Exact file paths are included in each task description

## Path Conventions

- **Web app (Next.js App Router)**: `app/`, `components/`, `hooks/`, `lib/`, `prisma/` at repository root
- Public routes live under `app/(public)/`, auth under `app/(auth)/`, admin under `app/(admin)/admin/`
- APIs live under `app/api/`; Prisma schema at `prisma/schema.prisma`

---

## Phase 1: Setup (Project Initialization)

- [ ] T001 Scaffold Next.js 14 (App Router) TypeScript project with Tailwind CSS, ESLint, and Prettier at repository root; add strict-mode `tsconfig.json`
- [ ] T002 [P] Initialize Prisma and add PostgreSQL datasource; create `prisma/schema.prisma` skeleton and `lib/prisma.ts` (Prisma client singleton)
- [ ] T003 [P] Create `.env.example` documenting `DATABASE_URL`, `NEXTAUTH_SECRET`, `GITHUB_ID`, `GITHUB_SECRET`, `IMAGE_STORAGE_DRIVER`, and `ISR_REVALIDATE_SECONDS`
- [ ] T004 [P] Configure Vitest + @testing-library/react in `vitest.config.ts` and add `pnpm test` / `pnpm test:coverage` scripts to `package.json`
- [ ] T005 [P] Configure NextAuth.js in `lib/auth.ts` with `github` and `credentials` providers (JWT session strategy) per research R2; add `app/(auth)/auth/[...nextauth]/route.ts`
- [ ] T006 [P] Add shared Zod schema modules in `lib/schemas.ts` for the request bodies referenced in `contracts/api.md`

## Phase 2: Foundational (Blocking Prerequisites for All Stories)

- [ ] T007 Define Prisma models `User`, `Post`, `Category`, `Tag`, `PostTag`, `Comment`, `ViewLog` in `prisma/schema.prisma` matching `data-model.md` (enums `Role`/`PostStatus`, relationships, `User.role` default `READER`, `Post.status` default `DRAFT`, `Comment.hidden` default `false`)
- [ ] T008 [P] Implement role helpers in `lib/auth.ts`: `requireUser`, `requireAdmin`, `isFirstUser` (first user → `ADMIN`, else `READER`, FR-004/FR-004a), and owner-scoped `canManagePost(user, post)` for authors (FR-006)
- [ ] T009 [P] Implement the image storage interface in `lib/storage.ts`: `StorageProvider` (`put`, `getPublicUrl`, `delete`) with a `LocalStorageProvider` (writes to a server uploads dir) and a reserved cloud stub selected by `IMAGE_STORAGE_DRIVER` (research R6)
- [ ] T010 [P] Implement Markdown rendering in `lib/markdown.ts` (react-markdown + remark-gfm + rehype-sanitize/slug) with a reusable `components/posts/MarkdownPreview.tsx` and `hooks/useMarkdownPreview.ts` (research R1)
- [ ] T011 [P] Build shared responsive layout: `components/layout/Nav.tsx`, `components/layout/Footer.tsx`, and root `app/layout.tsx` (FR-050)
- [ ] T012 [P] Create a shared API error helper in `lib/api-error.ts` returning the JSON error envelope `{ error: { code, message } }` and mapping Prisma/known cases to 400/401/403/404/409/500 (Constitution V, `contracts/api.md` error section)
- [ ] T013 Write the Prisma migration and run `prisma migrate dev --name init` to create all tables from T007

**Checkpoint**: After Phase 2 the database schema, auth, storage, Markdown, and shared UI are in place — no story can proceed before this completes.

---

## Phase 3: User Story 1 — Reader Browses the Blog (Priority: P1)

**Goal**: An anonymous visitor can browse the blog, read an article, and filter/search.
**Independent test**: `pnpm dev` → load home, open an article, use a tag page, category page, and keyword search, all without errors (Quickstart V2/V3 read paths, V3 for reader portion).

- [ ] T014 Create `GET app/api/posts/route.ts`: Zod-validated query (`page`, `pageSize`, `tag`, `category`, `q`, `status`), returns paginated published posts; `status` honored only when authenticated (FR-014/FR-015, `contracts/api.md` Posts GET)
- [ ] T015 [P] Create `GET app/api/posts/[slug]/route.ts`: fetch a post by slug with author, tags, category; on a public load, record a deduped view (research R4) via a `ViewLog` insert and increment `Post.viewCount` only on a genuine new view (FR-016/FR-016a); return 404 if missing
- [ ] T016 [P] Build home page `app/(public)/page.tsx`: server component, paginated latest published articles via `PostCard` (`components/posts/PostCard.tsx`), ISR revalidation (research R5) (FR-030)
- [ ] T017 [P] Build article detail `app/(public)/posts/[slug]/page.tsx`: render Markdown via T010 renderer, show author/publish time/tags/view count, `generateMetadata` for SEO title/description/og:image with fallbacks (research R8, FR-017/FR-031); comment list + form mounted here (filled in US5)
- [ ] T018 [P] Build tag page `app/(public)/tags/[tag]/page.tsx` and category page `app/(public)/categories/[category]/page.tsx` listing published articles for the given tag/category (FR-032/FR-033)
- [ ] T019 [P] Build static about page `app/(public)/about/page.tsx` with admin-authored content (FR-034)
- [ ] T020 Implement empty-state UI for no-match keyword/tag/category searches in `components/posts/SearchEmpty.tsx` wired into T016–T018 (edge case)
- [ ] T021 [P] Write API tests for `app/api/posts/route.ts` and `app/api/posts/[slug]/route.ts` in `tests/api/posts.test.ts`: pagination shape, tag/category/keyword filtering, 404 on unknown slug, and that draft posts are excluded from public queries (SC-005)

**MVP CHECKPOINT**: US1 complete → the blog is usable by readers. Stop and validate independently (Quickstart V3/V4 reader portion).

---

## Phase 4: User Story 2 — Reader Registers, Logs In, and Comments (Priority: P1)

**Goal**: A visitor can register with email/password or sign in via GitHub, and as a reader post a comment.
**Independent test**: Register two users, confirm first is admin + second is reader, sign in, and post a comment that displays (Quickstart V1/V5).

- [ ] T022 Create `POST app/api/register/route.ts`: Zod-validated `{ email, password, name }`, hash password (bcrypt), create `User` applying first-user→admin else reader (FR-002/FR-004a, `contracts/api.md` Auth)
- [ ] T023 [P] Build login page `app/(auth)/login/page.tsx` (GitHub button + email/password) and register page `app/(auth)/register/page.tsx` wired to NextAuth + T022
- [ ] T024 [P] Create `GET/POST app/api/comments/route.ts`: Zod-validated `{ postId, body }`; POST requires auth (401 otherwise) and creates a `Comment` visible immediately; GET returns only non-hidden comments for a `postId` (FR-045, `contracts/api.md` Comments)
- [ ] T025 [P] Build `components/comments/CommentForm.tsx` and `components/comments/CommentList.tsx`; wire into the article detail page (T017); prompt sign-in when unauthenticated (edge case)
- [ ] T026 [P] Write tests in `tests/api/comments.test.ts`: unauthenticated POST → 401, valid POST → 201 and immediately listed on GET, hidden comments excluded from GET

**Checkpoint**: US2 complete → readers can register, sign in, and comment. Validate independently.

---

## Phase 5: User Story 3 — Author Writes and Manages Articles (Priority: P1)

**Goal**: An author creates/edits/deletes their own articles in a Markdown editor with live preview and manages status/tags/category/SEO.
**Independent test**: As an author, create a fully-populated post, see live preview, publish it, edit it, change status, delete it — and confirm only own posts are editable (Quickstart V2).

- [ ] T027 Create `POST app/api/posts/route.ts`: Zod-validated `ZodPostCreate` (title, content, summary?, coverImage?, status?, categoryId, tagIds[], seoTitle?, seoDescription?, seoImage?), owner = authed user; enforce author/admin and that `categoryId`/`tagIds` reference valid entities; return 201 (FR-010/FR-011, `contracts/api.md`)
- [ ] T028 [P] Create `PATCH/DELETE app/api/posts/[id]/route.ts` and `PATCH app/api/posts/[id]/status/route.ts`: use `canManagePost` (T008) for owner/admin scoping; status transition sets `publishedAt` on first `DRAFT→PUBLISHED`; return 403/404 appropriately (FR-006/FR-012/FR-013)
- [ ] T029 [P] Build admin author-facing post editor `app/(admin)/admin/posts/new/page.tsx` and `app/(admin)/admin/posts/[id]/page.tsx` with the Markdown editor + live preview (T010), tag/category pickers, SEO fields, status toggle, and cover upload via T009 storage (upload-failure edge: inline error + retry, still saves without cover)
- [ ] T030 [P] Add admin trigger for public-page revalidation (research R5): call `revalidatePath`/`revalidateTag` after post mutations in T027–T028
- [ ] T031 [P] Write tests in `tests/api/posts-mutations.test.ts`: non-owner author → 403, owner → 200/201/204, status transition sets `publishedAt`, invalid `categoryId`/`tagIds` → 400

**Checkpoint**: US3 complete → authors can produce content. Validate independently.

---

## Phase 6: User Story 4 — Admin Manages Users, Content, Categories, Tags (Priority: P2)

**Goal**: An admin sees dashboard stats and manages content, categories, tags, and users, with in-use protection on tags/categories.
**Independent test**: Open dashboard, CRUD a category and a tag, verify in-use deletion is blocked with a clear message, and change a user's role (Quickstart V6/V7).

- [ ] T032 Create `GET/POST app/api/categories/route.ts`, `PATCH/DELETE app/api/categories/[id]/route.ts`: admin-only; DELETE returns `409` with `CODE CATEGORY_IN_USE` when related posts exist (FR-022/FR-024a, `contracts/api.md` Categories)
- [ ] T033 [P] Create `GET/POST app/api/tags/route.ts`, `PATCH/DELETE app/api/tags/[id]/route.ts`: admin-only; DELETE returns `409` with `CODE TAG_IN_USE` when related posts exist (FR-023/FR-024, `contracts/api.md` Tags)
- [ ] T034 [P] Create `GET app/api/users/route.ts` and `PATCH app/api/users/[id]/role/route.ts` (admin-only, Zod role enum) and `GET app/api/stats/overview/route.ts` returning totals (FR-040/FR-044, `contracts/api.md` Users & Stats)
- [ ] T035 [P] Build admin UI: dashboard `app/(admin)/admin/page.tsx` (stats from T034), category manager `app/(admin)/admin/categories/page.tsx`, tag manager `app/(admin)/admin/tags/page.tsx`, user manager `app/(admin)/admin/users/page.tsx`, and post list `app/(admin)/admin/posts/page.tsx` (FR-040/FR-041/FR-042/FR-043/FR-044); show 409 in-use messages inline
- [ ] T036 [P] Build the admin role-gated layout `app/(admin)/admin/layout.tsx` redirecting non-admins to login (edge case: unauthenticated access)
- [ ] T037 [P] Write tests in `tests/api/admin.test.ts`: in-use tag/category DELETE → 409, role change → 200 and reflected, stats endpoint returns expected totals, non-admin → 403 (SC-004/SC-006)

**Checkpoint**: US4 complete → full admin control. Validate independently.

---

## Phase 7: User Story 5 — Reader Comments and Engages (Priority: P2)

**Goal**: An authenticated reader posts comments and comments are visible; admin moderation is available.
**Independent test**: A reader posts a comment on an article and sees it; an admin can hide/delete it (Quickstart V5).

- [ ] T038 Create `PATCH/DELETE app/api/comments/[id]/route.ts` (admin-only): set `Comment.hidden` or delete (FR-045, `contracts/api.md` Comments)
- [ ] T039 [P] Extend `components/comments/CommentForm.tsx`/`CommentList.tsx` so admin sees hide/delete controls that call T038; revalidate the article page after a comment change
- [ ] T040 [P] Write tests in `tests/api/comment-moderation.test.ts`: admin PATCH `hidden=true` removes it from the public GET, DELETE removes it, non-admin → 403

**Checkpoint**: US5 complete → engagement loop closed. Validate independently.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T041 Add/verify ISR revalidation tags on home, tag, category, and article pages (research R5, FR-051) so admin edits reflect on next public load; add a 404 handler for unknown post slugs
- [ ] T042 [P] Add responsive breakpoints review across `components/layout` and post/admin pages (FR-050); verify mobile + desktop
- [ ] T043 [P] Add `.env.example` parity check + a Vercel deploy note (`vercel.json` / build settings) confirming ISR + local-image driver behavior on the platform
- [ ] T044 [P] Run full test suite (`pnpm test`) and coverage; fix regressions; confirm SC-001–SC-007 from the spec
- [ ] T045 Commit Conventional Commits per the constitution (`feat:`/`test:`/`docs:`) for each story's logical groups; add `README.md` quickstart referencing `quickstart.md`

---

## Dependencies & Execution Order

1. **Phase 1 → Phase 2** (blocking): schema, auth, storage, Markdown, layout, error helper
2. **Phase 3 (US1)**: depends on Phase 2. The reader-facing read path + `GET /api/posts`.
3. **Phase 4 (US2)**: depends on Phase 2 (auth, `register`); comment endpoints.
4. **Phase 5 (US3)**: depends on Phase 2 + US1 detail page (T017) for preview context; post mutation APIs.
5. **Phase 6 (US4)**: depends on Phase 2 + US3/US4 content + users; category/tag/user/stats APIs + admin UI.
6. **Phase 7 (US5)**: depends on US2 (comments exist) + US4 admin gating; moderation.
7. **Phase 8**: cross-cutting, after all stories.

**Story independence**: US1 (read), US2 (accounts+comments), US3 (author writes), US4 (admin), US5 (comment moderation) each test independently once Phase 2 is done. US4 and US5 build on earlier content but can be demoed standalone.

### MVP Scope

**User Story 1 + Phase 2** delivers a working read-only blog (public browsing). Adding **US3** yields the first author-produced content. Recommend shippable MVP = Phase 1–2 + US1 + US3.

## Parallel Opportunities

- Within Setup: T002–T006 are parallelizable.
- Within Foundational: T008–T012 parallel after T007.
- Within each story, `[P]` tasks touch distinct files (routes vs components vs tests).
- Across stories once Foundational is complete: one developer per story.

---

## Notes

- `[P]` = different files, no dependency on an incomplete task.
- Each user story is independently completable and testable.
- Verify tests fail before implementing where TDD is applied.
- Commit after each task or logical group (Conventional Commits).
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break independence.

# Implementation Plan: Personal Blog System

**Branch**: `001-blog-system` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

## Summary

Build a full-featured personal blog on Next.js 14 (App Router): a public read path
(paginated home, Markdown article detail, tag/category filter pages, about page),
a role-based user system (GitHub OAuth + email/password; admin/author/reader with
first-user-is-admin bootstrap), a Markdown article editor with live preview and
draft/published/archived lifecycle, tags (many-to-many) and categories (single,
in-use protected), a read-count metric, SEO metadata, comments with immediate
visibility + admin hide/delete, and an admin dashboard with content and user
management. Data is stored in PostgreSQL via Prisma; server input is validated with
Zod; all APIs are App Router Route Handlers with explicit error handling; pages are
function components styled with Tailwind and served via ISR. Images use local
storage with a reserved cloud-storage extension point.

## Technical Context

**Language/Version**: TypeScript (strict mode), Node 18+

**Primary Dependencies**: Next.js 14 (App Router), NextAuth.js, Prisma, Zod,
Tailwind CSS, a Markdown renderer (e.g. react-markdown + remark/rehype), Vitest +
@testing-library/react

**Storage**: PostgreSQL (via Prisma Client); local filesystem for v1 image uploads
(reserved cloud-storage interface)

**Testing**: Vitest + Testing Library (unit + component + API route tests)

**Target Platform**: Web browser; deployed to Vercel; responsive mobile + desktop

**Project Type**: Web application (full-stack Next.js)

**Performance Goals**: Homepage and article pages served as ISR static (LCP < 2.5s
target); search/filter responses perceived as instant; view counting deduped to
prevent inflation

**Constraints**: All DB access via Prisma (no raw SQL); all user input Zod-validated
server-side; every API route has explicit error handling + correct HTTP status codes;
function components + Hooks only

**Scale/Scope**: Personal/small community blog — modest article volume, single site,
a handful of content authors; three roles

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

All five principles are satisfied by the chosen approach; **no violations**.

| Principle | Status |
|-----------|--------|
| I. Function Components & Hooks | PASS — all UI is function components + Hooks |
| II. API via Route Handlers | PASS — all server APIs under `app/api/` |
| III. Prisma-Only Data Access | PASS — all persistence via Prisma Client |
| IV. Server-Side Input Validation | PASS — Zod on every user input |
| V. Error Handling & HTTP Semantics | PASS — each route handles errors + status codes |

Technology-stack and workflow constraints from the constitution (Tailwind, NextAuth,
Vercel, `.env.local` + `.env.example`, Vitest+Testing Library, Conventional Commits,
ESLint+Prettier, `components/` + `hooks/` layout, `prisma/schema.prisma`) are all
honored.

## Project Structure

### Documentation (this feature)

```text
specs/001-blog-system/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (API endpoint contracts)
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
app/
├── (public)/           # Reader-facing routes (ISR)
│   ├── page.tsx        # Home: paginated latest published articles
│   ├── about/page.tsx  # Static about page
│   ├── posts/[slug]/page.tsx   # Article detail (Markdown, metadata, tags, view count)
│   ├── tags/[tag]/page.tsx
│   └── categories/[category]/page.tsx
├── (auth)/
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── auth/[...nextauth]/route.ts
├── (admin)/admin/      # Authed admin dashboard
│   ├── layout.tsx      # role guard
│   ├── page.tsx        # dashboard stats
│   ├── posts/…         # list / new / [id] edit + status
│   ├── categories/…
│   ├── tags/…
│   └── users/…
├── api/                # Route Handlers (Zod-validated, Prisma-backed)
│   ├── posts/[id]/route.ts
│   ├── categories/route.ts
│   ├── tags/route.ts
│   ├── users/route.ts
│   ├── comments/route.ts
│   └── …
└── layout.tsx, globals.css, …

components/            # function components, per-feature subdirs
│   ├── posts/          # PostCard, PostEditor (Markdown + live preview), …
│   ├── comments/
│   └── layout/        # responsive nav, footer
hooks/                 # reusable client hooks (useMarkdownPreview, …)
lib/
│   ├── prisma.ts       # Prisma client singleton
│   ├── auth.ts         # NextAuth config (GitHub + Credentials)
│   ├── storage.ts      # image storage interface (local now, cloud reserved)
│   ├── markdown.ts
│   └── schemas.ts      # Zod schemas per endpoint
prisma/schema.prisma
.env.example
```

**Structure Decision**: Single Next.js App Router project. Route groups `(public)`,
`(auth)`, `(admin)` separate the public ISR surface, auth flows, and the role-gated
admin area. `components/` and `hooks/` follow the constitution; `lib/` centralizes
the Prisma singleton, auth config, and the swappable image-storage interface.

## Complexity Tracking

No constitution violations to justify.

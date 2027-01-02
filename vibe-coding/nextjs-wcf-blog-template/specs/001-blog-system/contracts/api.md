# API Endpoint Contracts

All routes are Next.js App Router Route Handlers. Every request body/query the
client sends is Zod-validated server-side before use (Constitution IV). Every
response carries an explicit status and a JSON envelope on error
(`{ "error": { "code", "message" } }`) (Constitution V).

Auth model: public routes are open; `/api/*` mutating routes require a valid
session; admin routes additionally require `role = ADMIN`. Authors may act on
their own posts. The `GET` read routes below are public except where noted.

## Posts

| Method | Route | Access | Request | Success | Errors |
|--------|-------|--------|---------|---------|--------|
| GET | `/api/posts` | public | query: `page`, `pageSize`, `tag`, `category`, `q`, `status` (status only with auth) | `200 { items, total, page, pageSize }` | 400 invalid params |
| GET | `/api/posts/[slug]` | public | path `slug` | `200 Post` (+ increments viewCount per R4) | 404 not found |
| POST | `/api/posts` | author/admin | `ZodPostCreate { title, content, summary?, coverImage?, status?, categoryId, tagIds[], seoTitle?, seoDescription?, seoImage? }` | `201 Post` | 400 validation; 401 unauth; 403 wrong author & not admin |
| PATCH | `/api/posts/[id]` | owning author/admin | `ZodPostUpdate` (partial) | `200 Post` | 403; 404 |
| DELETE | `/api/posts/[id]` | owning author/admin | — | `204` | 403; 404 |
| PATCH | `/api/posts/[id]/status` | owning author/admin | `{ status }` | `200 Post` | 400; 403; 404 |

## Categories

| Method | Route | Access | Request | Success | Errors |
|--------|-------|--------|---------|---------|--------|
| GET | `/api/categories` | public | — | `200 Category[]` | — |
| POST | `/api/categories` | admin | `{ name }` | `201 Category` | 400; 409 duplicate name |
| PATCH | `/api/categories/[id]` | admin | `{ name? }` | `200 Category` | 400; 404; 409 |
| DELETE | `/api/categories/[id]` | admin | — | `204` | **409 in-use** (FR-024a); 404 |

## Tags

| Method | Route | Access | Request | Success | Errors |
|--------|-------|--------|---------|---------|---------|
| GET | `/api/tags` | public | — | `200 Tag[]` | — |
| POST | `/api/tags` | admin | `{ name }` | `201 Tag` | 400; 409 duplicate |
| PATCH | `/api/tags/[id]` | admin | `{ name? }` | `200 Tag` | 400; 404; 409 |
| DELETE | `/api/tags/[id]` | admin | — | `204` | **409 in-use** (FR-024); 404 |

## Comments

| Method | Route | Access | Request | Success | Errors |
|--------|-------|--------|---------|---------|--------|
| GET | `/api/comments?postId=` | public | `postId` | `200 Comment[]` (non-hidden) | 400 |
| POST | `/api/comments` | authenticated | `{ postId, body }` | `201 Comment` | 400; 401 |
| PATCH | `/api/comments/[id]` | admin | `{ hidden? }` | `200 Comment` | 403; 404 |
| DELETE | `/api/comments/[id]` | admin | — | `204` | 403; 404 |

## Users & Roles

| Method | Route | Access | Request | Success | Errors |
|--------|-------|--------|---------|---------|---------|
| GET | `/api/users` | admin | — | `200 User[]` | 401; 403 |
| PATCH | `/api/users/[id]/role` | admin | `{ role }` | `200 User` | 400; 403; 404 |

## Auth (NextAuth)

- `GET/POST /api/auth/[...nextauth]` — GitHub + Credentials providers, JWT
  session. `POST /api/register` accepts `{ email, password, name }` and creates a
  `READER` (first user → `ADMIN`).

## Stats

| Method | Route | Access | Success |
|--------|-------|--------|---------|
| GET | `/api/stats/overview` | admin | `200 { totalPosts, totalViews, totalUsers, publishedPosts, drafts, … }` (FR-040) |

## Error Envelope (Constitution V)

```json
{ "error": { "code": "TAG_IN_USE", "message": "Tag \"x\" is in use and cannot be deleted." } }
```
Status codes used: 400 (validation), 401 (unauthenticated), 403 (forbidden
role/owner), 404 (not found), 409 (in-use / conflict), 500 (unexpected, with a
generic message — no stack leak).

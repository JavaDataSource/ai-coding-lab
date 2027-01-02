# UI Contracts (page-level behavior)

Frontend pages per spec. All are responsive (FR-050); public pages use ISR
(FR-051). Components are function components + Hooks.

## Public (reader) pages

- **Home** `/(public)/page.tsx` — paginated list of most recent published
  articles (title, summary, cover, tags, publish time). Page size and pagination
  control; server component fetches via `GET /api/posts?status=published` or a
  Prisma read. Acceptance: loads without error; next/prev works (SC-001).
- **Article detail** `/posts/[slug]` — renders Markdown; shows author, publish
  time, tags, and view count (FR-016). Loads a deduped view increment (R4).
  `generateMetadata` supplies SEO title/description/og:image (FR-017). Comments
  listed; signed-in reader can post (User Story 5).
- **Tag page** `/tags/[tag]` — lists published articles for the tag.
- **Category page** `/categories/[category]` — lists published articles for the
  category.
- **About** `/about` — static content authored by admin.

## Auth pages

- **Login** `/(auth)/login` — GitHub button + email/password form.
- **Register** `/(auth)/register` — email + password + name.

## Admin (role-gated)

- **Layout** `(admin)/admin/layout.tsx` — requires `role = ADMIN`, else redirect
  to login.
- **Dashboard** `/admin` — stats: total posts, total views, total users,
  published/draft counts (FR-040).
- **Posts** `/admin/posts` — table (list), new/edit form with Markdown editor +
  live preview, delete, status toggle (FR-041).
- **Categories** `/admin/categories` — CRUD; deleting an in-use category shows
  the 409 message (FR-042).
- **Tags** `/admin/tags` — CRUD; deleting an in-use tag shows the 409 message
  (FR-043).
- **Users** `/admin/users` — list + change role (FR-044).

## Reusable UI components (components/, hooks/)

- `components/posts/PostCard`, `PostEditor` (Markdown textarea + preview pane),
  `CommentList`/`CommentForm`, `components/layout/*` (responsive nav, footer).
- `hooks/useMarkdownPreview`, `hooks/usePagination`.

## Empty / loading / error states

- Empty search/filter → friendly empty state.
- Image upload failure → inline error + retry; article still saves without cover
  (edge case).
- Unauthenticated visit to admin → redirect to login.

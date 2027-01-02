# Feature Specification: Personal Blog System

**Feature Branch**: `[001-blog-system]`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "构建一个功能完整的个人博客系统，支持 GitHub OAuth + 邮箱密码登录、三种角色（管理员/作者/读者）、Markdown 文章系统（草稿/已发布/归档状态、标签、分类、搜索、阅读量、SEO）、前台页面（首页分页、文章详情、标签页、分类页、关于页）、后台管理（Dashboard、文章/分类/标签管理）、响应式设计、ISR 性能优化、图片上传。"

## Clarifications

### Session 2026-12-30

- Q: How does a user first become an admin or author, since new sign-ins default to reader? → A: The first user is auto-admin; an admin promotes others to author/admin via the admin user-management UI.
- Q: How should article view counts be measured, given that readers may reload pages and ISR can regenerate static views? → A: One view per detail-page load, recorded server-side, deduped per visitor within a short window.
- Q: Should comments be moderated before they appear, or shown to visitors immediately once posted? → A: Comments show immediately; an admin can hide or delete any comment afterward.
- Q: When an author or admin deletes a category that still has articles in it, what must happen to those articles? → A: Deletion is blocked while articles use the category, consistent with the in-use tag rule.

## User Scenarios & Testing

### User Story 1 - Reader Browses the Blog (Priority: P1)

An anonymous reader visits the blog homepage and browses the latest published articles. They can open an article to read the full content, see who wrote it, when it was published, and which tags it carries. They can also filter articles by a tag, by a category, or search by keyword.

**Why this priority**: The core value of a blog is that readers can discover and read content. Without a working public read path there is no product. This is the MVP.

**Independent Test**: Verify that an unauthenticated visitor can load the homepage, see a paginated list of published articles, click into an article to see its rendered content, metadata, and tags, and can filter by tag/category and search by keyword.

**Acceptance Scenarios**:

1. **Given** a reader is on the homepage, **When** the page loads, **Then** they see the most recently published articles in a paginated list.
2. **Given** a reader is on an article page, **When** the page loads, **Then** they see the article content, author info, publish time, tags, and a view count.
3. **Given** a reader is on a tag page, **When** the page loads, **Then** they see all published articles carrying that tag.
4. **Given** a reader searches by keyword, **When** results are shown, **Then** matching published articles are listed.

---

### User Story 2 - Reader Registers, Logs In, and Comments (Priority: P1)

A visitor who wants to participate registers an account with email and password, or signs in via GitHub. After logging in they are recognized as a reader and can leave comments on articles.

**Why this priority**: Reader accounts and commenting are central to the user system and turn a static blog into an interactive community. This is foundational alongside Story 1.

**Independent Test**: Verify that a new visitor can register with email/password, log out and log back in, sign in with GitHub, and post a comment as an authenticated reader.

**Acceptance Scenarios**:

1. **Given** a visitor wants an account, **When** they register with a valid email and password, **Then** an account is created and they are signed in with the reader role.
2. **Given** a visitor has a GitHub account, **When** they choose GitHub sign-in, **Then** they are authenticated and assigned the reader role.
3. **Given** a logged-in reader is on an article, **When** they submit a comment, **Then** the comment is visible and attributed to their account.

---

### User Story 3 - Author Writes and Manages Articles (Priority: P1)

A user with the author role creates, edits, and deletes their own articles using a Markdown editor with live preview. They can set the title, content, summary, cover image, tags, category, SEO metadata, and move an article between draft, published, and archived states.

**Why this priority**: Content production is the heart of the blog. Authors producing well-structured, categorized, discoverable articles is the primary workflow that the reader experience (Story 1) depends on.

**Independent Test**: Verify that a user with the author role can create an article with all fields in the Markdown editor, preview it live, publish it, edit it later, change its status, and delete it — and that only the author's own articles (or, for an admin, all articles) are within their editable scope.

**Acceptance Scenarios**:

1. **Given** an author is in the article editor, **When** they type Markdown, **Then** they see a live rendered preview.
2. **Given** an author has an article, **When** they switch its status to published, **Then** the article becomes visible to readers.
3. **Given** an author is on an article, **When** they assign tags and a category, **Then** those are reflected on the article detail and filter pages.
4. **Given** an author edits one of their own articles, **When** they save, **Then** the changes persist and the article reflects the update.

---

### User Story 4 - Admin Manages Users, Content, Categories, and Tags (Priority: P2)

A user with the admin role has a dashboard showing aggregate statistics (article count, total views, etc.) and can manage all content and users: create, edit, delete articles regardless of author; manage categories; manage tags; and manage users. Tags that are currently in use cannot be deleted.

**Why this priority**: Administration and global statistics round out the system for operators. It is important but builds on the content model established in Story 3, so it can ship after the author workflow.

**Independent Test**: Verify that an admin can see the dashboard stats, manage categories (CRUD), manage tags (CRUD with in-use protection), and view/edit/delete any article and manage users.

**Acceptance Scenarios**:

1. **Given** an admin opens the dashboard, **When** it loads, **Then** they see statistics such as total article count and total view count.
2. **Given** an admin edits a category, **When** they save, **Then** the change is reflected across all articles in that category.
3. **Given** an admin attempts to delete a tag that is in use, **When** they try, **Then** the system refuses and explains the tag is in use.
4. **Given** an admin manages users, **When** they change a user's role, **Then** that user's access reflects the new role.

---

### User Story 5 - Reader Comments and Engages (Priority: P2)

An authenticated reader can post comments on articles, and comments are visible on the article page.

**Why this priority**: Engagement deepens the value of the blog. It depends on the reader account (Story 2) and the article detail page (Story 1).

**Independent Test**: Verify that a logged-in reader can post a comment on an article and see it displayed on the article page.

**Acceptance Scenarios**:

1. **Given** a logged-in reader is on an article, **When** they submit a valid comment, **Then** it is displayed attributed to them immediately.
2. **Given** a reader is not logged in and attempts to comment, **When** they try, **Then** they are prompted to sign in.
3. **Given** an admin views a comment, **When** they hide or delete it, **Then** it no longer appears on the article page.

---

### Edge Cases

- What happens when an author tries to edit or delete another author's article? They are denied; only their own (and admin for all) are in scope.
- How does the system handle an article whose category is deleted? Category deletion is blocked while the category is in use (FR-024a); the admin must re-home or remove the articles first.
- What happens when a tag in use is deleted? It is blocked with a clear message.
- What happens when an unauthenticated visitor tries to access a reader/admin-only page or API? They are redirected to sign in or the request is rejected.
- How does an article with draft/archived status behave on public pages? It is hidden from the reader-facing list and detail views.
- What happens when a keyword search returns no matches? A friendly empty state is shown.
- What happens when an image upload fails? The user is told and can retry; the article can be saved without a cover.
- How does a user whose GitHub sign-in fails handle it? A clear error and a fallback to email/password.

## Requirements

### Functional Requirements

**Authentication & Roles**
- **FR-001**: System MUST allow users to sign in with GitHub OAuth.
- **FR-002**: System MUST allow users to register and sign in with email and password.
- **FR-003**: System MUST assign every user one of three roles: admin, author, or reader.
- **FR-004**: System MUST assign the reader role to newly registered and newly GitHub-signed-in users by default.
- **FR-004a**: The very first user to sign in MUST automatically be assigned the admin role. Thereafter, only an existing admin MUST be able to promote or demote a user between author and admin via the admin user-management UI; no self-promotion is permitted.
- **FR-005**: An admin MUST be able to view and manage all content and all users.
- **FR-006**: An author MUST be able to create, edit, and delete their own articles.
- **FR-007**: A reader MUST be limited to browsing content and posting comments; readers MUST NOT be able to create or edit articles or manage content.

**Article Management**
- **FR-010**: Authors MUST be able to write article content in Markdown with a live preview.
- **FR-011**: An article MUST support a title, Markdown content, a summary, a cover image, tags, and a category.
- **FR-012**: An article MUST have exactly one status among draft, published, and archived.
- **FR-013**: Authors MUST be able to switch an article between draft, published, and archived.
- **FR-014**: System MUST allow filtering and searching articles by tag, by category, and by keyword.
- **FR-015**: Only published articles MUST be visible on reader-facing pages; draft and archived articles MUST be hidden from the public.
- **FR-016**: An article detail page MUST display a view count for the article.
- **FR-016a**: A view is counted once per load of the article detail page and recorded server-side, deduplicated per visitor within a short time window so repeated reloads do not inflate the count. The dashboard total-view statistic (FR-040) is the sum of these counts across all articles.
- **FR-017**: An article MUST support SEO metadata configuration: title, description, and og:image.
- **FR-018**: An article MUST support image uploads for its cover image, initially using local storage with a reserved extension point for cloud storage.

**Tags & Categories**
- **FR-020**: An article MAY have many tags (many-to-many relationship).
- **FR-021**: An article MUST belong to exactly one category (single-select relationship).
- **FR-022**: Admins MUST be able to create, read, update, and delete categories.
- **FR-023**: Admins MUST be able to create, read, and update tags.
- **FR-024**: A tag that is currently in use MUST NOT be deletable; the system MUST prevent deletion and surface the constraint.
- **FR-024a**: A category that still has articles assigned to it MUST NOT be deletable; the system MUST prevent deletion and surface the constraint. An admin must re-home or remove the articles before the category can be deleted.

**Front Pages**
- **FR-030**: The homepage MUST show a paginated list of the most recently published articles.
- **FR-031**: The article detail page MUST render the Markdown content and show author info, publish time, and tags.
- **FR-032**: A tag page MUST filter and list articles by the selected tag.
- **FR-033**: A category page MUST filter and list articles by the selected category.
- **FR-034**: An about page MUST exist as a static page.

**Backend Administration**
- **FR-040**: The admin dashboard MUST display statistics including total article count and total view count.
- **FR-041**: Admins MUST be able to manage articles: list, create, edit, delete, and switch status.
- **FR-042**: Admins MUST be able to manage categories (CRUD).
- **FR-043**: Admins MUST be able to manage tags (CRUD, with in-use deletion protection per FR-024).
- **FR-044**: Admins MUST be able to manage users and their roles.
- **FR-045**: A posted comment MUST be visible to visitors immediately; admins MUST be able to hide or delete any comment afterward. There is no pre-approval queue.

**Non-Functional**
- **FR-050**: The interface MUST be responsive and usable on both mobile and desktop.
- **FR-051**: The system MUST use incremental static regeneration for the homepage and article pages to keep them performant.
- **FR-052**: The system MUST support image uploads with local storage initially and a reserved interface for cloud storage.

### Key Entities

- **User**: A person who can sign in. Has email, display name, an avatar (from GitHub where available), and a role (admin / author / reader). Authenticated via GitHub OAuth or email/password.
- **Article**: A piece of content with title, Markdown content, summary, cover image, SEO metadata, status (draft/published/archived), publish time, a view count, an owning author, a single category, and many tags.
- **Tag**: A label with a name, shared across many articles (many-to-many).
- **Category**: A grouping with a name, that each article belongs to exactly one of.
- **Comment**: A reader's note attached to an article, attributed to a user, with a timestamp.

## Success Criteria

### Measurable Outcomes

- **SC-001**: An anonymous visitor can load the homepage and read a published article end-to-end without errors.
- **SC-002**: A new visitor can complete registration or GitHub sign-in and post a comment on an article in under 3 minutes.
- **SC-003**: An author can create an article with all fields (Markdown, summary, cover, tags, category, SEO) and publish it in under 5 minutes.
- **SC-004**: An admin can see live article-count and total-view statistics on the dashboard without manual calculation.
- **SC-005**: Article listing and search/filter results are accurate: every returned article matches the applied tag, category, or keyword, and no draft/archived article appears publicly.
- **SC-006**: The system prevents all out-of-scope actions (reader editing articles, author editing others' articles, deleting an in-use tag) with clear, non-broken feedback.
- **SC-007**: 90% of readers can complete the primary task (find and read an article) on their first attempt without assistance.

## Assumptions

- Default role for new sign-ins (email or GitHub) is reader; admin and author roles are assigned by an existing admin, not self-selected.
- "Total views" is a per-article view count aggregated for the dashboard; a view is counted per article-detail load.
- Comments are visible on article pages to all visitors; only authenticated readers (and above) can post.
- Category deletion is blocked while a category is in use, consistent with the tag in-use protection principle (FR-024a).
- Local image storage is the v1 implementation; the cloud storage extension point is defined but not implemented.
- The "about page" is a simple static page whose content is authored by the admin.
- ISR revalidation interval and page sizes for pagination are implementation choices, not specified here.

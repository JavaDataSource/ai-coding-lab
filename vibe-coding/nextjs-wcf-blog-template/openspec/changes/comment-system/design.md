# Design

## 背景

项目已经拥有一套可工作的平铺评论系统：

- **数据**：`prisma/schema.prisma` 中的 `Comment { id, postId, authorId, body, hidden, createdAt }`，
  与 `Post`、`User` 关联；迁移历史在 `prisma/migrations/`。
- **API**：`app/api/comments/route.ts`（GET 公开、POST 仅限登录用户），
  `app/api/comments/[id]/route.ts`（PATCH/DELETE 仅限管理员）。
- **UI**：`components/comments/CommentList.tsx`、`components/comments/CommentForm.tsx`，
  由 `app/posts/[slug]/page.tsx` 渲染。
- **Schemas**：`lib/schemas.ts` 中的 `commentCreateSchema`、`commentModerateSchema`。
- 鉴权使用 NextAuth（邮箱/密码 + GitHub）。管理员角色位于 `User.role`。
- 目前没有评论管理后台页面；仪表盘上的统计卡链接到 `/admin/posts`。

Proposal 提出的「从零开始、尽可能完整」的目标，通过*扩展*现有实现（而非推倒重来）达成：
每个新行为都嵌入现有的路由/组件/schema，迁移为增量式。

## 目标 / 非目标

**目标：**

- 无需账号即可进行游客评论（必填昵称、邮箱可选）。
- 支持嵌套回复树，且限定在同一篇文章内。
- 评论列表支持分页，避免长评论线程拖慢页面加载。
- 作者自我管理：评论者可隐藏/删除自己的评论。
- 专门的管理员后台，可跨文章管理评论。

**非目标：**

- 不支持评论编辑（如有需要后续再加）。
- 不做邮件通知 / 摘要。
- 不做频率限制或垃圾评分（除非验证器强制要求）。
- 不提供公开的评论 API Token；管理操作仍基于会话。

## 决策

### 1. 游客身份模型：`authorId` 可空 + `guestName`

游客评论没有对应的 `User` 行，因此 `authorId` 变为 `String?`。游客身份直接存储在评论上：
`guestName String`（游客必填）与 `guestEmail String?`。显示名通过统一 helper 解析：
`authorId ? user.name : guestName`。

- **备选方案**：为每个游客创建一条 `User` 记录。被否决——会污染用户表，
  且增加管理后台用户面板的复杂度。

### 2. 通过 `parentId` 自关联实现回复树

在 `Comment` 上增加 `parentId String?` 自关联。回复必须与父评论同一篇文章；
POST handler 通过一次查询校验（加载父评论并检查 `parent.postId === targetPostId`）。
Schema 不限制树深度——UI 支持任意嵌套，但列表接口可按性能需要限制深度。

- **备选方案**：物化路径（materialized path）。被否决——对于博客评论的树深度而言过于复杂；
  自关联 + 读路径构建树更简单。

### 3. 基于 `id`（cuid 可按字典序排序）的游标分页

`GET /api/comments` 接受 `postId`（必填）、`limit`（默认 50、最大 100）、`cursor`（上一页末条 id）。
响应为 `{ items, nextCursor }`；"是否有更多"由返回条目数是否等于 `limit` 推导。保持最旧优先。

- **备选方案**：页码分页。被否决——在评论插入时游标不会失效。

### 4. 管理权限矩阵

`PATCH`/`DELETE` `/api/comments/[id]` 允许：(a) 管理员；或 (b) 评论作者。
"作者"定义：`comment.authorId === session.user.id`。对于游客评论，会话用户
**不能**自我修改（依据 spec 中*Guest moderation restrictions*，游客评论仅管理员可管理），
这样既保留了账号持有者的自助管理，又让游客评论的管理保持管理员权限。

- **备选方案**：让游客通过匹配 `guestEmail` 认领自己的评论。被否决——邮箱可选且不唯一，
  无法可靠验证身份。

### 5. 管理后台评论面板

新建 `app/admin/comments/page.tsx`（客户端组件），列出评论（附文章标题、作者、正文、隐藏状态）
以及隐藏/删除控件。数据来源为新 `GET /api/comments?all=1&hidden=true` 管理员变体
（或独立路由 `/api/admin/comments`）。仪表盘统计卡的 `href` 更新指向该页面。

- **备选方案**：复用 `/api/comments` 的查询参数标志。已采纳——避免新增路由；
  handler 内部做管理员会话校验。

## 风险 / 取舍

- [游客彼此难以区分，垃圾评论可以伪造 `guestName`] → 管理后台 + 管理员管理兜底；
  频率限制当前为既定非目标。
- [`authorId` 可空是 **BREAKING** 变更，影响现有 API 消费者] → 同一变更内更新
  已知的内部消费者（`CommentList`、`CommentForm`、帖子页）；项目为内部项目，无外部消费者。
- [读路径构建树为 O(n)/每篇文章] → 博客级评论量可接受；通过分页限制列表深度。
- [自关联 + 有数据的表执行迁移] → 纯增量迁移（`parentId` 可空、`authorId` 可空、新增游客字段），
  无需回填数据。

## 迁移计划

1. 通过 `prisma migrate dev` 为 `Comment` 增加字段（增量、向后兼容）。
2. 更新 `lib/schemas.ts`（`commentCreateSchema`、新的管理权限校验）。
3. 更新两条 API 路由，新增管理后台页面。
4. 回滚：`prisma migrate revert` 回退到上一次迁移；UI 变更随 diff 回退。

## 未决问题

- 无——管理权限矩阵与游客身份模型已由 spec 固定。

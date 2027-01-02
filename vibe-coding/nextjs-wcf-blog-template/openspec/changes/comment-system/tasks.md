# Tasks

## 1. 数据模型

- [x] 1.1 在 `prisma/schema.prisma` 中扩展 `Comment` 模型，新增 `guestName String?`、`guestEmail String?`、可空的 `authorId String?` 以及 `parentId String?` 自关联；用 `npx prisma validate` 校验 schema 可解析
- [x] 1.2 用 `npm run db:migrate` 生成增量迁移；确认迁移只新增字段（无数据回填），且应用可基于新 schema 正常启动

## 2. Schemas 与鉴权 guard

- [x] 2.1 更新 `lib/schemas.ts` 中的 `commentCreateSchema`，接受可选的 `guestName`、`guestEmail` 和 `parentId`；游客提交（无会话）时必填 `guestName`；在 `tests/` 中补充单测覆盖游客与登录两种形态
- [x] 2.2 新增管理权限校验 helper（管理员或评论作者可管理；游客不能自我修改），并补充单测确认管理员放行、作者放行、陌生人拒绝三种情形

## 3. API — 创建与列表

- [x] 3.1 扩展 `app/api/comments/route.ts` 的 `POST`，支持存储游客身份并校验 `parentId`（必须存在且与目标文章同一篇）；用 curl 验证：游客带昵称可成功、跨文章回复返回 400
- [x] 3.2 更新 `app/api/comments/route.ts` 的 `GET`，返回回复树（或带 `parentId` 的平铺列表），支持 `limit`/`cursor` 分页，并为游客条目输出作者显示名；用 curl 验证：返回有界页且在仍有更多时附带 `nextCursor`

## 4. API — 管理

- [x] 4.1 更新 `app/api/comments/[id]/route.ts` 的 `PATCH`/`DELETE`，应用新的权限矩阵（管理员或作者本人；拒绝游客管理他人评论）；用 curl 验证：管理员隐藏返回 200、作者删除自己评论返回 204、非管理员陌生人返回 403
- [x] 4.2 新增管理员列表变体（如 `GET /api/comments?all=1` 或 `/api/admin/comments`，仅限管理员，包含被隐藏评论）；用 curl 验证：管理员可见隐藏评论、非管理员返回 403

## 5. UI — 帖子页

- [x] 5.1 更新 `components/comments/CommentList.tsx`，渲染嵌套回复、显示游客作者，并为管理员与作者各自提供隐藏/删除控件；在浏览器或 Vitest/RTL 测试中验证：回复嵌套显示、非作者看不到删除控件
- [x] 5.2 更新 `components/comments/CommentForm.tsx`，未登录时展示游客昵称/邮箱字段，回复模式下显示所回复对象；在浏览器验证可提交游客评论与回复
- [x] 5.3 更新 `app/posts/[slug]/page.tsx`，向表单传递父评论/文章上下文，并为列表接入「加载更多」分页；验证页面可渲染顶级与嵌套评论，且加载更多能拉取下一页

## 6. 管理后台

- [x] 6.1 创建 `app/admin/comments/page.tsx`，列出评论（含文章标题、作者、正文、隐藏状态）并接入第 4.2 任务的隐藏/删除控件；验证页面能列出隐藏评论且控件正确调用管理接口
- [x] 6.2 更新 `app/admin/page.tsx` 的仪表盘统计卡，链接指向 `/admin/comments`；验证链接可解析且路由正常渲染

## 7. 验证

- [ ] 7.1 运行 `npm test`、`npm run lint`、`npm run build` 全部通过；确认既有评论测试无回归，且新管理路由通过类型检查
- [ ] 7.2 端到端手动验收：游客发表、某用户回复、管理员在后台隐藏该游客评论、作者删除自己的评论；在运行中的应用中逐一验证

## Workflow follow-up

- 满足项目评审要求后归档该变更。
- 验证归档结果。

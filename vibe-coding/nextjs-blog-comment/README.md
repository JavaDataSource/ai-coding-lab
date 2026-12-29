# Next.js 博客 · 评论区增强版

在 [nextjs-blog](../nextjs-blog/) 基础上加入**文章评论区**的简化变体：同样基于 Next.js（App Router）+ Prisma + PostgreSQL，但聚焦「评论」这一能力，去掉了后台 Markdown 编辑器、图片上传等，用于对比/演示评论模块的独立实现。

## 与 nextjs-blog 的差异

- 新增 `components/comments/`（`CommentForm` / `CommentList` / `CommentItem`）与评论 API
- 精简后台（仅保留基础文章管理），不含 Markdown 编辑器、图片上传
- 无 Vitest 测试套件

## 技术栈

- Next.js 16（App Router）+ React 19 + TypeScript
- 数据层：Prisma + PostgreSQL
- 认证：NextAuth v5（GitHub OAuth + 邮箱，`@auth/prisma-adapter`）
- 富文本：`react-markdown` + `remark-gfm` + `rehype-highlight` + `rehype-sanitize`
- 样式：Tailwind CSS 4
- 其它：`resend`、`slugify`、`bcryptjs`、`zod`

## 项目结构

```
app/
  (public)/        # 前台：文章列表 / 详情 + 评论区
  admin/           # 精简后台
components/
  auth/  blog/  comments/  ui/
lib/
  auth.ts  prisma.ts  storage.ts  validations/  slug.ts
prisma/
  schema.prisma
specs/             # specify 规格：001-personal-blog-system / 002-blog-ui-polish
```

## 快速开始

1. 安装依赖（`postinstall` 会自动 `prisma generate`）

   ```bash
   npm install
   ```

2. 配置环境

   ```bash
   cp .env.example .env
   ```

   填写 `DATABASE_URL`（PostgreSQL）与 NextAuth / 邮件相关配置。

3. 初始化数据库

   ```bash
   npx prisma migrate dev
   ```

4. 启动开发服务器

   ```bash
   npm run dev
   ```

5. 其它

   ```bash
   npm run lint
   npm run build && npm run start
   ```

## 相关文档

- 完整博客系统：[../nextjs-blog/](../nextjs-blog/)
- 上游教程：[../../README.md](../../README.md)

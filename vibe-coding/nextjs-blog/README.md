# Next.js 个人博客系统

基于 Next.js（App Router）+ Prisma + PostgreSQL 的完整个人博客系统：支持用户认证（GitHub OAuth + 本地邮箱）、文章管理后台（Markdown 编辑器）、分类/标签、评论、浏览量、图片上传、邮件通知等。

> 本项目通过 [`specify`](https://github.com/specify-sh/specify) 流程（`.specify/`、`specs/`、`prompts/`）迭代构建，含 `001-personal-blog-system` 与 `002-blog-ui-polish` 两个规格。

## 技术栈

- Next.js 16（App Router）+ React 19 + TypeScript
- 数据层：Prisma + PostgreSQL
- 认证：NextAuth v5（GitHub OAuth + 邮箱密码，`@auth/prisma-adapter`）
- 富文本：`react-markdown` + `remark-gfm` + `rehype-highlight` + `rehype-sanitize`（渲染）与 `@uiw/react-md-editor`（后台编辑）
- 样式：Tailwind CSS 4
- 测试：Vitest
- 其它：`resend`（邮件）、`slugify`、`bcryptjs`

## 项目结构

```
app/
  (public)/        # 前台：首页列表、文章详情、分类/标签、搜索
  admin/           # 后台：仪表盘、文章管理（Markdown 编辑器）
components/
  admin/  auth/  blog/  ui/   # 分域组件
lib/
  auth.ts  prisma.ts  storage/  validations/  sanitize.ts  slug.ts
prisma/
  schema.prisma    # User / Article / Category / Tag / Comment / View …
  seed.ts          # 管理员种子（prisma.seed）
```

## 数据模型（Prisma）

- `User`：`Role`（ADMIN / AUTHOR / READER）
- `Article`：`ArticleStatus`（DRAFT / PUBLISHED / ARCHIVED）
- `Category`、`Tag`、`Comment`、浏览量等

## 快速开始

1. 安装依赖

   ```bash
   npm install
   ```

2. 配置环境（复制 `.env.example` 为 `.env`）

   ```bash
   cp .env.example .env
   ```

   需要填写 `DATABASE_URL`（PostgreSQL）、`NEXTAUTH_SECRET`、GitHub OAuth 凭据（可选）、`RESEND_API_KEY`（可选）与 `ADMIN_EMAIL` / `ADMIN_PASSWORD`。

3. 初始化数据库

   ```bash
   npx prisma generate
   npx prisma migrate dev
   npx prisma db seed        # 创建管理员账号
   ```

4. 启动开发服务器

   ```bash
   npm run dev
   ```

5. 其它

   ```bash
   npm run lint
   npm run format             # Prettier
   npm test                  # Vitest
   npm run build && npm run start
   ```

## 相关文档

- 上游教程：[../../README.md](../../README.md)
- 同系列带评论增强版：[../nextjs-blog-comment/](../nextjs-blog-comment/)

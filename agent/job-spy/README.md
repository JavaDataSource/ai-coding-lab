# Job Spy — JD 智能分析 · 求职匹配助手

基于 Next.js + Vercel AI SDK 的求职助手：粘贴职位描述（JD）与简历，运行多步 AI 流水线分析匹配度、技能缺口与投递策略。

## 技术栈

- Next.js 15（App Router）+ React 19 + TypeScript
- 数据层：`@prisma/client`
- UI：`shadcn` 风格组件 + `lucide-react` 图标
- AI：Vercel AI SDK（`@ai-sdk/anthropic` / `@ai-sdk/openai`）

## 项目结构

```
src/
  app/
    page.tsx                    # 入口页：JD/简历输入 + 流水线视图 + 对比页
    api/
      chain/parse-jd/route.ts   # 解析 JD
      chain/analyze/route.ts    # 分析匹配度
      chain/match-skills/route.ts # 技能匹配
      chain/strategize/route.ts # 制定策略
      compare/route.ts          # 多 JD 对比
      single-prompt/route.ts    # 单提示词（对比模式用）
  components/                   # JDInput / ResumePanel / PipelineView / 各卡片
  hooks/                        # usePipeline / useSinglePrompt / useComparison
  lib/                          # model / prompts / schemas / store / utils
```

## 快速开始

1. 安装依赖

   ```bash
   npm install
   ```

2. 配置模型（复制 `.env.example` 为 `.env`）

   ```bash
   cp .env.example .env
   ```

   默认 `MODEL_PROVIDER=anthropic`，按需改为 `openai` 并设置 `MODEL_NAME` / `MODEL_BASE_URL`。

3. 初始化 Prisma（首次运行需要数据库）

   ```bash
   npx prisma generate
   ```

4. 启动开发服务器

   ```bash
   npm run dev
   ```

5. 构建 / 启动生产

   ```bash
   npm run build
   npm run start
   ```

## 使用方式

- 输入 JD 文本与简历，点击运行：
  - **链式流水线（chain）**：解析 → 分析 → 技能匹配 → 策略，逐步输出。
  - **对比模式（compare）**：链式流水线与单提示词两种路径并行，结果并排比较。

## 相关文档

- 上游教程：ai-coding-lab「Agent 编排模式」系列

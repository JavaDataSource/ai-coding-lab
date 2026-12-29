# Mastra Agent 编排实战 · 可视化 Demo

四种 Agent 编排模式（Workflow / Supervisor / Handoff / Council）的可交互可视化 Demo，配合根教程一起阅读。

## 技术栈

- **前端**：Vite + React 19 + `@xyflow/react`（流程图画布，节点随执行状态高亮）
- **后端**：Express（SSE 流式推送执行事件）+ Mastra `@mastra/core` + Vercel AI SDK（`@ai-sdk/openai`）
- **演示编排**：`server/demos/01-workflow.ts` ~ `05-hybrid.ts`

## 演示场景

| 文件 | 模式 | 说明 |
|------|------|------|
| `01-workflow.ts` | Workflow | 博客发布流水线：写作 → SEO → 社媒，路径写死、严格串行 |
| `02-supervisor.ts` | Supervisor | 总管分派任务给子 Agent |
| `03-handoff.ts` | Handoff | Agent 间移交控制权 |
| `04-council.ts` | Council | 多 Agent 议会投票 |
| `05-hybrid.ts` | Hybrid | 混合编排 |

## 快速开始

1. 安装依赖

   ```bash
   npm install
   ```

2. 配置模型（复制 `.env.example` 为 `.env`）

   ```bash
   cp .env.example .env
   ```

   默认 `OPENAI_API_KEY` + `MODEL_ID=gpt-5.5`，可改 `OPENAI_BASE_URL` 指向任意 OpenAI 兼容端点。

3. 启动（同时拉起前端 Vite 与后端 Express）

   ```bash
   npm run dev
   ```

   - 前端：`http://localhost:5173`（Vite 默认端口）
   - 后端 API：`http://localhost:3001`（`server/index.ts`）

4. 可选

   ```bash
   npm run dev:server   # 只跑后端
   npm run dev:web      # 只跑前端
   npm run cli          # 在终端直接跑某个 demo（tsx server/cli.ts）
   ```

## 相关文档

- 上游教程：[../../README.md](../../README.md) 中「Agent 编排模式实战项目」

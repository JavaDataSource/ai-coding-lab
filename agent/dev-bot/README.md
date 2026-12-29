# DevBot — 开发者智能助手路由系统

**Agent 路由模式（Router / Multi-Agent Orchestration）实战示例**：把用户消息识别为意图，再分派给专职 Handler（LLM 工具）处理。

- 技术栈：TypeScript + Node 20+ + [`ai`](https://ai-sdk.dev)（Vercel AI SDK，`@ai-sdk/openai` / `@ai-sdk/anthropic`）+ `zod`
- 形态：终端 CLI（`node` 直接运行 `.ts`，通过 `tsx`），依赖 `chalk` / `boxen` / `marked-terminal` 做美化
- 可选多模型路由：`@ai-sdk/openai` + `@ai-sdk/anthropic`

## 项目结构

```
src/
  index.ts           # CLI 入口：readline 交互循环 + 路由 + Markdown 渲染
  router/
    llm-router.ts    # LLM 路由（基于 ai-sdk generateObject + zod 意图枚举）
    rule-router.ts   # 规则路由（关键词兜底，零成本，用于离线/省钱场景）
    router-pipeline.ts# 路由流水线：先规则、后 LLM 的降级编排
  handlers/
    code-explainer.ts# 解释代码
    bug-detective.ts # 修 bug
    code-generator.ts# 生成代码
    doc-searcher.ts  # 检索文档
    clarifier.ts     # 意图不明确时的澄清追问
  config/
    model.ts         # 按 MODEL_PROVIDER 选择 ai-sdk 模型
    prompts.ts       # 各 Handler 的 system prompt
    routes.ts        # 路由表与意图类型
  types/index.ts     # Intent / Handler / Message 等类型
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

   默认配置使用 OpenAI 兼容接口（示例为 `qwen-plus`），可替换为 Anthropic 或任何兼容端点。

3. 运行 CLI

   ```bash
   npm start        # 等价于 node --env-file=.env --import=tsx src/index.ts
   ```

4. 运行测试

   ```bash
   npm test         # 等价于 tsx --test test/router.test.ts
   ```

## 路由模式说明

- **规则路由（`rule-router`）**：先用关键词/正则判断意图，命中直接分派；成本低、确定性强，作为第一道。
- **LLM 路由（`llm-router`）**：未命中规则时，把消息交给 LLM 输出结构化意图（`generateObject` + zod 枚举）。
- **流水线降级（`router-pipeline`）**：编排「规则 → LLM」的顺序与回退，保证既有离线/省钱场景，也有复杂场景的兜底。
- **`clarifier`**：当意图为 `unclear` 时，反问用户澄清；下一轮输入自动重路由（`isReroute`）。

## 相关文档

- 上游教程：ai-coding-lab「Agent 编排模式」系列
- 根目录：[../../README.md](../../README.md)

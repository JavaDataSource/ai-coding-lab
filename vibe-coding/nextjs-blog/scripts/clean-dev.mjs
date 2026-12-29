#!/usr/bin/env node
/**
 * 清理残留的 next dev 实例：
 *  1. 杀掉占用 PORTS 端口的所有进程
 *  2. 删除 .next/dev/lock 锁文件
 *
 * 跨平台（Windows / macOS / Linux），不依赖额外 npm 包。
 */
import { execSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";

const PORTS = [3000, 3001];
const LOCK = path.resolve(".next/dev/lock");
const isWin = process.platform === "win32";

function killPort(port) {
  let pids;
  try {
    const out = isWin
      ? execSync(`powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess"`, {
          encoding: "utf8",
        })
      : execSync(`lsof -tiTCP:${port} -sTCP:LISTEN 2>/dev/null || true`, { encoding: "utf8" });
    pids = [...new Set(out.split(/\s+/).filter(Boolean))];
  } catch {
    return;
  }
  for (const pid of pids) {
    try {
      // 先正常终止，失败再强制
      execSync(isWin ? `taskkill /PID ${pid} /T` : `kill -TERM ${pid}`, { stdio: "ignore" });
    } catch {}
  }
  // 二次强制（Windows 上 taskkill 默认非强制）
  for (const pid of pids) {
    try {
      execSync(isWin ? `taskkill /PID ${pid} /T /F` : `kill -KILL ${pid}`, { stdio: "ignore" });
    } catch {}
  }
  if (pids.length) console.log(`[clean-dev] killed PIDs ${pids.join(", ")} on port ${port}`);
}

for (const p of PORTS) killPort(p);

// 等一会儿让端口释放
if (!isWin) execSync("sleep 1", { stdio: "ignore" });

if (existsSync(LOCK)) {
  rmSync(LOCK, { force: true });
  console.log("[clean-dev] removed .next/dev/lock");
}
console.log("[clean-dev] done — safe to start next dev");

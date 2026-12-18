# Lab 6 • Part 1 — Modern Web Engineering, Media Security, MCP v2 & CI Gates

- **Sinh viên:** Nguyễn Minh Hiếu — **MSSV:** `24520505`
- **Nguồn đề bài:** Smart Software System Team (S3T) • UIT-VNUHCM | Lab 6 • Part 1
- **GitHub:** `https://github.com/Hiuditlep/Exercise-6`

## 1. Cấu trúc Monorepo

- `apps/web`: React 19 (`createRoot`), TypeScript Strict, Zod, Firebase v10+ Modular SDK, accessible `<dialog>`/`useId()`, native `FormData`, Pusher delta sync (`Ex 0.1`, `Ex 0.2`).
- `services/api`: Express 5, Mongoose 8, S3/R2 Presigned PUT (`expiresIn <= 300s`), `multer >= 2.3.0`, giới hạn `5MB`, kiểm tra binary magic bytes (`Ex 1.1`, `Ex 1.2`).
- `services/mcp-qa`: MCP Server v2 (`@modelcontextprotocol/server` + `zod/v4`), kỷ luật `stdio`/`stderr`, HTTP Origin check (`403`), `ToolLoopAgent` có `stopWhen` & `user-approval` (`Ex 2.1`, `Ex 2.2`).
- `AGENTS.md` + `*/AGENTS.md` & `.github/workflows/ci.yml`: Phân cấp quy tắc monorepo chuẩn AAIF & 4 CI gates (`Ex 3.1`).
- Tài liệu bổ trợ: [`TASK_DECOMPOSITION.md`](./TASK_DECOMPOSITION.md), [`AI_FAILURE_AUDIT.md`](./AI_FAILURE_AUDIT.md).

## 2. Hướng dẫn chạy local

```bash
cp .env.example .env   # Điền biến môi trường thật (KHÔNG commit .env)
npm install
npm run typecheck      # Gate 1: tsc --noEmit
npm run lint           # Gate 2: ESLint
npm run test           # Gate 3: Vitest unit suite
npm run test:e2e       # Gate 4: Playwright headless E2E
```

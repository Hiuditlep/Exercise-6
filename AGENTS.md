# AGENTS.md — Root Project Contract (Lab 6 Part 1)

## Environment & Commands

- Workspace root: npm workspaces (`apps/web`, `services/api`, `services/mcp-qa`)
- Install: `npm install`
- Type check: `npm run typecheck`
- Lint: `npm run lint`
- Unit tests (Vitest): `npm run test`
- E2E tests (Playwright): `npm run test:e2e`

## Code Style & Security Boundaries

- TypeScript `strict: true` everywhere; runtime validation via Zod schemas.
- Never hardcode API keys, database URLs, or credentials; use `.env` and `VITE_*` only for non-secret browser config.
- Do not use `console.log` in JSX or in MCP `stdio` handlers (diagnostics go to `stderr`).
- Do not add Node-only packages (e.g., `form-data`, `gridfs-stream`) to frontend code.
- Sub-package `AGENTS.md` files override rules in this root file when conflicts occur.

## PR & Commit Rules

- Use Conventional Commits scoped by exercise (e.g., `feat(ex0.1): ...`, `fix(ex0.2): ...`).
- Every bug fix must ship with a Vitest reproduction test before merging.
- All 4 CI gates (`tsc --noEmit`, ESLint, Vitest, Playwright) must pass.

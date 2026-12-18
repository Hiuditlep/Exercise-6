# AGENTS.md — services/mcp-qa (Overrides Root)

- Use `@modelcontextprotocol/server` + `zod/v4` (avoid legacy v1 `@modelcontextprotocol/sdk`).
- Stdio transport: exclusively JSON-RPC on `stdout`; route all logs to `stderr`.
- Streamable HTTP: bind `127.0.0.1` and return HTTP `403` on Origin mismatch.
- ToolLoopAgent loops must bound steps (`<= 20`) and gate file patches with `user-approval`.

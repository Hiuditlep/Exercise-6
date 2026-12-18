import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { McpServer, StdioServerTransport } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

const WORKSPACE_ROOT = path.resolve(process.cwd());
const ALLOWED_ORIGINS = new Set(
  (
    process.env.MCP_ALLOWED_ORIGINS ??
    "http://localhost:5173,http://127.0.0.1:5173"
  )
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
);

const server = new McpServer({
  name: "lab6-component-inspector",
  version: "1.0.0",
});

// Ex 2.1: Đăng ký tường minh với description, inputSchema, outputSchema và handler
server.registerTool(
  "inspect_component",
  {
    description:
      "Đọc mã nguồn component trong workspace để AI QA agent rà soát lỗi WCAG/React 19",
    inputSchema: {
      relativePath: z
        .string()
        .min(1)
        .describe("Đường dẫn tương đối từ root monorepo"),
    },
    outputSchema: {
      relativePath: z.string(),
      lineCount: z.number(),
      content: z.string(),
    },
  },
  async ({ relativePath }) => {
    try {
      const resolved = path.resolve(WORKSPACE_ROOT, relativePath);
      if (!resolved.startsWith(WORKSPACE_ROOT + path.sep)) {
        // Trả error frame thay vì terminate process để LLM tự sửa input
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "Path traversal bị chặn: đường dẫn nằm ngoài workspace.",
            },
          ],
        };
      }

      const content = await fs.readFile(resolved, "utf8");
      const lineCount = content.split(/\r?\n/).length;

      return {
        content: [{ type: "text", text: content }],
        structuredContent: { relativePath, lineCount, content },
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Lỗi đọc tệp không xác định";
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Không thể đọc tệp "${relativePath}": ${message}`,
          },
        ],
      };
    }
  },
);

function startOriginGuardedHttpServer() {
  const port = Number(process.env.MCP_PORT ?? 4100);

  const httpServer = http.createServer((req, res) => {
    const origin = req.headers.origin;
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: "Forbidden: Origin không nằm trong danh sách cho phép.",
        }),
      );
      return;
    }

    // Nơi mount StreamableHTTPServerTransport từ @modelcontextprotocol/server
    // (xác minh chữ ký handler theo bản @modelcontextprotocol/server đã cài)
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({ status: "mcp-http-ready", originCheck: "strict" }),
    );
  });

  // Bắt buộc bind loopback 127.0.0.1
  httpServer.listen(port, "127.0.0.1", () => {
    console.error(`[MCP HTTP] Listening strictly on http://127.0.0.1:${port}`);
  });
}

async function main() {
  const isHttp = process.argv.includes("--http");
  if (isHttp) {
    startOriginGuardedHttpServer();
    return;
  }

  // Stdio discipline: tuyệt đối không dùng console.log (làm hỏng khung JSON-RPC ở stdout)
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[MCP stdio] Server ready; diagnostics routed to stderr only.");
}

main().catch((err: unknown) => {
  console.error("[MCP fatal]", err);
  process.exit(1);
});

import { GoogleGenAI } from "@google/genai";
import { ToolLoopAgent, stepCountIs, tool } from "ai";
import * as z from "zod/v4";

// Kiểm tra tên export thực tế khi cài (một số bản dùng isStepCount hoặc stepCountIs)
export const MAX_QA_STEPS = 20;

export function createQaAgentConfig() {
  return {
    stopWhen: stepCountIs(MAX_QA_STEPS),
    toolApproval: {
      applyPatch: "user-approval" as const,
    },
    instructions: [
      "Bạn là agent kiểm thử QA cho ứng dụng React 19 + Express 5.",
      "1. Gọi browser_snapshot từ @playwright/mcp để đọc accessibility tree.",
      "2. Gọi chrome-devtools-mcp để kiểm tra LCP, INP, lỗi CORS và console errors.",
      "3. Đọc mã nguồn qua tool inspect_component và đề xuất patch bằng applyPatch.",
      "4. Không tự ghi đè file: mọi applyPatch đều phải chờ developer phê duyệt.",
    ].join("\n"),
    tools: {
      applyPatch: tool({
        description:
          "Đề xuất bản vá cho component lỗi (bắt buộc người dùng phê duyệt trước khi ghi đĩa)",
        inputSchema: z.object({
          filePath: z.string(),
          unifiedDiff: z.string(),
          reason: z.string(),
        }),
        needsApproval: true,
        execute: async ({ filePath, unifiedDiff, reason }) => ({
          status: "approved-and-queued",
          filePath,
          reason,
          patchSize: unifiedDiff.length,
        }),
      }),
    },
  };
}

export function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Thiếu GEMINI_API_KEY trong môi trường.");
  }
  return new GoogleGenAI({ apiKey });
}

export type QaAgentHandle = typeof ToolLoopAgent;

import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getAiConfig, runAiAssistant } from "@/lib/ai";

export const GET = defineRoute(["admin", "manager", "member"], async () => {
  const cfg = getAiConfig();
  return ok({
    provider: cfg.provider,
    model: cfg.model,
    externalEnabled: cfg.externalEnabled,
  });
});

const askSchema = z.object({
  prompt: z.string().trim().min(2, "Ask a short question first.").max(1000),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req }) => {
  const { prompt } = await parseBody(req, askSchema);
  const res = await runAiAssistant(prompt);
  return ok(res);
});

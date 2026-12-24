import { defineRoute, ok } from "@/lib/api";
import { buildLiveAiSnapshot } from "@/lib/ai";

export const GET = defineRoute(["admin", "manager", "member"], async () => {
  return ok(buildLiveAiSnapshot());
});

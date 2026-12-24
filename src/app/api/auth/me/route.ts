import { defineRoute, ok } from "@/lib/api";

export const GET = defineRoute(["admin", "manager", "member"], async ({ user }) => {
  return ok(user);
});

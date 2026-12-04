import { NextResponse } from "next/server";
import { limit, clientIp } from "@/services/limits";
import { FormError } from "@/lib/validation";
import { current } from "@/lib/permissions";
import { settings } from "@/services/public";
export async function apiRead(
  req: Request,
  scope: "public" | "user" | "admin",
  fn: (
    user: NonNullable<Awaited<ReturnType<typeof current>>> | null,
  ) => Promise<unknown>,
) {
  const json = (body: unknown, status = 200) =>
    NextResponse.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });

  try {
    const site = await settings();
    const u = scope === "public" && !site?.maintenance ? null : await current();
    if (scope !== "public" && !u)
      return json({ error: "Authentication required." }, 401);
    if (scope === "admin" && u?.role !== "ADMIN")
      return json({ error: "Administrator access required." }, 403);
    if (site?.maintenance && u?.role !== "ADMIN")
      return json({ error: "Maintenance in progress." }, 503);

    await limit("api:" + (u?.id || clientIp(req.headers)), 180, 60);
    return json(await fn(u));
  } catch (e) {
    return e instanceof FormError
      ? json({ error: e.message }, 429)
      : json({ error: "Service temporarily unavailable." }, 503);
  }
}

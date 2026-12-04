import { createHash, timingSafeEqual } from "node:crypto";
import { drainBroadcasts } from "@/services/notification-queue";
import { db } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET,
    hash = (s: string) => createHash("sha256").update(s).digest();
  if (
    !secret ||
    !timingSafeEqual(
      hash(req.headers.get("authorization") || ""),
      hash("Bearer " + secret),
    )
  )
    return new Response(null, { status: 401 });
  const delivered = await drainBroadcasts(32, 35000);
  await db.$executeRaw`DELETE FROM "RateBucket" WHERE key IN (SELECT key FROM "RateBucket" WHERE expires<CURRENT_TIMESTAMP ORDER BY expires LIMIT 2000) AND expires<CURRENT_TIMESTAMP`;
  return Response.json(
    { delivered },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

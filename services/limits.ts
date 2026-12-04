import { distributedHits } from "./distributed-limit";
import { createHash } from "node:crypto";
import { db } from "@/lib/prisma";
import { FormError } from "@/lib/validation";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function limit(key: string, max: number, seconds: number) {
  const hashedKey = digest(key),
    hits = await distributedHits(hashedKey, seconds);
  if (hits !== null) {
    if (hits > max) throw new FormError("Too many requests. Try again later.");
    return;
  }
  const now = new Date(),
    expires = new Date(now.getTime() + seconds * 1000);

  const rows = await db.$queryRaw<{ hits: number }[]>`
    INSERT INTO "RateBucket" ("key","hits","expires") VALUES (${hashedKey},1,${expires})
    ON CONFLICT ("key") DO UPDATE SET
      "hits"=CASE WHEN "RateBucket"."expires"<=${now} THEN 1 ELSE "RateBucket"."hits"+1 END,
      "expires"=CASE WHEN "RateBucket"."expires"<=${now} THEN EXCLUDED."expires" ELSE "RateBucket"."expires" END
    RETURNING "hits"`;

  if (rows[0].hits > max)
    throw new FormError("Too many requests. Try again later.");
}
export function clientIp(headers: { get: (key: string) => string | null }) {
  const key = process.env.VERCEL
    ? "x-vercel-forwarded-for"
    : process.env.TRUSTED_IP_HEADER;

  return key ? headers.get(key)?.split(",")[0].trim() || "shared" : "shared";
}

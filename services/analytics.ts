import { Prisma } from "@prisma/client";
import { db } from "@/lib/prisma";
export function rangeDays(value?: string) {
  return value === "7" ? 7 : value === "90" ? 90 : 30;
}
export async function trend(
  kind: "users" | "games",
  days: number,
  userId?: string,
  monthly = false,
) {
  const table =
    kind === "users" ? Prisma.sql`"User"` : Prisma.sql`"GameActivity"`;

  const unit = monthly ? "month" : "day";
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));

  const rows = await db.$queryRaw<{ bucket: Date; count: number }[]>(
    Prisma.sql`SELECT date_trunc(${unit}, "createdAt") AS bucket, count(*)::int AS count FROM ${table} WHERE "createdAt">=${start} ${userId ? Prisma.sql`AND "userId"=${userId}` : Prisma.empty} GROUP BY 1 ORDER BY 1`,
  );

  const size = monthly ? 7 : 10,
    lookup = new Map<string, number>(
      rows.map((r) => [r.bucket.toISOString().slice(0, size), r.count]),
    ),
    buckets = new Map<string, number>();

  for (let i = 0; i < days; i++) {
    const d = new Date(start.getTime() + i * 86400000)
      .toISOString()
      .slice(0, size);
    buckets.set(d, lookup.get(d) ?? 0);
  }

  return [...buckets].map(([d, count]) => ({
    date: monthly ? d : d.slice(5),
    count,
  }));
}

import { cache } from "react";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/prisma";
const inventory = unstable_cache(
  async () => {
    const now = new Date(),
      horizon = new Date(now.getTime() + 3600000);
    const where = {
      published: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: horizon } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ],
    };
    const [banners, content, promotions, events] = await Promise.all([
      db.banner.findMany({ where, orderBy: [{ order: "asc" }, { id: "asc" }] }),
      db.content.findMany({
        where,
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      }),
      db.promotion.findMany({ where, orderBy: { createdAt: "desc" } }),
      db.sportsEvent.findMany({
        where: {
          published: true,
          sport: { enabled: true },
          startsAt: { gte: now },
        },
        select: {
          id: true,
          title: true,
          startsAt: true,
          sport: { select: { name: true } },
        },
        orderBy: { startsAt: "asc" },
        take: 24,
      }),
    ]);
    function timed<T extends { startsAt: Date | null; endsAt: Date | null }>(
      row: T,
    ) {
      const { startsAt, endsAt, ...rest } = row;
      return {
        ...rest,
        startsAt: startsAt?.getTime() ?? null,
        endsAt: endsAt?.getTime() ?? null,
      };
    }
    return {
      banners: banners.map(timed),
      content: content.map(timed),
      promotions: promotions.map(timed),
      events: events.map((e) => ({ ...e, startsAt: e.startsAt.getTime() })),
    };
  },
  ["nex-public-editorial-v1"],
  { tags: ["editorial"], revalidate: 60 },
);
export const getLobby = cache(async () => {
  const data = await inventory(),
    now = Date.now();
  const visible = (row: { startsAt: number | null; endsAt: number | null }) =>
    (row.startsAt === null || row.startsAt <= now) &&
    (row.endsAt === null || row.endsAt > now);
  return {
    banners: data.banners.filter(visible),
    content: data.content.filter(visible),
    promotions: data.promotions.filter(visible),
    events: data.events.filter((e) => e.startsAt >= now).slice(0, 3),
  };
});

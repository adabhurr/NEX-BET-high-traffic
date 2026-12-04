import { cache } from "react";
import { db } from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import {
  normalizeCatalog,
  cacheCatalog,
  type CatalogFilters,
} from "@/lib/load-policy.mjs";
export const settings = cache(
  unstable_cache(
    () => db.websiteSettings.findUnique({ where: { id: "site" } }),
    ["nex-site-v1"],
    { tags: ["branding"], revalidate: 30 },
  ),
);
export const openWindow = (now = new Date()) => ({
  published: true,
  AND: [
    { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
    { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
  ],
});
export const visibleGames = {
  status: "PUBLISHED" as const,
  maintenance: false,
};
export const getSports = cache(
  unstable_cache(
    () =>
      db.sport.findMany({
        where: { enabled: true },
        orderBy: { order: "asc" },
      }),
    ["nex-sports-v1"],
    { tags: ["sports"], revalidate: 300 },
  ),
);
async function readCatalog(filters: CatalogFilters, take: number) {
  const where = {
    ...visibleGames,
    ...(filters.category ? { category: { name: filters.category } } : {}),
    ...(filters.q
      ? {
          name: {
            contains: filters.q.slice(0, 120),
            mode: "insensitive" as const,
          },
        }
      : {}),
    ...(filters.sort === "featured" ? { featured: true } : {}),
  };

  const total = await db.game.count({ where });

  const page = Math.min(filters.page, Math.max(1, Math.ceil(total / take)));

  const games = await db.game.findMany({
    where,
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      thumbnail: true,
      featured: true,
      isNew: true,
      category: { select: { name: true } },
    },
    orderBy:
      filters.sort === "recent"
        ? [{ createdAt: "desc" }, { id: "asc" }]
        : [{ featured: "desc" }, { order: "asc" }, { id: "asc" }],
    take,
    skip: (page - 1) * take,
  });

  return { games, total, page, take };
}

const hotCatalog = unstable_cache(readCatalog, ["nex-catalog-v1"], {
  tags: ["catalog"],
  revalidate: 60,
});
export const getCategories = unstable_cache(
  () => db.gameCategory.findMany({ orderBy: { name: "asc" } }),
  ["nex-categories-v1"],
  { tags: ["catalog"], revalidate: 300 },
);
export function getLibrary(
  input: { q?: string; category?: string; sort?: string; page?: string },
  take = 12,
) {
  const filters = normalizeCatalog(input);
  return cacheCatalog(filters)
    ? hotCatalog(filters, take)
    : readCatalog(filters, take);
}

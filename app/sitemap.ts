import type { MetadataRoute } from "next";
import { db } from "@/lib/prisma";
import { legal } from "@/lib/legal";
import { visibleGames } from "@/services/public";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [games, sports] = await Promise.all([
    db.game.findMany({
      where: visibleGames,
      select: { slug: true, updatedAt: true },
    }),
    db.sport.findMany({ where: { enabled: true }, select: { slug: true } }),
  ]);
  const url = (p: string) =>
    new URL(p, process.env.NEXTAUTH_URL || "http://localhost:3000").href;
  return [
    ...[
      "",
      "sports",
      "games",
      "promotions",
      "leaderboard",
      "support",
      ...Object.keys(legal),
      ...sports.map((s) => "sports/" + s.slug),
    ].map((p) => ({ url: url("/" + p) })),
    ...games.map((g) => ({
      url: url("/games/" + g.slug),
      lastModified: g.updatedAt,
    })),
  ];
}

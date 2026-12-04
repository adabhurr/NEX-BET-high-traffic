import { apiRead } from "@/lib/api";
import { getLibrary } from "@/services/public";
export function GET(req: Request) {
  return apiRead(req, "public", async () => {
    const p = new URL(req.url).searchParams;
    const { games, ...meta } = await getLibrary(Object.fromEntries(p));
    return {
      ...meta,
      games: games.map((g) => ({
        id: g.id,
        slug: g.slug,
        name: g.name,
        description: g.description,
        thumbnail: g.thumbnail,
        category: g.category.name,
        featured: g.featured,
        isNew: g.isNew,
      })),
    };
  });
}

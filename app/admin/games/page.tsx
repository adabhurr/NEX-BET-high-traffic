import Link from "next/link";
import { GameStatus } from "@prisma/client";
import { db } from "@/lib/prisma";
import { requireAdmin } from "@/lib/permissions";
import { pageNumber } from "@/lib/domain.mjs";
import { Title, Panel, Empty, Pages } from "@/components/ui/common";
import { Catalog } from "@/components/admin/catalog";
import { Plus } from "lucide-react";
export default async function Games({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    status?: string;
    page?: string;
  }>;
}) {
  await requireAdmin();
  const filters = await searchParams;
  const { q, category, status } = filters;
  const valid = Object.values(GameStatus).find((s) => s === status);
  const where = {
    categoryId: category || undefined,
    status: valid,
    ...(q
      ? { name: { contains: q.slice(0, 120), mode: "insensitive" as const } }
      : {}),
  };
  const total = await db.game.count({ where }),
    take = 60,
    page = Math.min(
      pageNumber(filters.page),
      Math.max(1, Math.ceil(total / take)),
    );
  const [games, categories] = await Promise.all([
    db.game.findMany({
      where,
      take,
      skip: (page - 1) * take,
      orderBy: [{ order: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        status: true,
        updatedAt: true,
        thumbnail: true,
        category: { select: { name: true } },
      },
    }),
    db.gameCategory.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <Title
        title="Game management"
        description="Create listings, control publication and arrange the public library."
      >
        <Link className="button primary" href="/admin/games/new">
          <Plus size={17} />
          Add New Game
        </Link>
      </Title>
      <Panel>
        <form className="toolbar">
          <input
            aria-label="Search games"
            name="q"
            defaultValue={q}
            placeholder="Search games"
          />
          <select name="category" defaultValue={category} aria-label="Category">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={status} aria-label="Status">
            <option value="">All statuses</option>
            {Object.values(GameStatus).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button className="button secondary">Filter</button>
        </form>
        {games.length ? (
          <Catalog
            key={games.map((g) => g.id + g.updatedAt.toISOString()).join("|")}
            rows={games.map((g) => ({
              id: g.id,
              name: g.name,
              category: g.category.name,
              status: g.status,
              thumbnail: g.thumbnail,
            }))}
            orderable={!q && !category && !valid && total <= take}
          />
        ) : (
          <Empty>No game listings match this view.</Empty>
        )}
        <Pages
          base="/admin/games"
          page={page}
          take={take}
          total={total}
          filters={filters}
        />
      </Panel>
    </>
  );
}

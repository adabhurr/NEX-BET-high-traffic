import Link from "next/link";
import {
  Search,
  Gamepad2,
  SlidersHorizontal,
  LayoutGrid,
  ChevronRight,
} from "lucide-react";
import { getLibrary, getCategories } from "@/services/public";

import { Pages } from "@/components/ui/common";
export type Filters = {
  q?: string;
  category?: string;
  sort?: string;
  page?: string;
};
export async function Library({
  filters = {},
  compact = false,
}: {
  filters?: Filters;
  compact?: boolean;
}) {
  const [{ games, total, take, page }, categories] = await Promise.all([
    getLibrary(filters, compact ? 6 : 12),
    getCategories(),
  ]);

  const url = (s?: string) => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.category) p.set("category", filters.category);
    if (s) p.set("sort", s);
    return "/games?" + p;
  };

  return (
    <>
      <div className="library-tools">
        <nav aria-label="Sort games" className="chips">
          {[
            ["All Games", ""],
            ["Featured", "featured"],
            ["Recently Added", "recent"],
          ].map(([n, v]) => (
            <Link
              key={n}
              className={(filters.sort || "") === v ? "chosen" : ""}
              href={url(v)}
            >
              {!v && <LayoutGrid size={14} />}
              {n}
            </Link>
          ))}
        </nav>
        <form action="/games" className="game-search">
          <label>
            <Search size={16} />
            <input
              name="q"
              defaultValue={filters.q}
              placeholder="Search games…"
              aria-label="Search games"
            />
          </label>
          <details className="filter-pop">
            <summary aria-label="Filter games">
              <SlidersHorizontal size={17} />
            </summary>
            <div>
              <label>
                Category
                <select name="category" defaultValue={filters.category || ""}>
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
              <button className="button primary">Apply filters</button>
            </div>
          </details>
          {filters.sort && (
            <input type="hidden" name="sort" value={filters.sort} />
          )}
          <button className="sr-only">Search</button>
        </form>
      </div>

      {games.length ? (
        <div className="game-grid">
          {games.map((g) => (
            <Link
              className="game-card glass"
              href={"/games/" + g.slug}
              key={g.id}
            >
              {g.thumbnail ? (
                <img src={g.thumbnail} alt="" loading="lazy" />
              ) : (
                <Gamepad2 size={45} />
              )}
              <div>
                <small>
                  {g.category.name}
                  {g.isNew ? " · New" : ""}
                </small>
                <h3>{g.name}</h3>
                <span>
                  Game details <ChevronRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="library-empty">
          <div className="game-orbit">
            <Gamepad2 strokeWidth={1.5} size={38} />
          </div>
          <div>
            <h3>
              {filters.q || filters.category || filters.sort === "featured"
                ? "No matching games"
                : "New games are coming soon. Stay tuned!"}
            </h3>
            <p>
              {filters.q || filters.category || filters.sort === "featured" ? (
                <Link href="/games">Clear filters</Link>
              ) : (
                "Published titles will appear here."
              )}
            </p>
          </div>
        </div>
      )}

      {!compact && (
        <Pages
          base="/games"
          filters={filters}
          page={page}
          total={total}
          take={take}
        />
      )}
    </>
  );
}

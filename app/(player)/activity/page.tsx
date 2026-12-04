import { requireUser } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { pageNumber } from "@/lib/domain.mjs";
import { Title, Panel, Pages, Empty } from "@/components/ui/common";
export default async function Activity({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const u = await requireUser(),
    where = { userId: u.id },
    take = 20,
    total = await db.gameActivity.count({ where }),
    page = Math.min(
      pageNumber((await searchParams).page),
      Math.max(1, Math.ceil(total / take)),
    );
  const rows = await db.gameActivity.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * take,
    take,
  });
  return (
    <>
      <Title title="Activity History" />
      <Panel title="Game sessions">
        {rows.map((r) => (
          <div className="data-row" key={r.id}>
            <strong>{r.gameName}</strong>
            <time>
              {r.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC
            </time>
          </div>
        ))}
        {!rows.length && <Empty>No games played yet.</Empty>}
        <Pages base="/activity" page={page} take={take} total={total} />
      </Panel>
    </>
  );
}

import { Trophy } from "lucide-react";
import { db } from "@/lib/prisma";
import { Title, Panel, Empty } from "@/components/ui/common";
export default async function Leaderboard() {
  const players = await db.user.findMany({
    where: { publicProfile: true, suspended: false, activities: { some: {} } },
    select: { username: true, _count: { select: { activities: true } } },
    orderBy: [{ activities: { _count: "desc" } }, { username: "asc" }],
    take: 50,
  });
  return (
    <main className="container page">
      <Title
        title="Leaderboard"
        description="Public players ranked by game sessions played."
      />
      <Panel>
        {players.length ? (
          players.map((p, i) => (
            <div key={p.username} className="data-row">
              <Trophy className="gold" size={18} />
              <b>{i + 1}</b>
              <strong>{p.username}</strong>
              <span>{p._count.activities} sessions</span>
            </div>
          ))
        ) : (
          <Empty>
            Rankings appear when players opt in and play their first game.
          </Empty>
        )}
      </Panel>
    </main>
  );
}

import { requireUser } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Award } from "lucide-react";
import { Title, Panel, Empty } from "@/components/ui/common";
export default async function Rewards() {
  const u = await requireUser();
  const [achievements, rewards] = await Promise.all([
    db.userAchievement.findMany({
      where: { userId: u.id },
      include: { achievement: true },
    }),
    db.walletTransaction.findMany({
      where: { wallet: { userId: u.id }, type: "REWARD" },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);
  return (
    <>
      <Title title="Rewards" />
      <Panel title="Achievements">
        {achievements.map((a) => (
          <div className="data-row" key={a.id}>
            <Award className="gold" />
            <div>
              <strong>{a.achievement.name}</strong>
              <p>{a.achievement.description}</p>
            </div>
          </div>
        ))}
      </Panel>
      <Panel title="Reward credits">
        {rewards.map((r) => (
          <div className="data-row" key={r.id}>
            <strong>{r.reason}</strong>
            <span>+{r.amount}</span>
          </div>
        ))}
        {!rewards.length && <Empty>No reward credits yet.</Empty>}
      </Panel>
    </>
  );
}

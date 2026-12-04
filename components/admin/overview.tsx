import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Title, Panel } from "@/components/ui/common";
import { Trend } from "@/components/dashboard/trend";
import { rangeDays, trend } from "@/services/analytics";
export async function Overview({
  range,
  analytics = false,
}: {
  range?: string;
  analytics?: boolean;
}) {
  await requireAdmin();
  const days = rangeDays(range),
    since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - days + 1);

  const [
    users,
    active,
    newUsers,
    games,
    published,
    drafts,
    credits,
    tickets,
    daily,
    monthly,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { suspended: false, lastLogin: { gte: since } } }),
    db.user.count({ where: { createdAt: { gte: since } } }),
    db.game.count(),
    db.game.count({ where: { status: "PUBLISHED" } }),
    db.game.count({ where: { status: "DRAFT" } }),
    db.walletTransaction.aggregate({
      _sum: { amount: true },
      where: { amount: { gt: 0 } },
    }),
    db.supportTicket.count({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
    trend("users", days),
    trend("users", days, undefined, true),
  ]);

  return (
    <>
      <Title
        title={analytics ? "Platform analytics" : "Admin dashboard"}
        description={"Activity window · last " + days + " days"}
      />
      <form className="toolbar">
        <label>
          Reporting period{" "}
          <select name="range" defaultValue={days}>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
          </select>
        </label>
        <button className="button secondary">Apply</button>
      </form>
      <div className="metrics">
        {[
          ["Registered users", users],
          ["Active users in period", active],
          ["New registrations in period", newUsers],
          ["All games", games],
          ["Published games", published],
          ["Draft games", drafts],
          ["Virtual credits issued", credits._sum.amount ?? 0],
          ["Pending tickets", tickets],
        ].map(([label, value]) => (
          <div className="metric glass" key={label}>
            <span>{label}</span>
            <strong>{value.toLocaleString()}</strong>
          </div>
        ))}
      </div>
      <Panel title="Daily registrations">
        <Trend data={daily} label="New users" />
      </Panel>
      <Panel title="Monthly registrations in selected period">
        <Trend data={monthly} label="New users" />
      </Panel>
    </>
  );
}

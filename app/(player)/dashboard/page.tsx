import Link from "next/link";
import { Wallet, Gamepad2, Gift, ShieldCheck, Award } from "lucide-react";
import { db } from "@/lib/prisma";
import { requireUser } from "@/lib/permissions";
import { Title, Panel, Empty } from "@/components/ui/common";
import { ActionForm, Check } from "@/components/ui/forms";
import { memberAction } from "@/app/actions/member";
import { trend } from "@/services/analytics";
import { Trend } from "@/components/dashboard/trend";
import { openWindow } from "@/services/public";
import { displayDate } from "@/lib/utils";
export default async function Dashboard() {
  const u = await requireUser();

  const [plays, rewards, recent, badges, chart, news] = await Promise.all([
    db.gameActivity.count({ where: { userId: u.id } }),
    db.walletTransaction.aggregate({
      where: { wallet: { userId: u.id }, type: "REWARD" },
      _sum: { amount: true },
    }),
    db.gameActivity.findMany({
      where: { userId: u.id },
      include: {
        game: { select: { slug: true, status: true, maintenance: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.userAchievement.findMany({
      where: { userId: u.id },
      include: { achievement: true },
    }),
    trend("games", 14, u.id),
    db.content.findMany({
      where: { kind: "ANNOUNCEMENT", ...openWindow() },
      take: 4,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const stats = [
    { n: "Virtual credits", v: u.wallet?.balance ?? 0, I: Wallet },
    { n: "Games played", v: plays, I: Gamepad2 },
    { n: "Reward credits", v: rewards._sum.amount ?? 0, I: Gift },
    { n: "Account status", v: "Active", I: ShieldCheck },
  ];

  return (
    <>
      <Title
        title={"Welcome, " + (u.name?.split(" ")[0] || u.username)}
        description="Your player overview"
      />
      {!u.termsAt && (
        <Panel title="Platform terms">
          <ActionForm
            action={memberAction}
            hidden={{ op: "terms" }}
            submit="Accept terms"
          >
            <Check name="terms" required>
              I accept the <Link href="/terms">Terms and Conditions</Link>.
            </Check>
          </ActionForm>
        </Panel>
      )}
      <div className="metrics">
        {stats.map(({ n, v, I }) => (
          <article className="metric glass" key={n}>
            <I size={20} />
            <span>{n}</span>
            <strong>{typeof v === "number" ? v.toLocaleString() : v}</strong>
          </article>
        ))}
      </div>
      <Panel title="Game activity · last 14 days">
        <Trend data={chart} label="Game sessions" />
      </Panel>
      <div className="lower-grid">
        <Panel title="Recently played">
          {recent.length ? (
            recent.map((a) => (
              <div className="data-row" key={a.id}>
                {a.game?.status === "PUBLISHED" && !a.game.maintenance ? (
                  <Link href={"/games/" + a.game.slug}>{a.gameName}</Link>
                ) : (
                  <span>{a.gameName}</span>
                )}
                <small>{displayDate(a.createdAt)}</small>
              </div>
            ))
          ) : (
            <Empty>Your game sessions will appear here.</Empty>
          )}
        </Panel>
        <Panel title="Achievements">
          {badges.map((b) => (
            <div className="data-row" key={b.id}>
              <Award className="gold" />
              <div>
                <strong>{b.achievement.name}</strong>
                <p>{b.achievement.description}</p>
              </div>
            </div>
          ))}
        </Panel>
      </div>
      <Panel title="Announcements">
        {news.map((n) => (
          <div className="row-block" key={n.id}>
            <strong>{n.title}</strong>
            <p>{n.body}</p>
          </div>
        ))}
        {!news.length && <Empty>No announcements yet.</Empty>}
      </Panel>
      <Link className="button secondary" href="/activity">
        View activity history
      </Link>
    </>
  );
}

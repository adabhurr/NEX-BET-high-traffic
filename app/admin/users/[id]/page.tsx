import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Title, Panel } from "@/components/ui/common";
import { adminAction } from "@/app/actions/admin";
import { Field, ActionForm } from "@/components/ui/forms";
import { displayDate } from "@/lib/utils";
export default async function User({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const a = await requireAdmin(),
    { id } = await params;
  const u = await db.user.findUnique({
    where: { id },
    select: {
      name: true,
      email: true,
      username: true,
      role: true,
      suspended: true,
      createdAt: true,
      lastLogin: true,
      deletionRequestedAt: true,
      wallet: { select: { balance: true } },
      accounts: { select: { provider: true } },
      activities: {
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, gameName: true, createdAt: true },
      },
      tickets: { select: { id: true, subject: true, status: true } },
    },
  });
  if (!u) notFound();
  return (
    <>
      <Title
        title={u.name || u.username}
        description={u.email + " · @" + u.username}
      />
      <Panel title="Account details">
        <p>
          {u.suspended ? "Suspended" : "Active"} · {u.role} ·{" "}
          {u.accounts.map((a) => a.provider).join(", ") || "Email and password"}
        </p>
        <p>
          Registered {displayDate(u.createdAt)} · Last login{" "}
          {u.lastLogin ? displayDate(u.lastLogin) : "Never"}
        </p>
        <p>Virtual credits · {u.wallet?.balance.toLocaleString() || 0}</p>
        {u.deletionRequestedAt && (
          <p className="failure">
            Account deletion requested {displayDate(u.deletionRequestedAt)}
          </p>
        )}
        <Link className="button secondary" href={"/admin/wallet?userId=" + id}>
          Manage wallet
        </Link>
      </Panel>
      {id !== a.id && (
        <Panel title="Access controls">
          <ActionForm
            action={adminAction}
            hidden={{ op: "role", id }}
            submit="Set role"
          >
            <Field
              name="role"
              label="Authorized role"
              options={["USER", "ADMIN"]}
              value={u.role}
            />
          </ActionForm>
          <ActionForm
            action={adminAction}
            hidden={{
              op: "accountStatus",
              id,
              suspended: String(!u.suspended),
            }}
            variant={u.suspended ? "secondary" : "danger"}
            submit={u.suspended ? "Reactivate account" : "Suspend account"}
          />
        </Panel>
      )}
      <Panel title="Recent activity">
        {u.activities.map((g) => (
          <p key={g.id}>
            {g.gameName} · {displayDate(g.createdAt)}
          </p>
        ))}
        {!u.activities.length && <p>No game activity.</p>}
      </Panel>
      <Panel title="Support tickets">
        {u.tickets.map((t) => (
          <Link className="data-row" key={t.id} href={"/support/" + t.id}>
            {t.subject} · {t.status}
          </Link>
        ))}
        {!u.tickets.length && <p>No support tickets.</p>}
      </Panel>
    </>
  );
}

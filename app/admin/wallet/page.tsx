import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Title, Panel } from "@/components/ui/common";
import { Field, ActionForm } from "@/components/ui/forms";
import { adminAction } from "@/app/actions/admin";
import { Ledger } from "@/components/dashboard/ledger";
import Link from "next/link";
export default async function Wallet({
  searchParams,
}: {
  searchParams: Promise<{
    userId?: string;
    q?: string;
    direction?: string;
    page?: string;
  }>;
}) {
  await requireAdmin();
  const f = await searchParams,
    u = f.userId
      ? await db.user.findUnique({
          where: { id: f.userId },
          select: { id: true, email: true },
        })
      : null;
  return (
    <>
      <Title title="Virtual wallet management" />
      <Panel title="Authorized adjustments">
        {u ? (
          <ActionForm
            action={adminAction}
            hidden={{ op: "wallet", reference: randomUUID(), userId: u.id }}
            submit="Apply adjustment"
          >
            <p>{u.email}</p>
            <Field
              name="amount"
              label="Signed credit amount"
              type="number"
              min={-1000000}
              max={1000000}
            />
            <Field
              name="type"
              label="Entry type"
              options={["ADJUSTMENT", "REWARD"]}
            />
            <Field name="reason" label="Mandatory reason" />
          </ActionForm>
        ) : (
          <Link className="button secondary" href="/admin/users">
            Select a user
          </Link>
        )}
      </Panel>
      <Panel title={u ? "User ledger" : "All transactions"}>
        <Ledger userId={u?.id} base="/admin/wallet" filters={f} />
      </Panel>
    </>
  );
}

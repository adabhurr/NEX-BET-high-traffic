import Link from "next/link";
import { TicketStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Title, Panel, Empty, Badge, Pages } from "@/components/ui/common";
import { pageNumber } from "@/lib/domain.mjs";
export default async function Support({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  await requireAdmin();
  const f = await searchParams,
    where = { status: Object.values(TicketStatus).find((s) => s === f.status) },
    total = await db.supportTicket.count({ where }),
    take = 30,
    page = Math.min(pageNumber(f.page), Math.max(1, Math.ceil(total / take)));
  const tickets = await db.supportTicket.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take,
    skip: (page - 1) * take,
    include: { user: { select: { email: true } } },
  });
  return (
    <>
      <Title title="Support tickets" />
      <Panel>
        <form className="toolbar">
          <select
            name="status"
            aria-label="Ticket status"
            defaultValue={f.status}
          >
            <option value="">All statuses</option>
            {Object.values(TicketStatus).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button className="button secondary">Filter</button>
        </form>
        {tickets.map((t) => (
          <Link key={t.id} href={"/support/" + t.id} className="data-row">
            <div>
              <strong>{t.subject}</strong>
              <p>
                {t.user.email} · {t.category}
              </p>
            </div>
            <Badge>{t.status}</Badge>
          </Link>
        ))}
        {!tickets.length && <Empty>No tickets in this view.</Empty>}
        <Pages
          base="/admin/support"
          filters={f}
          page={page}
          total={total}
          take={take}
        />
      </Panel>
    </>
  );
}

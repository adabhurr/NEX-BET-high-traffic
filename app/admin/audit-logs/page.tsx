import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { pageNumber } from "@/lib/domain.mjs";
import { Title, Panel, Pages, Empty } from "@/components/ui/common";
export default async function Audit({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdmin();
  const total = await db.adminAuditLog.count(),
    take = 40,
    page = Math.min(
      pageNumber((await searchParams).page),
      Math.max(1, Math.ceil(total / take)),
    );
  const rows = await db.adminAuditLog.findMany({
    orderBy: { createdAt: "desc" },
    take,
    skip: (page - 1) * take,
    include: { actor: { select: { username: true } } },
  });
  return (
    <>
      <Title title="Audit logs" />
      <Panel>
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Time (UTC)",
                    "Administrator",
                    "Action",
                    "Target",
                    "Reason / detail",
                  ].map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.createdAt.toISOString().slice(0, 19).replace("T", " ")}
                    </td>
                    <td>{r.actor.username}</td>
                    <td>{r.action}</td>
                    <td className="mono">{r.target}</td>
                    <td>{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No administrative actions recorded.</Empty>
        )}
        <Pages base="/admin/audit-logs" total={total} page={page} take={take} />
      </Panel>
    </>
  );
}

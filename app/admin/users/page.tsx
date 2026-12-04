import Link from "next/link";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { pageNumber } from "@/lib/domain.mjs";
import { Title, Panel, Pages, Empty } from "@/components/ui/common";
import { displayDate } from "@/lib/utils";
export default async function Users({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdmin();
  const f = await searchParams,
    term = {
      contains: f.q?.trim().slice(0, 120) || "",
      mode: "insensitive" as const,
    },
    where = { OR: [{ name: term }, { username: term }, { email: term }] },
    take = 30,
    total = await db.user.count({ where }),
    page = Math.min(pageNumber(f.page), Math.max(1, Math.ceil(total / take)));
  const rows = await db.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      suspended: true,
      role: true,
      createdAt: true,
    },
    take,
    skip: (page - 1) * take,
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <Title title="User management" />
      <Panel>
        <form className="toolbar">
          <input
            name="q"
            aria-label="Search users"
            placeholder="Name, username or email"
            defaultValue={f.q}
          />
          <button className="button secondary">Search</button>
        </form>
        {rows.map((r) => (
          <Link className="data-row" key={r.id} href={"/admin/users/" + r.id}>
            <div>
              <strong>{r.name || r.username}</strong>
              <p>
                {r.email} · @{r.username}
              </p>
            </div>
            <small>
              {r.suspended ? "Suspended" : r.role} · {displayDate(r.createdAt)}
            </small>
          </Link>
        ))}
        {!rows.length && <Empty>No matching users.</Empty>}
        <Pages
          base="/admin/users"
          page={page}
          total={total}
          take={take}
          filters={f}
        />
      </Panel>
    </>
  );
}

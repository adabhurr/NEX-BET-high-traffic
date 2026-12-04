import { requireUser } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { memberAction } from "@/app/actions/member";
import { ActionForm } from "@/components/ui/forms";
import { Title, Panel, Empty, Pages, Badge } from "@/components/ui/common";
import { pageNumber } from "@/lib/domain.mjs";
import { displayDate } from "@/lib/utils";
export default async function Notifications({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const u = await requireUser(),
    where = { userId: u.id },
    total = await db.notification.count({ where }),
    take = 20,
    page = Math.min(
      pageNumber((await searchParams).page),
      Math.max(1, Math.ceil(total / take)),
    );
  const notices = await db.notification.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * take,
    take,
  });
  return (
    <>
      <Title title="Notifications">
        {u._count.notifications > 0 && (
          <ActionForm
            action={memberAction}
            hidden={{ op: "readAll" }}
            submit="Mark all as read"
            variant="secondary"
          />
        )}
      </Title>
      <Panel>
        {notices.map((n) => (
          <div className="notice" key={n.id}>
            <div>
              <Badge>{n.kind}</Badge>
              <small>{displayDate(n.createdAt)}</small>
              <h3>{n.title}</h3>
              <p>{n.body}</p>
            </div>
            <ActionForm
              action={memberAction}
              hidden={{ id: n.id, op: n.readAt ? "unread" : "read" }}
              submit={n.readAt ? "Mark unread" : "Mark read"}
              variant="ghost"
            />
          </div>
        ))}
        {!notices.length && <Empty>Your notifications appear here.</Empty>}
        <Pages base="/notifications" page={page} take={take} total={total} />
      </Panel>
    </>
  );
}

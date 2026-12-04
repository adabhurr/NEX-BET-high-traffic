import { notFound } from "next/navigation";
import { requireUser } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { memberAction } from "@/app/actions/member";
import { adminAction } from "@/app/actions/admin";
import { Field, ActionForm, ImageUpload } from "@/components/ui/forms";
import { Title, Panel, Badge } from "@/components/ui/common";
export default async function Ticket({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const u = await requireUser(),
    { id } = await params;
  const t = await db.supportTicket.findFirst({
    where: { id, ...(u.role === "ADMIN" ? {} : { userId: u.id }) },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { name: true, username: true, role: true } },
        },
      },
    },
  });
  if (!t) notFound();
  return (
    <main className="container page">
      <Badge>{t.status.replaceAll("_", " ")}</Badge>
      <Title title={t.subject} description={t.category} />
      <Panel>
        {t.messages.map((m) => (
          <article className="message" key={m.id}>
            <strong>
              {m.author.name || m.author.username}
              {m.author.role === "ADMIN" ? " · Support" : ""}
            </strong>
            <small>
              {m.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC
            </small>
            <p className="preserve">{m.message}</p>
            {m.attachment && (
              <a href={m.attachment} target="_blank" rel="noreferrer">
                Open attachment
              </a>
            )}
          </article>
        ))}
      </Panel>
      {t.status !== "CLOSED" && (
        <Panel title="Reply">
          <ActionForm
            action={memberAction}
            hidden={{ op: "reply", id }}
            submit="Send reply"
          >
            <Field name="message" label="Message" type="textarea" />
            <ImageUpload
              name="attachment"
              purpose="support"
              label="Attachment (optional)"
            />
          </ActionForm>
        </Panel>
      )}
      {u.role === "ADMIN" && (
        <Panel title="Ticket status">
          <ActionForm action={adminAction} hidden={{ op: "ticketStatus", id }}>
            <Field
              name="status"
              label="Status"
              options={["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]}
              value={t.status}
            />
          </ActionForm>
        </Panel>
      )}
    </main>
  );
}

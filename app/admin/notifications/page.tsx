import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Title, Panel } from "@/components/ui/common";
import { ActionForm, Field } from "@/components/ui/forms";
import { adminAction } from "@/app/actions/admin";
export default async function Notices({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const q = (await searchParams).q?.trim().slice(0, 120);
  const users = q
    ? await db.user.findMany({
        where: {
          suspended: false,
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { username: { contains: q, mode: "insensitive" } },
          ],
        },
        select: { id: true, email: true },
        take: 40,
      })
    : [];
  const jobs = await db.broadcastJob.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, title: true, delivered: true, finishedAt: true },
  });
  return (
    <>
      <Title title="Send announcement" />
      <Panel>
        <form className="toolbar">
          <input
            name="q"
            defaultValue={q}
            placeholder="Find a recipient by email or username"
            aria-label="Find recipient"
          />
          <button className="button secondary">Find recipient</button>
        </form>
        <ActionForm
          action={adminAction}
          hidden={{ op: "notice" }}
          submit="Send announcement"
        >
          <Field
            name="audience"
            label="Audience"
            value={q ? "selected" : "all"}
            options={[
              { value: "all", label: "All active players" },
              { value: "selected", label: "Selected players" },
            ]}
          />
          {users.map((u) => (
            <label className="check" key={u.id}>
              <input type="checkbox" name="recipient" value={u.id} />
              {u.email}
            </label>
          ))}
          <Field name="title" label="Notification title" />
          <Field name="body" label="Message" type="textarea" />
        </ActionForm>
      </Panel>
      <Panel title="Broadcast delivery">
        {jobs.length ? (
          jobs.map((job) => (
            <div className="data-row" key={job.id}>
              <strong>{job.title}</strong>
              <span>
                {job.delivered} delivered ·{" "}
                {job.finishedAt ? "Complete" : "Queued / processing"}
              </span>
            </div>
          ))
        ) : (
          <p>No broadcasts yet.</p>
        )}
      </Panel>
    </>
  );
}

import Link from "next/link";
import { current } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { settings } from "@/services/public";
import { memberAction } from "@/app/actions/member";
import { Field, ActionForm, ImageUpload } from "@/components/ui/forms";
import { Title, Panel, Empty, Badge } from "@/components/ui/common";
export default async function Support() {
  const [u, s] = await Promise.all([current(), settings()]);
  const tickets = u
    ? await db.supportTicket.findMany({
        where: { userId: u.id },
        orderBy: { updatedAt: "desc" },
      })
    : [];
  return (
    <main className="container page">
      <Title
        title="Support centre"
        description="Ask the player support team for help and follow your conversation."
      />
      {(s?.supportEmail || s?.whatsapp) && (
        <div className="toolbar">
          {s.supportEmail && (
            <a href={"mailto:" + s.supportEmail}>{s.supportEmail}</a>
          )}
          {s.whatsapp && <a href={s.whatsapp}>Official WhatsApp support</a>}
        </div>
      )}
      {u ? (
        <div className="lower-grid">
          <Panel title="Open a ticket">
            <ActionForm
              action={memberAction}
              hidden={{ op: "ticket" }}
              submit="Create ticket"
            >
              <Field name="subject" label="Subject" />
              <Field
                name="category"
                label="Category"
                options={["Account", "Games", "Wallet", "Technical", "Other"]}
              />
              <Field name="message" label="Message" type="textarea" />
              <ImageUpload
                name="attachment"
                purpose="support"
                label="Attachment (optional)"
              />
            </ActionForm>
          </Panel>
          <Panel title="Your tickets">
            {tickets.map((t) => (
              <Link className="data-row" href={"/support/" + t.id} key={t.id}>
                <strong>{t.subject}</strong>
                <Badge>{t.status.replaceAll("_", " ")}</Badge>
              </Link>
            ))}
            {!tickets.length && <Empty>No support tickets yet.</Empty>}
          </Panel>
        </div>
      ) : (
        <Panel title="Track your support requests">
          <p>Log in to open a private ticket or check a reply.</p>
          <Link href="/login" className="button primary">
            Log in
          </Link>
        </Panel>
      )}
    </main>
  );
}

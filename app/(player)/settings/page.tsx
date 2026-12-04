import { requireUser } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { memberAction } from "@/app/actions/member";
import { ActionForm, Check, Field } from "@/components/ui/forms";
import { Title, Panel } from "@/components/ui/common";
import { displayDate } from "@/lib/utils";
export default async function Settings() {
  const u = await requireUser();
  const [sessions, creds, auth] = await Promise.all([
    db.session.findMany({
      where: { userId: u.id, expires: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      select: { id: true, createdAt: true, expires: true },
    }),
    db.user.count({ where: { id: u.id, passwordHash: { not: null } } }),
    getServerSession(authOptions),
  ]);
  return (
    <>
      <Title title="Account settings" />
      <Panel title="Preferences">
        <ActionForm action={memberAction} hidden={{ op: "preferences" }}>
          <Check name="emailUpdates" value={u.emailUpdates}>
            Allow optional platform emails
          </Check>
          <Check name="notifyGames" value={u.notifyGames}>
            Notify me about new games
          </Check>
          <Check name="publicProfile" value={u.publicProfile}>
            Show my username on the leaderboard
          </Check>
        </ActionForm>
      </Panel>
      {!!creds && (
        <Panel title="Change password">
          <ActionForm
            action={memberAction}
            hidden={{ op: "password" }}
            submit="Update password"
          >
            <Field
              name="oldPassword"
              label="Current password"
              type="password"
            />
            <Field name="password" label="New password" type="password" />
            <Field
              name="confirm"
              label="Confirm new password"
              type="password"
            />
          </ActionForm>
        </Panel>
      )}
      <Panel title="Active sessions">
        {sessions.map((s) => (
          <div className="data-row" key={s.id}>
            <div>
              <strong>
                {auth?.sid === s.id ? "Current session" : "Signed-in session"}
              </strong>
              <p>
                Started {displayDate(s.createdAt)} · expires{" "}
                {displayDate(s.expires)}
              </p>
            </div>
            <ActionForm
              action={memberAction}
              hidden={{ op: "revoke", id: s.id }}
              variant="secondary"
              submit="Revoke"
            />
          </div>
        ))}
        {sessions.length > 1 && (
          <ActionForm
            action={memberAction}
            hidden={{ op: "revokeOthers" }}
            variant="secondary"
            submit="Revoke other sessions"
          />
        )}
      </Panel>
      <Panel title="Account deletion">
        {u.deletionRequestedAt ? (
          <p>Request received on {displayDate(u.deletionRequestedAt)}.</p>
        ) : (
          <ActionForm
            action={memberAction}
            hidden={{ op: "deletion" }}
            variant="danger"
            submit="Request deletion"
          >
            <Check name="confirm" required>
              I want the support team to review my account deletion request.
            </Check>
          </ActionForm>
        )}
      </Panel>
    </>
  );
}

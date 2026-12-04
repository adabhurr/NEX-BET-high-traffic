import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { origins } from "@/lib/validation";
import { Title, Panel } from "@/components/ui/common";
export default async function Security() {
  await requireAdmin();
  const [admins, sessions, suspended] = await Promise.all([
    db.user.count({ where: { role: "ADMIN", suspended: false } }),
    db.session.count({ where: { expires: { gt: new Date() } } }),
    db.user.count({ where: { suspended: true } }),
  ]);
  return (
    <>
      <Title title="Security overview" />
      <Panel title="Access">
        <p>
          {admins} authorized administrators · {sessions} unexpired sessions ·{" "}
          {suspended} suspended accounts
        </p>
      </Panel>
      <Panel title="Approved game origins">
        {origins().length ? (
          origins().map((o) => <p key={o}>{o}</p>)
        ) : (
          <p>
            No game domains approved. Configure GAME_ORIGINS before adding
            integrations.
          </p>
        )}
      </Panel>
      <Panel title="Service configuration">
        {[
          [
            "Google OAuth",
            !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
          ],
          [
            "Email delivery",
            !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM) ||
              (process.env.NODE_ENV === "development" &&
                process.env.MAIL_TRANSPORT === "local"),
          ],
          [
            "Media storage",
            !!(
              process.env.CLOUDINARY_CLOUD_NAME &&
              process.env.CLOUDINARY_API_KEY &&
              process.env.CLOUDINARY_API_SECRET
            ),
          ],
        ].map(([n, v]) => (
          <div className="data-row" key={String(n)}>
            <strong>{n}</strong>
            <span>{v ? "Configured" : "Setup required"}</span>
          </div>
        ))}
      </Panel>
    </>
  );
}

import { windowOpen } from "@/lib/domain.mjs";
import type {
  Banner,
  Content,
  Promotion,
  Sport,
  SportsEvent,
} from "@prisma/client";
import { adminAction } from "@/app/actions/admin";
import { ActionForm, Field, Check, ImageUpload } from "@/components/ui/forms";
import { Title, Panel } from "@/components/ui/common";
import { db } from "@/lib/prisma";
import { requireAdmin } from "@/lib/permissions";
import { Plus } from "lucide-react";
type Schedule = {
  published: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
};
function ScheduleFields({ value }: { value?: Schedule }) {
  return (
    <>
      <div className="form-grid">
        <Field
          name="startsAt"
          label="Start time (UTC, optional)"
          type="datetime-local"
          required={false}
          value={value?.startsAt?.toISOString().slice(0, 16)}
        />
        <Field
          name="endsAt"
          label="End time (UTC, optional)"
          type="datetime-local"
          required={false}
          value={value?.endsAt?.toISOString().slice(0, 16)}
        />
      </div>
      <Check name="published" value={value?.published}>
        Published
      </Check>
    </>
  );
}
function Delete({ kind, id }: { kind: string; id: string }) {
  return (
    <details className="danger-zone">
      <summary>Delete this item</summary>
      <ActionForm
        action={adminAction}
        hidden={{ op: "remove", kind, id }}
        variant="danger"
        submit="Delete permanently"
      >
        <Check name="confirm" required>
          Confirm deletion
        </Check>
      </ActionForm>
    </details>
  );
}
function BannerForm({ row }: { row?: Banner }) {
  return (
    <ActionForm
      action={adminAction}
      hidden={{ op: "banner", id: row?.id || "" }}
    >
      <Field name="label" label="Banner label" value={row?.label} />
      <Field name="headline" label="Headline" value={row?.headline} />
      <Field
        name="description"
        label="Description"
        type="textarea"
        value={row?.description}
      />
      <ImageUpload
        name="image"
        label="Hero artwork"
        purpose="content"
        value={row?.image}
      />
      <div className="form-grid">
        <Field
          name="primaryLabel"
          label="Primary button text"
          value={row?.primaryLabel || "Get Started"}
        />
        <Field
          name="primaryHref"
          label="Primary destination"
          value={row?.primaryHref || "/register"}
        />
        <Field
          name="secondaryLabel"
          label="Secondary button text"
          value={row?.secondaryLabel || "Explore Games"}
        />
        <Field
          name="secondaryHref"
          label="Secondary destination"
          value={row?.secondaryHref || "/games"}
        />
      </div>
      <Field
        name="order"
        label="Display order"
        type="number"
        value={row?.order ?? 0}
      />
      <ScheduleFields value={row} />
    </ActionForm>
  );
}
function PromotionForm({ row }: { row?: Promotion }) {
  return (
    <ActionForm
      action={adminAction}
      hidden={{ op: "promotion", id: row?.id || "" }}
    >
      <Field name="title" label="Title" value={row?.title} />
      <Field
        name="description"
        label="Description"
        type="textarea"
        value={row?.description}
      />
      <ImageUpload
        name="image"
        label="Promotion artwork"
        purpose="content"
        value={row?.image}
      />
      <ScheduleFields value={row} />
    </ActionForm>
  );
}
function ContentForm({ row }: { row?: Content }) {
  return (
    <ActionForm
      action={adminAction}
      hidden={{ op: "content", id: row?.id || "" }}
    >
      <Field
        name="kind"
        label="Content type"
        options={["ANNOUNCEMENT", "FAQ", "FEATURE", "FOOTER", "SOCIAL"]}
        value={row?.kind}
      />
      <Field name="title" label="Title or question" value={row?.title} />
      <Field
        name="body"
        label="Body or answer"
        type="textarea"
        required={false}
        value={row?.body}
      />
      <Field
        name="href"
        label="Destination (optional for written content)"
        required={false}
        value={row?.href ?? ""}
      />
      <Field
        name="order"
        label="Display order"
        type="number"
        value={row?.order ?? 0}
      />
      <ScheduleFields value={row} />
    </ActionForm>
  );
}
function SportForm({ row }: { row?: Sport }) {
  return (
    <ActionForm
      action={adminAction}
      hidden={{ op: "sport", id: row?.id || "" }}
    >
      <Field name="name" label="Sport name" value={row?.name} />
      <Field name="slug" label="Sport slug" value={row?.slug} />
      <ImageUpload
        name="image"
        label="Sport image"
        purpose="content"
        value={row?.image}
      />
      <Field
        name="order"
        label="Display order"
        type="number"
        value={row?.order ?? 0}
      />
      <Check name="enabled" value={row?.enabled ?? true}>
        Visible in Sports Arena
      </Check>
    </ActionForm>
  );
}
function EventForm({ row, sports }: { row?: SportsEvent; sports: Sport[] }) {
  return (
    <ActionForm
      action={adminAction}
      hidden={{ op: "event", id: row?.id || "" }}
    >
      <Field
        name="sportId"
        label="Sport"
        options={sports.map((s) => ({ label: s.name, value: s.id }))}
        value={row?.sportId}
      />
      <Field name="title" label="Fixture / event" value={row?.title} />
      <Field
        name="venue"
        label="Venue (optional)"
        value={row?.venue ?? ""}
        required={false}
      />
      <Field
        name="startsAt"
        label="Scheduled time (UTC)"
        type="datetime-local"
        value={row?.startsAt.toISOString().slice(0, 16)}
      />
      <Field
        name="source"
        label="Official source URL (optional)"
        type="url"
        required={false}
        value={row?.source ?? ""}
      />
      <Check name="published" value={row?.published}>
        Published
      </Check>
    </ActionForm>
  );
}
export async function Cms({
  section,
}: {
  section: "banners" | "promotions" | "content" | "sports";
}) {
  await requireAdmin();
  const titles = {
    banners: "Banner management",
    promotions: "Virtual-credit promotions",
    content: "Website content",
    sports: "Sports management",
  };

  if (section === "sports") {
    const [sports, events] = await Promise.all([
      db.sport.findMany({ orderBy: { order: "asc" } }),
      db.sportsEvent.findMany({ orderBy: { startsAt: "desc" } }),
    ]);

    return (
      <>
        <Title title={titles.sports} />
        <Panel title="Sports">
          <details className="editor">
            <summary>
              <Plus size={16} />
              Add sport
            </summary>
            <SportForm />
          </details>
          {sports.map((s) => (
            <details key={s.id} className="editor">
              <summary>{s.name}</summary>
              <SportForm row={s} />
              <Delete kind="sport" id={s.id} />
            </details>
          ))}
        </Panel>
        <Panel title="Fixtures and events">
          <details className="editor">
            <summary>
              <Plus size={16} />
              Add fixture
            </summary>
            <EventForm sports={sports} />
          </details>
          {events.map((e) => (
            <details key={e.id} className="editor">
              <summary>{e.title}</summary>
              <EventForm row={e} sports={sports} />
              <Delete kind="event" id={e.id} />
            </details>
          ))}
        </Panel>
      </>
    );
  }

  const entries =
    section === "banners"
      ? (await db.banner.findMany({ orderBy: { order: "asc" } })).map((r) => ({
          id: r.id,
          title: r.headline,
          state: !r.published
            ? "Draft"
            : windowOpen(r.startsAt, r.endsAt, new Date())
              ? "Live"
              : r.startsAt && r.startsAt > new Date()
                ? "Scheduled"
                : "Expired",
          form: <BannerForm row={r} />,
          kind: "banner",
        }))
      : section === "promotions"
        ? (await db.promotion.findMany({ orderBy: { createdAt: "desc" } })).map(
            (r) => ({
              id: r.id,
              title: r.title,
              state: !r.published
                ? "Draft"
                : windowOpen(r.startsAt, r.endsAt, new Date())
                  ? "Live"
                  : r.startsAt && r.startsAt > new Date()
                    ? "Scheduled"
                    : "Expired",
              form: <PromotionForm row={r} />,
              kind: "promotion",
            }),
          )
        : (
            await db.content.findMany({
              orderBy: [{ kind: "asc" }, { order: "asc" }],
            })
          ).map((r) => ({
            id: r.id,
            title: r.kind + " · " + r.title,
            state: !r.published
              ? "Draft"
              : windowOpen(r.startsAt, r.endsAt, new Date())
                ? "Live"
                : r.startsAt && r.startsAt > new Date()
                  ? "Scheduled"
                  : "Expired",
            form: <ContentForm row={r} />,
            kind: "content",
          }));

  return (
    <>
      <Title title={titles[section]} />
      <Panel>
        <details className="editor">
          <summary>
            <Plus size={16} />
            Create{" "}
            {section === "banners"
              ? "banner"
              : section === "promotions"
                ? "promotion"
                : "content item"}
          </summary>
          {section === "banners" ? (
            <BannerForm />
          ) : section === "promotions" ? (
            <PromotionForm />
          ) : (
            <ContentForm />
          )}
        </details>
        {entries.map((r) => (
          <details className="editor" key={r.id}>
            <summary>
              {r.title}
              <small>{r.state}</small>
            </summary>
            {r.form}
            <Delete kind={r.kind} id={r.id} />
          </details>
        ))}
      </Panel>
    </>
  );
}

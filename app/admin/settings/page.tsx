import { requireAdmin } from "@/lib/permissions";
import { settings } from "@/services/public";
import { Title, Panel } from "@/components/ui/common";
import { adminAction } from "@/app/actions/admin";
import { Field, Check, ImageUpload, ActionForm } from "@/components/ui/forms";
export default async function Settings() {
  await requireAdmin();
  const s = await settings();
  return (
    <>
      <Title title="Website settings" />
      <Panel title="Brand and support">
        <ActionForm action={adminAction} hidden={{ op: "settings" }}>
          <ImageUpload
            name="logo"
            label="Website logo"
            purpose="content"
            value={s?.logo}
          />
          <Field
            name="tagline"
            label="Tagline"
            value={s?.tagline || "Play Beyond Limits"}
          />
          <div className="form-grid">
            <Field
              name="accent"
              label="Primary accent"
              type="color"
              value={s?.accent || "#00f5d4"}
            />
            <Field
              name="secondaryAccent"
              label="Secondary accent"
              type="color"
              value={s?.secondaryAccent || "#8b5cf6"}
            />
          </div>
          <Field
            name="supportEmail"
            label="Official support email"
            type="email"
            required={false}
            value={s?.supportEmail ?? ""}
          />
          <Field
            name="whatsapp"
            label="Official WhatsApp link"
            type="url"
            required={false}
            placeholder="https://wa.me/…"
            value={s?.whatsapp ?? ""}
          />
          <Check name="maintenance" value={s?.maintenance}>
            Enable maintenance mode for players
          </Check>
        </ActionForm>
      </Panel>
    </>
  );
}

import { requireUser } from "@/lib/permissions";
import { memberAction } from "@/app/actions/member";
import { ActionForm, Field, ImageUpload } from "@/components/ui/forms";
import { Title, Panel } from "@/components/ui/common";
export default async function Profile() {
  const u = await requireUser();
  return (
    <>
      <Title title="Player profile" description={u.email} />
      <Panel title="Profile details">
        <ActionForm action={memberAction} hidden={{ op: "profile" }}>
          <ImageUpload
            name="image"
            purpose="avatar"
            label="Profile picture"
            value={u.image}
          />
          <Field name="name" label="Display name" value={u.name || ""} />
          <Field name="username" label="Username" value={u.username} />
        </ActionForm>
      </Panel>
    </>
  );
}

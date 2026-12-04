import { Entry } from "@/components/auth/entry";
import { googleEnabled } from "@/lib/auth";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const query = await searchParams;
  return (
    <Entry
      mode="resend"
      token={query.token}
      google={googleEnabled}
      error={!!query.error}
    />
  );
}

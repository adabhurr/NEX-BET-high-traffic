import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/permissions";
import { Shell } from "@/components/layout/shell";
export const metadata = {
  title: "Admin workspace",
  robots: { index: false, follow: false },
};
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdmin();
  return <Shell admin>{children}</Shell>;
}

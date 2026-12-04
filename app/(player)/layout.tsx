import type { ReactNode } from "react";
import { requireUser } from "@/lib/permissions";
import { Shell } from "@/components/layout/shell";
export default async function Player({ children }: { children: ReactNode }) {
  await requireUser();
  return <Shell>{children}</Shell>;
}

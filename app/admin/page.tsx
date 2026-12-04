import { Overview } from "@/components/admin/overview";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  return <Overview range={(await searchParams).range} />;
}

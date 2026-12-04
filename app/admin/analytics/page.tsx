import { Overview } from "@/components/admin/overview";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  return <Overview analytics range={(await searchParams).range} />;
}

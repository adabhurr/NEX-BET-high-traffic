import { notFound } from "next/navigation";
import { db } from "@/lib/prisma";
import { Events } from "@/components/events";
import { Title, Panel } from "@/components/ui/common";
export default async function Sport({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const s = await db.sport.findFirst({ where: { slug, enabled: true } });
  if (!s) notFound();
  return (
    <main className="container page">
      <Title title={s.name} />
      <Panel title="Upcoming fixtures">
        <Events sportId={s.id} />
      </Panel>
    </main>
  );
}

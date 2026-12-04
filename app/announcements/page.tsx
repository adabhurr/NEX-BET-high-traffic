import { getLobby } from "@/services/lobby";
import Link from "next/link";
import { Title, Panel, Empty } from "@/components/ui/common";
export default async function News() {
  const rows = (await getLobby()).content.filter(
    (c) => c.kind === "ANNOUNCEMENT",
  );
  return (
    <main className="container page">
      <Title title="Arena news" />
      {rows.map((r) => (
        <Panel key={r.id} title={r.title}>
          <p>{r.body}</p>
          {r.href && <Link href={r.href}>View details</Link>}
        </Panel>
      ))}
      {!rows.length && <Empty>No published announcements.</Empty>}
    </main>
  );
}

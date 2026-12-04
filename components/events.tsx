import { db } from "@/lib/prisma";
import { CalendarDays } from "lucide-react";
import { Empty } from "./ui/common";
export async function Events({ sportId }: { sportId?: string }) {
  const items = await db.sportsEvent.findMany({
    where: {
      sportId,
      published: true,
      sport: { enabled: true },
      startsAt: { gte: new Date() },
    },
    orderBy: { startsAt: "asc" },
    include: { sport: true },
    take: 100,
  });

  return items.length ? (
    <div className="stack">
      {items.map((e) => (
        <article className="data-row" key={e.id}>
          <CalendarDays size={20} />
          <div>
            <strong>{e.title}</strong>
            <p>
              {e.sport.name}
              {e.venue && " · " + e.venue}
            </p>
          </div>
          <time>
            {e.startsAt.toISOString().slice(0, 16).replace("T", " ")} UTC
          </time>
          {e.source && (
            <a href={e.source} target="_blank" rel="noreferrer">
              Source
            </a>
          )}
        </article>
      ))}
    </div>
  ) : (
    <Empty>No upcoming fixtures have been published.</Empty>
  );
}

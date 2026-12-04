import Link from "next/link";
import {
  Trophy,
  Gamepad2,
  Megaphone,
  ChevronRight,
  CalendarDays,
  Gift,
  ShieldCheck,
  LifeBuoy,
  Wallet,
  Plus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Hero } from "@/components/hero";
import { SportsTiles } from "@/components/sports";
import { Library } from "@/components/games/library";
import { current } from "@/lib/permissions";
import { getLobby } from "@/services/lobby";
import { getSports } from "@/services/public";
import { displayDate } from "@/lib/utils";
function SectionHead({
  title,
  icon: Icon,
  href,
  link,
}: {
  title: string;
  icon: LucideIcon;
  href?: string;
  link?: string;
}) {
  return (
    <div className="section-head">
      <h2>
        <i>
          <Icon size={21} />
        </i>
        {title}
      </h2>
      {href && (
        <Link href={href}>
          {link}
          <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}
export default async function Home() {
  const [{ banners, content, promotions, events }, sports, u] =
    await Promise.all([getLobby(), getSports(), current()]);
  const promos = promotions.slice(0, 3);
  const news = content.filter((c) => c.kind === "ANNOUNCEMENT"),
    features = content.filter((c) => c.kind === "FEATURE"),
    faq = content.filter((c) => c.kind === "FAQ");

  return (
    <main className="container lobby">
      <Hero banners={banners} member={!!u} />
      {news.length > 0 && (
        <div className="news-strip">
          <b>
            <Megaphone size={16} /> Arena news
          </b>
          <span>
            {news[0].title}
            <i>·</i>
            {news[0].body}
          </span>
          <Link href="/announcements" aria-label="View announcements">
            <ChevronRight size={17} />
          </Link>
        </div>
      )}

      <section className="lobby-section">
        <SectionHead
          title="Sports Arena"
          icon={Trophy}
          href="/sports"
          link="View all sports"
        />
        <SportsTiles sports={sports} />
      </section>

      <section className="lobby-section">
        <SectionHead
          title="Games Library"
          icon={Gamepad2}
          href="/games"
          link="Browse library"
        />
        <Library compact />
      </section>

      <div className="lower-grid">
        <section className="panel glass">
          <SectionHead
            title="Promotions"
            icon={Gift}
            href="/promotions"
            link="View all"
          />
          {promos.map((p) => (
            <div className="row-block" key={p.id}>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
            </div>
          ))}
          {!promos.length && <p>No active promotions.</p>}
        </section>
        <section className="panel glass">
          <SectionHead
            title="Upcoming events"
            icon={CalendarDays}
            href="/sports"
            link="Fixtures"
          />
          {events.map((e) => (
            <p key={e.id}>
              <strong>{e.title}</strong> · {e.sport.name} ·{" "}
              {displayDate(new Date(e.startsAt))}
            </p>
          ))}
          {!events.length && (
            <p>Upcoming fixtures will appear once announced.</p>
          )}
        </section>
      </div>

      {features.length > 0 && (
        <section className="lobby-section">
          <h2>Platform features</h2>
          <div className="feature-grid">
            {features.map((c, i) => {
              const I = [Wallet, ShieldCheck, LifeBuoy][i % 3];
              return (
                <article className="glass panel" key={c.id}>
                  <I size={21} />
                  <h3>{c.title}</h3>
                  <p>{c.body}</p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div className="lower-grid">
        <section className="panel glass">
          <h2>Frequently asked questions</h2>
          {faq.map((c) => (
            <details className="faq" key={c.id}>
              <summary>
                {c.title}
                <Plus size={16} />
              </summary>
              <p>{c.body}</p>
            </details>
          ))}
        </section>
        <section className="panel glass">
          <LifeBuoy className="accent" />
          <h2>Player support</h2>
          <p>
            Get help with your account, wallet or games and track replies in one
            place.
          </p>
          <Link className="button secondary" href="/support">
            Support centre
          </Link>
        </section>
      </div>
    </main>
  );
}

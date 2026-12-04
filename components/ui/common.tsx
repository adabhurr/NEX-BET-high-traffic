import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
export function Title({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
export function Panel({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel glass">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={24} />
      <p>{children}</p>
    </div>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
export function Pages({
  page,
  total,
  take,
  base,
  filters = {},
}: {
  page: number;
  total: number;
  take: number;
  base: string;
  filters?: Record<string, string | undefined>;
}) {
  const max = Math.ceil(total / take);
  if (max <= 1) return null;

  const url = (n: number) => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) p.set(k, v);
    });
    p.set("page", String(n));
    return base + "?" + p;
  };

  return (
    <nav className="pager" aria-label="Pagination">
      {page > 1 && (
        <Link href={url(page - 1)}>
          <ChevronLeft size={15} />
          Previous
        </Link>
      )}
      <span>
        {page} / {max}
      </span>
      {page < max && (
        <Link href={url(page + 1)}>
          Next
          <ChevronRight size={15} />
        </Link>
      )}
    </nav>
  );
}

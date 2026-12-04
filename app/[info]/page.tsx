import { notFound } from "next/navigation";
import Link from "next/link";
import { legal } from "@/lib/legal";
import { Title } from "@/components/ui/common";
import { settings } from "@/services/public";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ info: string }>;
}) {
  const { info } = await params;
  return {
    title: Object.hasOwn(legal, info)
      ? legal[info as keyof typeof legal][0]
      : "Page not found",
  };
}
export default async function Info({
  params,
}: {
  params: Promise<{ info: string }>;
}) {
  const { info } = await params;
  if (!Object.hasOwn(legal, info)) notFound();
  const [title, sections] = legal[info as keyof typeof legal];
  const site = info === "contact" ? await settings() : null;
  return (
    <main className="container page legal">
      <Title title={title} />
      <article className="panel glass">
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{body}</p>
          </section>
        ))}
        {site?.supportEmail && (
          <p>
            <a href={"mailto:" + site.supportEmail}>{site.supportEmail}</a>
          </p>
        )}
        {site?.whatsapp && (
          <p>
            <a href={site.whatsapp}>Official WhatsApp support</a>
          </p>
        )}
        <Link className="button secondary" href="/support">
          Open support centre
        </Link>
      </article>
    </main>
  );
}

import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/space-grotesk/latin-500.css";
import "@fontsource/space-grotesk/latin-700.css";
import "./globals.css";
import { Navigation } from "@/components/layout/nav";
import { Brand } from "@/components/layout/brand";
import { Pwa } from "@/components/layout/pwa";
import { current } from "@/lib/permissions";
import { getLobby } from "@/services/lobby";
import { settings } from "@/services/public";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || "http://localhost:3000"),
  title: { default: "NEX BET · Play Beyond Limits", template: "%s | NEX BET" },
  description:
    "Explore sports, discover games and track your free virtual credits in the NEX BET arena.",
  openGraph: {
    title: "NEX BET · Play Beyond Limits",
    description: "A virtual-credit sports and gaming arena.",
    images: ["/art/pilot.jpg"],
  },
};
export default async function Layout({ children }: { children: ReactNode }) {
  const [u, site, links, h] = await Promise.all([
    current(),
    settings(),
    getLobby().then((data) =>
      data.content.filter((c) => c.kind === "FOOTER" || c.kind === "SOCIAL"),
    ),
    headers(),
  ]);

  const path = h.get("x-nex-path") || "/",
    maintenance =
      site?.maintenance &&
      u?.role !== "ADMIN" &&
      ![
        "/login",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
      ].includes(path);

  return (
    <html lang="en">
      <body
        style={
          {
            "--cyan": site?.accent || "#00F5D4",
            "--purple": site?.secondaryAccent || "#8B5CF6",
          } as CSSProperties
        }
      >
        <a className="skip" href="#content">
          Skip to content
        </a>
        <Pwa />
        <Navigation
          logo={site?.logo}
          user={
            u
              ? {
                  name: u.name,
                  username: u.username,
                  role: u.role,
                  balance: u.wallet?.balance || 0,
                  unread: u._count.notifications,
                }
              : null
          }
        />

        <div id="content">
          {maintenance ? (
            <main className="container page">
              <h1>Arena maintenance</h1>
              <p>We are updating the platform. Please check back soon.</p>
            </main>
          ) : (
            children
          )}
        </div>

        <footer>
          <div className="footer-top">
            <div>
              <Brand logo={site?.logo} />
              <p>{site?.tagline || "Play Beyond Limits"}</p>
            </div>
            <nav>
              {[
                ["About", "/about"],
                ["Contact", "/contact"],
                ["Terms", "/terms"],
                ["Privacy", "/privacy"],
                ["Responsible gaming", "/responsible-gaming"],
                ["Virtual credit policy", "/virtual-credit-policy"],
                ["Community guidelines", "/community-guidelines"],
                ...links.filter((l) => l.href).map((l) => [l.title, l.href!]),
              ].map(([n, url]) => (
                <Link key={n + url} href={url}>
                  {n}
                </Link>
              ))}
            </nav>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getUTCFullYear()} NEX BET</span>
            <span>Virtual credits only · No cash value</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

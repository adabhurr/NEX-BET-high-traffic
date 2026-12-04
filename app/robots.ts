import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api/",
        "/dashboard",
        "/wallet",
        "/profile",
        "/notifications",
        "/settings",
        "/support/",
        "/verify-email",
        "/reset-password",
        "/activity",
        "/rewards",
        "/games/*/play",
      ],
    },
    sitemap: new URL(
      "/sitemap.xml",
      process.env.NEXTAUTH_URL || "http://localhost:3000",
    ).href,
  };
}

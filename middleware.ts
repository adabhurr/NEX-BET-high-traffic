import { NextRequest, NextResponse } from "next/server";
import { trustedOrigins } from "./lib/domain.mjs";
export function middleware(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID()),
    dev = process.env.NODE_ENV === "development";

  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob: https://res.cloudinary.com https://lh3.googleusercontent.com",
    "font-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'nonce-" +
      nonce +
      "' 'strict-dynamic'" +
      (dev ? " 'unsafe-eval'" : ""),
    "connect-src 'self'" + (dev ? " ws: wss:" : ""),
    "frame-src " +
      (trustedOrigins(process.env.GAME_ORIGINS).join(" ") || "'none'"),
  ].join("; ");

  const headers = new Headers(req.headers);
  headers.set("x-nex-path", req.nextUrl.pathname);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|art/|icons/|sw.js|favicon.ico|icon.svg).*)",
  ],
};

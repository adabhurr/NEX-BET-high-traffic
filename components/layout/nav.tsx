"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  Bell,
  Wallet,
  House,
  Trophy,
  Gamepad2,
  UserRound,
  Menu,
  X,
  ChevronDown,
  LogOut,
} from "lucide-react";
import { Brand } from "./brand";
const items = [
  ["Home", "/"],
  ["Sports", "/sports"],
  ["Games", "/games"],
  ["Promotions", "/promotions"],
  ["Leaderboard", "/leaderboard"],
  ["Support", "/support"],
];
type Member = {
  name: string | null;
  username: string;
  role: string;
  balance: number;
  unread: number;
};
export function Navigation({
  user,
  logo,
}: {
  user: Member | null;
  logo?: string | null;
}) {
  const path = usePathname(),
    [open, setOpen] = useState(false);

  return (
    <>
      <header className="topbar">
        <div className="navinner">
          <Brand logo={logo} />
          <nav aria-label="Main navigation" className="desktop-nav">
            {items.map(([name, url]) => (
              <Link
                className={
                  (url === "/" ? path === "/" : path.startsWith(url))
                    ? "active"
                    : ""
                }
                key={url}
                href={url}
              >
                {name}
              </Link>
            ))}
          </nav>
          <div className="account-nav">
            <Link
              className="bell"
              aria-label={
                user
                  ? "Notifications, " + user.unread + " unread"
                  : "Sign in for notifications"
              }
              href={user ? "/notifications" : "/login"}
            >
              <Bell size={19} />
              {!!user?.unread && <i>{user.unread}</i>}
            </Link>

            {user ? (
              <>
                <Link className="balance" href="/wallet">
                  <Wallet size={15} />
                  {user.balance.toLocaleString()}
                </Link>
                <details className="profile-nav">
                  <summary>
                    <UserRound size={17} />
                    <ChevronDown size={14} />
                  </summary>
                  <div>
                    <strong>{user.name || user.username}</strong>
                    <Link href="/dashboard">Dashboard</Link>
                    <Link href="/profile">Profile</Link>
                    {user.role === "ADMIN" && (
                      <Link href="/admin">Admin panel</Link>
                    )}
                    <Logout />
                  </div>
                </details>
              </>
            ) : (
              <>
                <Link className="login-link" href="/login">
                  Log in
                </Link>
                <Link className="button primary register" href="/register">
                  Register
                </Link>
              </>
            )}

            <button
              className="mobile-menu"
              aria-label="Toggle navigation"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {open && (
          <nav aria-label="Mobile menu" className="mobile-pop">
            {items.map(([n, u]) => (
              <Link key={u} href={u} onClick={() => setOpen(false)}>
                {n}
              </Link>
            ))}
            <Link href="/login" onClick={() => setOpen(false)}>
              Account
            </Link>
          </nav>
        )}
      </header>

      <nav className="bottom-nav" aria-label="Mobile shortcuts">
        {[
          ["Home", "/", House],
          ["Sports", "/sports", Trophy],
          ["Games", "/games", Gamepad2],
          ["Wallet", "/wallet", Wallet],
          ["Profile", "/profile", UserRound],
        ].map(([name, url, Icon]) => {
          const I = Icon as typeof House;
          return (
            <Link
              key={String(name)}
              className={path === url ? "selected" : ""}
              href={String(url)}
            >
              <I size={19} />
              {String(name)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
export function Logout() {
  return (
    <button className="logout" onClick={() => signOut({ callbackUrl: "/" })}>
      <LogOut size={15} />
      Log out
    </button>
  );
}

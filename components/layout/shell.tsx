"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logout } from "./nav";
const member = [
  ["Overview", "/dashboard"],
  ["Games", "/games"],
  ["Sports", "/sports"],
  ["Virtual Wallet", "/wallet"],
  ["Activity History", "/activity"],
  ["Rewards", "/rewards"],
  ["Notifications", "/notifications"],
  ["Profile", "/profile"],
  ["Settings", "/settings"],
  ["Support", "/support"],
];
const staff = [
  ["Dashboard", "/admin"],
  ["User Management", "/admin/users"],
  ["Game Management", "/admin/games"],
  ["Game Categories", "/admin/categories"],
  ["Sports Management", "/admin/sports"],
  ["Virtual Wallet Management", "/admin/wallet"],
  ["Promotions", "/admin/promotions"],
  ["Banner Management", "/admin/banners"],
  ["Website Content", "/admin/content"],
  ["Notifications", "/admin/notifications"],
  ["Support Tickets", "/admin/support"],
  ["Analytics", "/admin/analytics"],
  ["Website Settings", "/admin/settings"],
  ["Security", "/admin/security"],
  ["Audit Logs", "/admin/audit-logs"],
];
export function Shell({
  admin = false,
  children,
}: {
  admin?: boolean;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false),
    path = usePathname();

  return (
    <main className={"shell " + (collapsed ? "collapsed" : "")}>
      <aside className="rail glass">
        <button
          className="rail-heading"
          aria-expanded={!collapsed}
          aria-label="Toggle sidebar"
          onClick={() => setCollapsed(!collapsed)}
        >
          {!collapsed && (admin ? "Admin workspace" : "Player dashboard")}
          {collapsed ? (
            <PanelLeftOpen size={17} />
          ) : (
            <PanelLeftClose size={17} />
          )}
        </button>
        {!collapsed && (
          <nav>
            {(admin ? staff : member).map(([n, u]) => (
              <Link key={u} href={u} className={path === u ? "active" : ""}>
                {n}
              </Link>
            ))}
            <Logout />
          </nav>
        )}
      </aside>
      <div className="shell-body">{children}</div>
    </main>
  );
}

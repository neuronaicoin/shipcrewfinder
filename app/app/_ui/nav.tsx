"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ico } from "./icons";

type V = { type: "crew" | "company"; name: string; sub: string; initials: string } | null;

function active(path: string, href: string) {
  if (href === "/app") return path === "/app";
  return path === href || path.startsWith(href + "/");
}

export function LeftNav({ v, n, m }: { v: V; n: number; m: number }) {
  const path = usePathname() || "/app";
  const isC = v?.type === "company";
  const items: [string, string, keyof typeof Ico, number][] = [
    ["/app", "Home", "home", 0],
    [isC ? "/app/crew" : "/app/jobs", isC ? "Find crew" : "Jobs", isC ? "crew" : "jobs", 0],
    [isC ? "/app/jobs" : "/app/crew", isC ? "Jobs" : "Find crew", isC ? "jobs" : "crew", 0],
    ["/app/explore", "Explore", "explore", 0],
    ["/app/notifications", "Notifications", "bell", n],
    ["/app/messages", "Messages", "msg", m],
    ["/app/me", "Profile", "user", 0],
  ];
  return (
    <aside className="x-left">
      <Link className="x-logo" href="/app">
        <span className="x-mark">{Ico.anchor}</span>
        <span>ShipCrewFinder</span>
      </Link>
      {items.map(([href, label, ic, badge]) => (
        <Link key={href} href={href} className={"x-nav" + (active(path, href) ? " on" : "")} aria-label={label}>
          {Ico[ic]}
          <span>{label}</span>
          {badge > 0 && <b className="x-dot keep">{badge > 99 ? "99+" : badge}</b>}
        </Link>
      ))}
      <Link className="x-cta" href={v ? "/app?compose=1#compose" : "/signup"}>
        {v ? (isC ? "Post a job" : "Post") : "Join free"}
      </Link>
      <Link className="x-me" href={v ? "/app/me" : "/login"}>
        <div className={"x-av" + (v ? " g" : "")}>{v ? v.initials : Ico.user}</div>
        <div className="bd">
          <b>{v ? v.name : "Log in or join"}</b>
          <br />
          <small style={{ color: "var(--mu)" }}>{v ? v.sub : "Free for seafarers"}</small>
        </div>
      </Link>
    </aside>
  );
}

export function TabBar({ v, m }: { v: V; m: number }) {
  const path = usePathname() || "/app";
  const isC = v?.type === "company";
  const t: [string, string, keyof typeof Ico, number][] = [
    ["/app", "Home", "home", 0],
    [isC ? "/app/crew" : "/app/jobs", isC ? "Crew" : "Jobs", isC ? "crew" : "jobs", 0],
    ["/app/explore", "Explore", "explore", 0],
    ["/app/messages", "Messages", "msg", m],
    ["/app/me", "Profile", "user", 0],
  ];
  const showFab = !!v && ["/app", "/app/jobs", "/app/crew", "/app/me"].includes(path);
  return (
    <>
      <nav className="x-tabbar" aria-label="Main">
        {t.map(([href, label, ic, badge]) => (
          <Link key={href} href={href} className={active(path, href) ? "on" : ""}>
            {Ico[ic]}
            {label}
            {badge > 0 && <b className="x-dot">{badge > 99 ? "99+" : badge}</b>}
          </Link>
        ))}
      </nav>
      {showFab && (
        <Link className="x-fab" href="/app?compose=1#compose" aria-label="New post">
          {Ico.plus}
        </Link>
      )}
    </>
  );
}

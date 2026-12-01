"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ico } from "./icons";

type V = { type: "crew" | "company"; name: string; sub: string; initials: string } | null;

function active(path: string, href: string) {
  if (href === "/feed") return path === "/feed";
  return path === href || path.startsWith(href + "/");
}

export function LeftNav({ v, n, m }: { v: V; n: number; m: number }) {
  const path = usePathname() || "/feed";
  const isC = v?.type === "company";
  const items: [string, string, keyof typeof Ico, number][] = [
    ["/feed", "Home", "home", 0],
    [isC ? "/feed/crew" : "/feed/jobs", isC ? "Find crew" : "Jobs", isC ? "crew" : "jobs", 0],
    [isC ? "/feed/jobs" : "/feed/crew", isC ? "Jobs" : "Find crew", isC ? "jobs" : "crew", 0],
    ["/feed/explore", "Explore", "explore", 0],
    ["/feed/notifications", "Notifications", "bell", n],
    ["/feed/messages", "Messages", "msg", m],
    ["/feed/me", "Profile", "user", 0],
  ];
  return (
    <aside className="x-left">
      <Link className="x-logo" href="/feed">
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
      <Link className="x-cta" href={v ? "/feed?compose=1#compose" : "/signup"}>
        {v ? (isC ? "Post a job" : "Post") : "Join free"}
      </Link>
      <Link className="x-me" href={v ? "/feed/me" : "/login"}>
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
  const path = usePathname() || "/feed";
  const isC = v?.type === "company";
  const t: [string, string, keyof typeof Ico, number][] = [
    ["/feed", "Home", "home", 0],
    [isC ? "/feed/crew" : "/feed/jobs", isC ? "Crew" : "Jobs", isC ? "crew" : "jobs", 0],
    ["/feed/explore", "Explore", "explore", 0],
    ["/feed/messages", "Messages", "msg", m],
    ["/feed/me", "Profile", "user", 0],
  ];
  const showFab = !!v && ["/feed", "/feed/jobs", "/feed/crew", "/feed/me"].includes(path);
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
        <Link className="x-fab" href="/feed?compose=1#compose" aria-label="New post">
          {Ico.plus}
        </Link>
      )}
    </>
  );
}

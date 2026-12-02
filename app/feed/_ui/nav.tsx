"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Ico } from "./icons";

type V = { type: "crew" | "company"; name: string; sub: string; initials: string } | null;

function active(path: string, href: string) {
  if (href === "/") return path === "/" || path === "/feed";
  return path === href || path.startsWith(href + "/");
}

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    let d = false;
    try {
      const s = localStorage.getItem("scfx");
      d = s ? s === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {}
    setDark(d);
    document.documentElement.setAttribute("data-scfx", d ? "dark" : "light");
  }, []);
  const toggle = () => {
    const d = !dark;
    setDark(d);
    document.documentElement.setAttribute("data-scfx", d ? "dark" : "light");
    try {
      localStorage.setItem("scfx", d ? "dark" : "light");
    } catch {}
  };
  return { dark, toggle };
}

export function LeftNav({ v, n, m }: { v: V; n: number; m: number }) {
  const path = usePathname() || "/feed";
  const { dark, toggle } = useTheme();
  const isC = v?.type === "company";
  const items: [string, string, keyof typeof Ico, number][] = [
    ["/", "Home", "home", 0],
    ["/feed/jobs", "Jobs", "jobs", 0],
    ["/feed/crew", "Find crew", "crew", 0],
    ["/feed/explore", "Explore", "explore", 0],
    ["/feed/notifications", "Notifications", "bell", n],
    ["/feed/messages", "Messages", "msg", m],
    ["/feed/me", "Profile", "user", 0],
  ];
  return (
    <aside className="x-left">
      <Link className="x-logo" href="/" aria-label="ShipCrewFinder home">
        <span className="x-mark">{Ico.anchor}</span>
      </Link>
      {items.map(([href, label, ic, badge]) => (
        <Link key={href} href={href} className={"x-nav" + (active(path, href) ? " on" : "")} aria-label={label}>
          {Ico[ic]}
          <span>{label}</span>
          {badge > 0 && <i className="x-dot">{badge > 99 ? "99+" : badge}</i>}
        </Link>
      ))}
      <button className="x-nav" onClick={toggle} aria-label="Dark mode">
        {dark ? Ico.sun : Ico.moon}
        <span>{dark ? "Light mode" : "Dark mode"}</span>
      </button>
      <Link className="x-cta" href={v ? "/feed?compose=1#compose" : "/feed/join"}>
        {v ? (isC ? "Post a job" : "Post") : "Join free"}
      </Link>
      <Link className="x-me" href={v ? "/feed/me" : "/feed/login"}>
        <div className={"x-av" + (v ? " g" : "")}>{v ? v.initials : Ico.user}</div>
        <div className="bd">
          <b>{v ? v.name : "Log in or join"}</b>
          <small>{v ? v.sub : "Free for seafarers"}</small>
        </div>
      </Link>
    </aside>
  );
}

export function TabBar({ v, m }: { v: V; m: number }) {
  const path = usePathname() || "/feed";
  const isC = v?.type === "company";
  const t: [string, string, keyof typeof Ico, number][] = [
    ["/", "Home", "home", 0],
    [isC ? "/feed/crew" : "/feed/jobs", isC ? "Find crew" : "Jobs", isC ? "crew" : "jobs", 0],
    ["/feed/explore", "Explore", "explore", 0],
    ["/feed/messages", "Messages", "msg", m],
    [v ? "/feed/me" : "/feed/join", v ? "Profile" : "Join", "user", 0],
  ];
  const showFab = ["/", "/feed", "/feed/jobs", "/feed/crew", "/feed/me", "/feed/explore", "/feed/notifications"].includes(path);
  return (
    <>
      <nav className="x-tabbar" aria-label="Main">
        {t.map(([href, label, ic, badge]) => (
          <Link key={href + label} href={href} className={active(path, href) ? "on" : ""}>
            {Ico[ic]}
            {label}
            {badge > 0 && <i className="x-dot">{badge > 99 ? "99+" : badge}</i>}
          </Link>
        ))}
      </nav>
      {showFab && (
        <Link className="x-fab" href="/?compose=1#compose" aria-label="New post">
          {Ico.plus}
        </Link>
      )}
    </>
  );
}

export function ThemeButton() {
  const { dark, toggle } = useTheme();
  return (
    <button className="x-ib" onClick={toggle} aria-label={dark ? "Light mode" : "Dark mode"}>
      {dark ? Ico.sun : Ico.moon}
    </button>
  );
}


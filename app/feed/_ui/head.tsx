import Link from "next/link";
import type { ReactNode } from "react";
import { Ico } from "./icons";
import { ThemeButton } from "./nav";
import { getViewer, getCounts } from "@/lib/feed/data";

// Phone header (logo, theme, bell) and the sticky page title bar. Children render inside the sticky bar (tabs, filters).
export default async function Head({ title, back, extra, children }: { title: string; back?: string; extra?: ReactNode; children?: ReactNode }) {
  const v = await getViewer();
  const c = await getCounts(v);
  return (
    <>
      <div className="x-mtop">
        <Link className="x-logo" href="/">
          <span className="x-mark" style={{ width: 30, height: 30 }}>{Ico.anchor}</span>
          ShipCrewFinder
        </Link>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <ThemeButton />
          {v ? (
            <Link className="x-ib" href="/feed/notifications" aria-label="Notifications">
              {Ico.bell}
              {c.notifications > 0 && <i className="x-dot">{c.notifications > 99 ? "99+" : c.notifications}</i>}
            </Link>
          ) : (
            <Link className="x-btn sm" href="/feed/login">Log in</Link>
          )}
        </div>
      </div>
      <div className="x-top">
        <div className="x-tt">
          {back && (
            <Link className="x-ib" href={back} aria-label="Back">
              {Ico.back}
            </Link>
          )}
          <div className="x-ttl" role="heading" aria-level={2}>{title}</div>
          {extra}
        </div>
        {children}
      </div>
      {v?.setup && title !== "Complete your profile" && (
        <Link href="/feed/welcome" className="x-note gd" style={{ display: "block", fontWeight: 700 }}>
          Finish your profile so you appear in searches →
        </Link>
      )}
    </>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";
import { Ico } from "./icons";
import { getViewer, getCounts } from "@/lib/feed/data";

// Phone header (logo + bell) and the sticky page title bar. Children render inside the sticky bar (tabs, filters).
export default async function Head({ title, back, extra, children }: { title: string; back?: string; extra?: ReactNode; children?: ReactNode }) {
  const v = await getViewer();
  const c = await getCounts(v);
  return (
    <>
      <div className="x-mtop">
        <Link className="x-logo" href="/feed" style={{ padding: 0, fontSize: 17 }}>
          <span className="x-mark" style={{ width: 32, height: 32 }}>{Ico.anchor}</span>
          ShipCrewFinder
        </Link>
        <div style={{ display: "flex", gap: 2 }}>
          {v ? (
            <Link className="x-ib" href="/feed/notifications" aria-label="Notifications">
              {Ico.bell}
              {c.notifications > 0 && <b className="x-dot">{c.notifications > 99 ? "99+" : c.notifications}</b>}
            </Link>
          ) : (
            <Link className="x-btn sm gd" href="/signup">Join free</Link>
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
          <h1>{title}</h1>
          {extra}
        </div>
        {children}
      </div>
    </>
  );
}

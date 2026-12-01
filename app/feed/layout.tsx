import type { Metadata } from "next";
import Link from "next/link";
import { Manrope } from "next/font/google";
import { getViewer, getCounts } from "@/lib/feed/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { rankLabel, initials, countryName } from "@/lib/feed/constants";
import { unstable_cache } from "next/cache";
import { LeftNav, TabBar } from "./_ui/nav";
import { NavDepth } from "./_ui/back-button";
import PullRefresh from "./_ui/pull-refresh";
import NavProgress from "./_ui/nav-progress";
import { Suspense } from "react";
import "./scf.css";

const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });

// The app area is personal/live content: keep it out of search results so the existing
// indexed pages keep their rankings untouched.
export const metadata: Metadata = {
  title: "ShipCrewFinder App",
  robots: { index: false, follow: true },
};

async function railNow() {
  try {
    const admin = createAdminClient();
    const d30 = new Date(Date.now() - 30 * 86400000).toISOString();
    const [{ data: hiring }, { data: comps }, { data: crew }] = await Promise.all([
      admin.from("feed_posts").select("rank").eq("type", "hiring").is("deleted_at", null).gt("created_at", d30).limit(500),
      admin.from("profiles").select("id, full_name, created_at").eq("user_type", "company").order("created_at", { ascending: false }).limit(2),
      admin.from("profiles").select("id, full_name, created_at").in("user_type", ["seafarer", "yacht"]).eq("visibility", "public").order("created_at", { ascending: false }).limit(3),
    ]);
    const counts: Record<string, number> = {};
    for (const h of (hiring || []) as { rank: string }[]) if (h.rank) counts[h.rank] = (counts[h.rank] || 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const ids = [...(comps || []), ...(crew || [])].map((x) => x.id as string);
    const { data: who } = ids.length ? await admin.rpc("feed_authors", { ids }) : { data: [] };
    const fresh = ((who || []) as { id: string; kind: string; name: string; rank: string | null; nationality: string | null }[]).map((a) => ({
      ...a,
      sub: a.kind === "company" ? "Company" : [rankLabel(a.rank), countryName(a.nationality)].filter(Boolean).join(" · "),
    }));
    return { top, fresh };
  } catch {
    return { top: [] as [string, number][], fresh: [] as { id: string; kind: string; name: string; sub: string }[] };
  }
}

// Side panel content is the same for everyone: build it at most once a minute.
const rail = unstable_cache(railNow, ["scf-rail"], { revalidate: 60 });

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  const [c, r] = await Promise.all([getCounts(v), rail()]);
  const nv = v ? { type: v.type, name: v.name, sub: v.type === "company" ? "Company" : rankLabel(v.rank) || "Seafarer", initials: initials(v.name) } : null;
  return (
    <div className={"scf " + manrope.variable}>
      <div className="x-app">
        <LeftNav v={nv} n={c.notifications} m={c.messages} />
        <main className="x-main">{children}</main>
        <PullRefresh />
        <Suspense fallback={null}>
          <NavProgress />
          <NavDepth />
        </Suspense>
        <aside className="x-right">
          <div className="x-box">
            <h3>{v?.type === "company" ? "Need crew fast?" : "Your next contract"}</h3>
            <p>
              {v?.type === "company"
                ? "Post what you need. It lands in the feed and matching seafarers apply in one tap."
                : "Show companies you are available. They contact you directly, 0% commission."}
            </p>
            <div style={{ padding: "0 16px 14px" }}>
              <Link className="x-btn sm" href={v ? "/feed?compose=1#compose" : "/feed/join"}>
                {v ? (v.type === "company" ? "Post a job" : "I’m available") : "Join free"}
              </Link>
            </div>
          </div>
          {r.top.length > 0 && (
            <div className="x-box">
              <h3>Hiring now</h3>
              {r.top.map(([rank, n]) => (
                <Link key={rank} className="x-trow" href={"/feed/jobs?rank=" + encodeURIComponent(rank)}>
                  <div>
                    <b>{rankLabel(rank)}</b>
                    <small>{n} open post{n > 1 ? "s" : ""}</small>
                  </div>
                </Link>
              ))}
            </div>
          )}
          {r.fresh.length > 0 && (
            <div className="x-box">
              <h3>New on ShipCrewFinder</h3>
              {r.fresh.map((a) => (
                <div key={a.id} className="x-trow">
                  <div className={"x-av sm" + (a.kind === "company" ? " n" : "")}>{initials(a.name)}</div>
                  <div>
                    <b>{a.name}</b>
                    <small>{a.sub}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p style={{ color: "var(--mu)", fontSize: 12.5, padding: "0 4px" }}>
            <Link href="/about">About</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · <Link href="/contact">Contact</Link>
          </p>
        </aside>
      </div>
      <TabBar v={nv} m={c.messages} />
    </div>
  );
}

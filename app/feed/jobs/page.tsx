import Link from "next/link";
import { getViewer, getPosts } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { ALL_RANKS, VESSEL_TYPES, rankLabel } from "@/lib/feed/constants";
import { toggleAlert } from "@/lib/actions/feed";
import Head from "../_ui/head";
import PostCard from "../_ui/post-card";
import AutoForm from "../_ui/auto-form";
import { RankSelect } from "../_ui/composer";

export const dynamic = "force-dynamic";

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ rank?: string; vessel?: string; urgent?: string; before?: string }> }) {
  const sp = await searchParams;
  const rank = sp.rank && ALL_RANKS.includes(sp.rank) ? sp.rank : "";
  const vessel = sp.vessel && VESSEL_TYPES.includes(sp.vessel) ? sp.vessel : "";
  const urgent = sp.urgent === "1";
  const v = await getViewer();
  const posts = await getPosts({ type: "hiring", rank: rank || undefined, vessel: vessel || undefined, urgent, before: sp.before, limit: 25 }, v);
  let alertOn = false;
  if (v?.type === "crew" && rank) {
    const supabase = await createClient();
    const { data } = await supabase.from("job_alerts").select("active").eq("user_id", v.id).eq("rank", rank).maybeSingle();
    alertOn = !!data?.active;
  }
  const base = "/feed/jobs";
  const qs = (extra: Record<string, string>) => {
    const q = new URLSearchParams({ ...(rank ? { rank } : {}), ...(vessel ? { vessel } : {}), ...(urgent ? { urgent: "1" } : {}), ...extra });
    return base + (q.toString() ? "?" + q.toString() : "");
  };
  const last = posts[posts.length - 1];

  return (
    <>
      <Head title="Jobs">
        <AutoForm action={base} className="x-filters">
          <RankSelect name="rank" value={rank} any="All ranks" />
          <select name="vessel" defaultValue={vessel} className="x-fsel" aria-label="Vessel type">
            <option value="">All vessel types</option>
            {VESSEL_TYPES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <div className="x-chips" style={{ gridColumn: "1/-1" }}>
            <label className="x-chip urg" style={{ position: "relative" }}>
              <input type="checkbox" name="urgent" value="1" defaultChecked={urgent} />
              Urgent only
            </label>
            {(rank || vessel || urgent) && (
              <Link className="x-chip" href={base}>
                Clear
              </Link>
            )}
          </div>
        </AutoForm>
      </Head>
      <div className="x-note" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span>
          {posts.length}
          {posts.length === 25 ? "+" : ""} job{posts.length === 1 ? "" : "s"} {rank ? "for " + rankLabel(rank) : "found"}
        </span>
        {v?.type === "crew" && rank && (
          <form action={toggleAlert}>
            <input type="hidden" name="rank" value={rank} />
            <button className={"x-btn sm " + (alertOn ? "ok" : "gd")}>{alertOn ? "Job alert on ✓" : "Email me new " + rankLabel(rank) + " jobs"}</button>
          </form>
        )}
      </div>
      {posts.length === 0 && (
        <div className="x-empty">
          <b>No jobs for this search right now</b>
          {v?.type === "crew" ? "Pick your rank above and turn on a job alert. We email you the moment one is posted." : v ? "" : "Join free and turn on a job alert for your rank."}
          {!v && (
            <>
              <br />
              <br />
              <Link className="x-btn gd" href="/feed/join/crew">Join free</Link>
            </>
          )}
        </div>
      )}
      {posts.map((p) => (
        <PostCard key={p.id} p={p} v={v} back={qs({})} />
      ))}
      {posts.length === 25 && last && (
        <Link className="x-more" href={qs({ before: last.created_at })}>
          Show older jobs
        </Link>
      )}
    </>
  );
}

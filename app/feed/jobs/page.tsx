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
      <div className="x-intro">
        <b>{v?.type === "company" ? "Your job posts" : "Open positions from shipping and yacht companies"}</b>
        <span>
          {v?.type === "company"
            ? "Post a job and it shows here and on Home straight away. Seafarers apply in one tap and you get their profile."
            : "Tap Apply now and your profile goes straight to the company. No agency, no fee."}
        </span>
        {v?.type === "company" && (
          <Link className="x-btn sm gd" href="/feed?compose=1#compose" style={{ marginTop: 10, alignSelf: "flex-start" }}>
            Post a job
          </Link>
        )}
      </div>
      {posts.length > 0 && (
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
      )}
      {posts.length === 0 && (
        <>
          <div className="x-empty" style={{ paddingBottom: 8 }}>
            <b>{rank || vessel || urgent ? "No jobs for this search right now" : "No open jobs right now"}</b>
            New jobs appear here the moment a company posts them.
          </div>
          {v?.type === "company" ? (
            <>
              <Link className="x-ask" href="/feed?compose=1#compose">
                <span className="x-askic">{"+"}</span>
                <div><b>Post the first job</b><small>Free. Seafarers see it here and on Home.</small></div>
                <span className="x-askb">Post</span>
              </Link>
              <Link className="x-ask x-ask2" href="/feed/crew">
                <span className="x-askic">{"⌕"}</span>
                <div><b>Find crew now</b><small>Search seafarers by rank and nationality.</small></div>
                <span className="x-askb">Search</span>
              </Link>
            </>
          ) : v ? (
            <>
              {rank ? (
                <form action={toggleAlert} className="x-ask" style={{ cursor: "default" }}>
                  <input type="hidden" name="rank" value={rank} />
                  <span className="x-askic">{"✉"}</span>
                  <div><b>{alertOn ? "Job alert is on" : "Get an email when one is posted"}</b><small>{rankLabel(rank)} jobs, straight to your inbox.</small></div>
                  <button className="x-askb" style={{ border: 0, cursor: "pointer" }}>{alertOn ? "On ✓" : "Turn on"}</button>
                </form>
              ) : (
                <div className="x-pad" style={{ color: "var(--mu)", paddingTop: 0 }}>Pick your rank above to turn on an email alert for it.</div>
              )}
              <Link className="x-ask x-ask2" href="/feed?compose=1#compose">
                <span className="x-askic">{"✓"}</span>
                <div><b>Let companies find you</b><small>Post that you are available. Companies contact you directly.</small></div>
                <span className="x-askb">Post</span>
              </Link>
            </>
          ) : (
            <>
              <Link className="x-ask" href="/feed/join/crew">
                <span className="x-askic">{"✉"}</span>
                <div><b>Seafarer? Get job alerts</b><small>Join free and we email you jobs for your rank.</small></div>
                <span className="x-askb">Join free</span>
              </Link>
              <Link className="x-ask x-ask2" href="/feed/join/company">
                <span className="x-askic">{"+"}</span>
                <div><b>Hiring crew?</b><small>Post a free job. Seafarers apply directly.</small></div>
                <span className="x-askb">Post a job</span>
              </Link>
            </>
          )}
        </>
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

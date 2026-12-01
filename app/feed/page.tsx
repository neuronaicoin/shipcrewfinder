import Link from "next/link";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { getViewer, getPosts } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybePostOfficial } from "@/lib/feed/official";
import { syncFeed } from "@/lib/feed/sync";
import { initials, rankLabel, deptOf, flag } from "@/lib/feed/constants";
import Av from "./_ui/avatar";
import Head from "./_ui/head";
import PostCard from "./_ui/post-card";
import Composer from "./_ui/composer";
import { Ico } from "./_ui/icons";

export const dynamic = "force-dynamic";

async function statsNow() {
  try {
    const admin = createAdminClient();
    const d30 = new Date(Date.now() - 30 * 86400000).toISOString();
    const [{ count: all }, { count: m30 }] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("profiles").select("id", { count: "exact", head: true }).gt("created_at", d30),
    ]);
    return { all: all || 0, m30: m30 || 0 };
  } catch {
    return { all: 0, m30: 0 };
  }
}

const stats = unstable_cache(statsNow, ["scf-stats"], { revalidate: 300 });

export default async function AppHome({ searchParams }: { searchParams: Promise<{ tab?: string; before?: string; compose?: string }> }) {
  const sp = await searchParams;
  const v = await getViewer();
  const tab = sp.tab === "hiring" || sp.tab === "crew" || (sp.tab === "following" && v) ? sp.tab : "for";
  let followIds: string[] | undefined;
  if (tab === "following" && v) {
    const sb = await createClient();
    const { data: fl } = await sb.from("feed_follows").select("followee_id").eq("follower_id", v.id).limit(500);
    followIds = ((fl || []) as { followee_id: string }[]).map((f) => f.followee_id);
  }
  const [posts, st] = await Promise.all([
    getPosts({ type: tab === "hiring" ? "hiring" : tab === "crew" ? "available" : undefined, authorIds: followIds, before: sp.before, limit: 25 }, v),
    stats(),
  ]);
  let postsLeft: number | undefined;
  if (v && v.type === "crew") {
    const supabase = await createClient();
    const { count } = await supabase
      .from("feed_posts")
      .select("id", { count: "exact", head: true })
      .eq("author_id", v.id)
      .gt("created_at", new Date(Date.now() - 86400000).toISOString());
    postsLeft = Math.max(0, 5 - (count || 0));
  }
  after(async () => {
    try {
      await syncFeed();
      await maybePostOfficial();
    } catch {
      /* never affects the page */
    }
  });
  // Seafarers ready to join now, shown as a row of round pictures (real profiles only)
  let ready: { id: string; name: string; rank: string | null; nationality: string | null; avatar?: string | null }[] = [];
  if (tab === "for" && !sp.before) {
    const sb = await createClient();
    const { data: rs } = await sb.rpc("feed_crew_search", { p_rank: null, p_nat: null, p_vessel: null, p_now: true, p_limit: 15, p_offset: 0 });
    const ids = ((rs || []) as { id: string }[]).map((r) => r.id);
    if (ids.length) {
      const { data: au } = await sb.rpc("feed_authors", { ids });
      const byId = new Map(((au || []) as typeof ready).map((a) => [a.id, a]));
      ready = ids.map((i) => byId.get(i)).filter(Boolean) as typeof ready;
    }
  }
  const QUICK = ["MASTER", "CHIEF OFFICER", "2ND OFFICER", "CHIEF ENGINEER", "2ND ENGINEER", "3RD ENGINEER", "ETO", "BOSUN", "A/B", "CHIEF COOK"];
  const q = (t: string) => (t === "for" ? "/feed" : "/feed?tab=" + t);
  const last = posts[posts.length - 1];

  return (
    <>
      <Head title="Home">
        <nav className="x-tabs" aria-label="Feed">
          {[
            ["for", "For you"],
            ...(v ? [["following", "Following"]] : []),
            ["hiring", "Hiring"],
            ["crew", v ? "Crew" : "Available crew"],
          ].map(([k, l]) => (
            <Link key={k} className={"x-tab" + (tab === k ? " on" : "")} href={q(k)}>
              <span>{l}</span>
            </Link>
          ))}
        </nav>
      </Head>
      {st.all > 0 && (
        <div className="x-stats">
          <span>
            <b>{st.all.toLocaleString("en-US")}</b> members
          </span>
          {st.m30 > 0 && (
            <span className="up">
              <b>+{st.m30}</b> joined in 30 days
            </span>
          )}
        </div>
      )}
      {tab === "crew" && (
        <div className="x-intro">
          <b>Seafarers ready to join</b>
          <span>Crew who posted that they are looking for work. Tap a post to see the profile.</span>
        </div>
      )}
      {tab === "hiring" && (
        <div className="x-intro">
          <b>Companies hiring now</b>
          <span>Job posts from shipping and yacht companies. Seafarers apply in one tap, no fee.</span>
        </div>
      )}
      {tab === "for" && (() => {
        const isC = v?.type === "company";
        const b1 = isC
          ? { t: "Find crew for your vessel", s: "Pick a rank and see who is available", href: "/feed/crew", btn: "Search", ic: Ico.crew }
          : { t: "Find your next contract", s: "Pick your rank and see who is hiring", href: "/feed/jobs", btn: "Search", ic: Ico.search2 };
        const b2 = isC
          ? { t: "Need someone urgently?", s: "Post a job free. Seafarers apply in one tap.", href: "/feed?compose=1#compose", btn: "Post a job", ic: Ico.jobs }
          : v
            ? { t: "Let companies find you", s: "Post that you are available. 0% commission.", href: "/feed?compose=1#compose", btn: "I’m available", ic: Ico.user }
            : { t: "Hiring crew?", s: "Post a free job. Verified seafarers apply directly.", href: "/feed/join/company", btn: "Post a job", ic: Ico.jobs };
        return (
          <>
            <Link className="x-ask" href={b1.href}>
              <span className="x-askic">{b1.ic}</span>
              <div>
                <b>{b1.t}</b>
                <small>{b1.s}</small>
              </div>
              <span className="x-askb">{b1.btn}</span>
            </Link>
            <Link className="x-ask x-ask2" href={b2.href}>
              <span className="x-askic">{b2.ic}</span>
              <div>
                <b>{b2.t}</b>
                <small>{b2.s}</small>
              </div>
              <span className="x-askb">{b2.btn}</span>
            </Link>
          </>
        );
      })()}
      {tab === "for" && ready.length > 0 && (
        <section className="x-strip" aria-label="Ready to join now">
          <h3>
            <span>🟢 Ready to join now</span>
            <Link href="/feed/crew?now=1">See all</Link>
          </h3>
          <div className="x-srow">
            {ready.map((r) => (
              <Link key={r.id} className="x-st" href={"/feed/crew/" + r.id}>
                <Av name={r.name} src={r.avatar} cls={"d-" + deptOf(r.rank)} />
                <b>{rankLabel(r.rank)}</b>
                <small>
                  {flag(r.nationality)} {r.name}
                </small>
              </Link>
            ))}
          </div>
        </section>
      )}
      {tab === "for" && (
        <>
          <div className="x-rlab">{v?.type === "company" ? "Find crew by rank" : "Jobs by rank"}</div>
          <nav className="x-rchips" aria-label="Quick rank search">
            {QUICK.map((r) => (
              <Link key={r} href={(v?.type === "company" ? "/feed/crew?rank=" : "/feed/jobs?rank=") + encodeURIComponent(r)}>
                {rankLabel(r)}
              </Link>
            ))}
          </nav>
        </>
      )}
      {v && <Composer kind={v.type} initials={initials(v.name)} rank={v.rank} autoFocus={sp.compose === "1"} postsLeft={postsLeft} />}
      {posts.length === 0 && !sp.before && (
        <div className="x-empty">
          <b>{tab === "following" ? "Nobody followed yet" : tab === "hiring" ? "No open jobs right now" : tab === "crew" ? "No availability posts yet" : "Nothing here yet"}</b>
          {tab === "following" ? "Tap a name or photo on any post and press Follow. Their posts will show here." : tab === "hiring" ? "New jobs show here the moment a company posts one." : v ? "Be the first to post." : "Join free and be the first to post."}
        </div>
      )}
      {posts.map((p) => (
        <PostCard key={p.id} p={p} v={v} back={q(tab)} />
      ))}
      {tab === "crew" && (
        <Link className="x-more" href="/feed/crew">
          See all seafarers by rank and nationality →
        </Link>
      )}
      {posts.length === 25 && last && (
        <Link className="x-more" href={(tab === "for" ? "/feed?" : "/feed?tab=" + tab + "&") + "before=" + encodeURIComponent(last.created_at)}>
          Show older posts
        </Link>
      )}
    </>
  );
}

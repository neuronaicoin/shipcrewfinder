import Link from "next/link";
import { after } from "next/server";
import { getViewer, getPosts } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybePostOfficial } from "@/lib/feed/official";
import { initials } from "@/lib/feed/constants";
import Head from "./_ui/head";
import PostCard from "./_ui/post-card";
import Composer from "./_ui/composer";
import { Ico } from "./_ui/icons";

export const dynamic = "force-dynamic";

async function stats() {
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

export default async function AppHome({ searchParams }: { searchParams: Promise<{ tab?: string; before?: string; compose?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "hiring" || sp.tab === "crew" ? sp.tab : "for";
  const v = await getViewer();
  const [posts, st] = await Promise.all([
    getPosts({ type: tab === "hiring" ? "hiring" : tab === "crew" ? "available" : undefined, before: sp.before, limit: 25 }, v),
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
      await maybePostOfficial();
    } catch {
      /* never affects the page */
    }
  });
  const q = (t: string) => (t === "for" ? "/feed" : "/feed?tab=" + t);
  const last = posts[posts.length - 1];

  return (
    <>
      <Head title="Home">
        <nav className="x-tabs" aria-label="Feed">
          {[
            ["for", "For you"],
            ["hiring", "Hiring"],
            ["crew", "Available crew"],
          ].map(([k, l]) => (
            <Link key={k} className={"x-tab" + (tab === k ? " on" : "")} href={q(k)}>
              {l}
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
      {v ? (
        <Composer kind={v.type} initials={initials(v.name)} rank={v.rank} autoFocus={sp.compose === "1"} postsLeft={postsLeft} />
      ) : (
        <div className="x-comp">
          <div className="in" style={{ alignItems: "center" }}>
            <div className="x-av">{Ico.user}</div>
            <div style={{ flex: 1, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ color: "var(--mu)" }}>Join free to post, comment and apply.</span>
              <span style={{ display: "flex", gap: 8 }}>
                <Link className="x-btn sm ln" href="/login">Log in</Link>
                <Link className="x-btn sm gd" href="/signup">Join free</Link>
              </span>
            </div>
          </div>
        </div>
      )}
      {posts.length === 0 && !sp.before && (
        <div className="x-empty">
          <b>{tab === "hiring" ? "No hiring posts yet" : tab === "crew" ? "No availability posts yet" : "Nothing here yet"}</b>
          {v ? "Be the first to post." : "Join free and be the first to post."}
        </div>
      )}
      {posts.map((p) => (
        <PostCard key={p.id} p={p} v={v} back={q(tab)} />
      ))}
      {posts.length === 25 && last && (
        <Link className="x-more" href={(tab === "for" ? "/feed?" : "/feed?tab=" + tab + "&") + "before=" + encodeURIComponent(last.created_at)}>
          Show older posts
        </Link>
      )}
    </>
  );
}

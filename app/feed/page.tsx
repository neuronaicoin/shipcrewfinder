import Link from "next/link";
import { unstable_cache } from "next/cache";
import { after } from "next/server";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { metadata as homeMeta } from "@/app/page";
import { HOME_FAQS, homeFaqSchema } from "@/lib/home-faqs";
import { jsonLd } from "@/lib/seo";
import { getViewer, getPosts } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybePostOfficial } from "@/lib/feed/official";
import { syncFeed } from "@/lib/feed/sync";
import { initials, rankLabel, deptOf, flag, countryName, availabilityLabel, ALL_RANKS, COUNTRY_LIST, VESSEL_TYPES } from "@/lib/feed/constants";
import AutoForm from "./_ui/auto-form";
import { RankSelect } from "./_ui/composer";
import Av from "./_ui/avatar";
import Head from "./_ui/head";
import PostCard from "./_ui/post-card";
import Composer from "./_ui/composer";
import GuestComposer from "./_ui/guest-composer";
import { Ico } from "./_ui/icons";

export const dynamic = "force-dynamic";

async function statsNow() {
  try {
    const admin = createAdminClient();
    const d30 = new Date(Date.now() - 30 * 86400000).toISOString();
    const crewQ = () => admin.from("profiles").select("id", { count: "exact", head: true }).in("user_type", ["seafarer", "yacht"]);
    const compQ = () => admin.from("profiles").select("id", { count: "exact", head: true }).eq("user_type", "company");
    const [{ count: crew }, { count: crew30 }, { count: comp }, { count: comp30 }] = await Promise.all([crewQ(), crewQ().gt("created_at", d30), compQ(), compQ().gt("created_at", d30)]);
    return { crew: crew || 0, crew30: crew30 || 0, comp: comp || 0, comp30: comp30 || 0 };
  } catch {
    return { crew: 0, crew30: 0, comp: 0, comp30: 0 };
  }
}

const stats = unstable_cache(statsNow, ["scf-stats2"], { revalidate: 300 });

// At shipcrewfinder.com/ this page is the homepage: same title, description, canonical and FAQ
// as before, indexable. Opened as /feed it is the same screen, marked noindex (canonical = /).
export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const alt = h.get("x-scf-meta");
  if (alt === "deck") return { ...(await import("@/app/deck/page")).metadata, robots: { index: true, follow: true } };
  if (alt === "messroom") return { ...(await import("@/app/messroom/page")).metadata, robots: { index: true, follow: true } };
  const pub = h.get("x-scf-home") === "1";
  if (pub) return { ...homeMeta, robots: { index: true, follow: true } };
  return { ...homeMeta, robots: { index: false, follow: true } };
}

type SP = { tab?: string; before?: string; compose?: string; urgent?: string; kind?: string; rank?: string; nat?: string; vessel?: string; now?: string; page?: string };
type Mini = { id: string; name: string; rank: string | null; nationality: string | null; avatar?: string | null };

async function withAuthors<T extends { id: string }>(rows: T[]): Promise<(T & { a?: Mini })[]> {
  if (!rows.length) return [];
  const sb = await createClient();
  const { data: au } = await sb.rpc("feed_authors", { ids: rows.map((r) => r.id) });
  const byId = new Map(((au || []) as Mini[]).map((x) => [x.id, x]));
  return rows.map((r) => ({ ...r, a: byId.get(r.id) }));
}

export default async function AppHome({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const v = await getViewer();
  const tab = sp.tab === "hiring" || sp.tab === "crew" || (sp.tab === "following" && v) ? (sp.tab as string) : "for";
  const urgent = tab === "hiring" && sp.urgent === "1";
  const kind = sp.kind === "seafarer" || sp.kind === "yacht" ? sp.kind : "";
  const rank = sp.rank && ALL_RANKS.includes(sp.rank) ? sp.rank : "";
  const nat = sp.nat && COUNTRY_LIST.some((c) => c.code === sp.nat) ? sp.nat : "";
  const vessel = sp.vessel && VESSEL_TYPES.includes(sp.vessel) ? sp.vessel : "";
  const nowOnly = sp.now === "1";
  const page = Math.max(0, Math.min(50, parseInt(sp.page || "0", 10) || 0));
  const sb = await createClient();

  const followIdsP =
    tab === "following" && v
      ? sb.from("feed_follows").select("followee_id").eq("follower_id", v.id).limit(500).then(({ data }) => ((data || []) as { followee_id: string }[]).map((f) => f.followee_id))
      : Promise.resolve(undefined);
  const postsP = tab === "crew" ? Promise.resolve([]) : followIdsP.then((ids) => getPosts({ type: tab === "hiring" ? "hiring" : undefined, urgent, authorIds: ids, before: sp.before, limit: 25 }, v));
  const leftP =
    v && v.type === "crew"
      ? sb.from("feed_posts").select("id", { count: "exact", head: true }).eq("author_id", v.id).gt("created_at", new Date(Date.now() - 86400000).toISOString()).then(({ count }) => Math.max(0, 5 - (count || 0)))
      : Promise.resolve(undefined);
  // Seafarers ready to join now (round pictures)
  const readyP =
    (tab === "for" || tab === "crew") && !sp.before && page === 0
      ? sb.rpc("feed_crew_search", { p_rank: null, p_nat: null, p_vessel: null, p_now: true, p_limit: 15, p_offset: 0 }).then(({ data }) => withAuthors((data || []) as { id: string }[]))
      : Promise.resolve([]);
  // Crew directory with filters (the "Crew" tab)
  type Row = { id: string; rank: string; nationality: string | null; years: number | null; availability: string | null; vessel: string | null; kind: string };
  const crewP =
    tab === "crew"
      ? sb
          .rpc("feed_crew_search", { p_rank: rank || null, p_nat: nat || null, p_vessel: vessel || null, p_now: nowOnly, p_limit: 30, p_offset: page * 30, p_kind: kind || null })
          .then(({ data }) => withAuthors((data || []) as Row[]))
      : Promise.resolve([] as (Row & { a?: Mini })[]);
  const [posts, st, postsLeft, ready, crew] = await Promise.all([postsP, stats(), leftP, readyP, crewP]);

  after(async () => {
    try {
      await syncFeed();
      await maybePostOfficial();
    } catch {
      /* never affects the page */
    }
  });
  const q = (t: string) => (t === "for" ? "/" : "/feed?tab=" + t);
  const crewQ = (p: number) => {
    const u = new URLSearchParams({ tab: "crew", ...(kind ? { kind } : {}), ...(rank ? { rank } : {}), ...(nat ? { nat } : {}), ...(vessel ? { vessel } : {}), ...(nowOnly ? { now: "1" } : {}), ...(p ? { page: String(p) } : {}) });
    return "/feed?" + u.toString();
  };
  const last = posts[posts.length - 1];
  const isC = v?.type === "company";

  return (
    <>
      <Head title="Home">
        <nav className="x-tabs" aria-label="Feed">
          {[
            ["for", "For you"],
            ...(v ? [["following", "Following"]] : []),
            ["hiring", "Hiring"],
            ["crew", v ? "Crew" : "Find crew"],
          ].map(([k, l]) => (
            <Link key={k} className={"x-tab" + (tab === k ? " on" : "")} href={q(k)}>
              <span>{l}</span>
            </Link>
          ))}
        </nav>
      </Head>
      {tab === "for" && !v && !sp.before && (
        // Page heading kept for search engines and screen readers, not shown on screen.
        <h1 className="x-vh">ShipCrewFinder: maritime jobs and seafarers, connected directly. No agency, 0% commission.</h1>
      )}
      {tab === "for" && st.crew > 0 && (
        <div className="x-big2">
          <Link href="/feed?tab=crew" className="x-bstat">
            <small>Seafarers</small>
            <b>{st.crew.toLocaleString("en-US")}</b>
            {st.crew30 > 0 && <em>+{st.crew30} joined in 30 days</em>}
          </Link>
          <Link href="/companies" className="x-bstat co">
            <small>Companies</small>
            <b>{st.comp.toLocaleString("en-US")}</b>
            {st.comp30 > 0 ? <em>+{st.comp30} joined in 30 days</em> : <em className="mu">Hiring on ShipCrewFinder</em>}
          </Link>
        </div>
      )}
      {tab === "crew" && (
        <AutoForm action="/feed" className="x-filters x-cf">
          <input type="hidden" name="tab" value="crew" />
          <select name="kind" defaultValue={kind} className="x-fsel" aria-label="Ship or yacht">
            <option value="">Ship and yacht crew</option>
            <option value="seafarer">Ships</option>
            <option value="yacht">Yachts</option>
          </select>
          <RankSelect name="rank" value={rank} any="All ranks" only={kind === "yacht" ? "yacht" : kind === "seafarer" ? "ship" : undefined} />
          <select name="nat" defaultValue={nat} className="x-fsel" aria-label="Nationality">
            <option value="">All nationalities</option>
            {COUNTRY_LIST.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="vessel" defaultValue={vessel} className="x-fsel" aria-label="Vessel type">
            <option value="">All vessel types</option>
            {VESSEL_TYPES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <div className="x-chips" style={{ gridColumn: "1/-1" }}>
            <label className="x-chip urg" style={{ position: "relative" }}>
              <input type="checkbox" name="now" value="1" defaultChecked={nowOnly} />
              Available now
            </label>
            {(kind || rank || nat || vessel || nowOnly) && (
              <Link className="x-chip" href="/feed?tab=crew">
                Clear
              </Link>
            )}
          </div>
        </AutoForm>
      )}
      {tab === "hiring" && (
        <>
          <nav className="x-sub" aria-label="Job type">
            <Link href="/feed?tab=hiring" className={!urgent ? "on" : ""}>
              All jobs
            </Link>
            <Link href="/feed?tab=hiring&urgent=1" className={"urg" + (urgent ? " on" : "")}>
              🔴 Urgent
            </Link>
          </nav>
          <div className="x-intro">
            <b>{urgent ? "Urgent: joining soon" : "Companies hiring now"}</b>
            <span>{urgent ? "Companies marked these jobs urgent. Apply fast." : "Job posts from shipping and yacht companies. Seafarers apply in one tap, no fee."}</span>
          </div>
        </>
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
      {(tab === "for" || tab === "crew") && ready.length > 0 && (
        <section className="x-strip" aria-label="Ready to join now">
          <h3>
            <span>🟢 Ready to join now</span>
            <Link href="/feed?tab=crew&now=1">See all</Link>
          </h3>
          <div className="x-srow">
            {ready.map((r) =>
              r.a ? (
                <Link key={r.id} className="x-st" href={"/feed/crew/" + r.id}>
                  <Av name={r.a.name} src={r.a.avatar} cls={"d-" + deptOf(r.a.rank)} />
                  <b>{rankLabel(r.a.rank)}</b>
                  <small>
                    {flag(r.a.nationality)} {r.a.name}
                  </small>
                </Link>
              ) : null,
            )}
          </div>
        </section>
      )}
      {tab === "for" && (
        <div className="x-rpick">
          <div className="x-rlab">{isC ? "Find crew by rank" : "Find jobs by rank"}</div>
          <AutoForm action={isC ? "/feed" : "/feed/jobs"} className="x-rsel">
            {isC && <input type="hidden" name="tab" value="crew" />}
            {isC && <input type="hidden" name="kind" value="seafarer" />}
            <RankSelect name="rank" any="🚢 Ships: choose rank" only="ship" />
          </AutoForm>
          <AutoForm action={isC ? "/feed" : "/feed/jobs"} className="x-rsel">
            {isC && <input type="hidden" name="tab" value="crew" />}
            {isC && <input type="hidden" name="kind" value="yacht" />}
            <RankSelect name="rank" any="🛥️ Yachts: choose position" only="yacht" />
          </AutoForm>
        </div>
      )}
      {!v && tab === "for" && <GuestComposer autoFocus={sp.compose === "1"} />}
      {v && tab !== "crew" && <Composer kind={v.type} initials={initials(v.name)} rank={v.rank} autoFocus={sp.compose === "1"} postsLeft={v.admin ? undefined : postsLeft} admin={v.admin} />}
      {tab === "crew" && (
        <div className="x-list">
          {crew.length === 0 && (
            <div className="x-empty">
              <b>No seafarers match this search</b>
              {vessel ? "Few seafarers have added their vessel type yet. Try without it." : "Try another rank or remove a filter."}
            </div>
          )}
          {crew.map((r) => (
            <Link key={r.id} className="x-item" href={"/feed/crew/" + r.id}>
              <Av name={r.a?.name || rankLabel(r.rank)} src={r.a?.avatar} cls={"d-" + deptOf(r.rank)} />
              <div className="bd">
                <b>
                  {r.a?.name ? r.a.name + " " : ""}
                  <span className="x-rk">{rankLabel(r.rank)}</span>
                </b>
                <small>
                  {[flag(r.nationality) + " " + countryName(r.nationality), r.years != null ? r.years + (r.years === 1 ? " year" : " years") + " at sea" : "", r.vessel || ""].filter((x) => x.trim()).join(" · ")}
                </small>
              </div>
              <span className={"x-tag " + (r.availability === "immediate" ? "ok" : "bl")}>{availabilityLabel(r.availability)}</span>
            </Link>
          ))}
          {(page > 0 || crew.length === 30) && (
            <div style={{ display: "flex", justifyContent: "space-between", padding: 16 }}>
              {page > 0 ? <Link className="x-btn sm ln" href={crewQ(page - 1)}>Previous</Link> : <span />}
              {crew.length === 30 ? <Link className="x-btn sm ln" href={crewQ(page + 1)}>Next</Link> : <span />}
            </div>
          )}
        </div>
      )}
      {tab !== "crew" && posts.length === 0 && !sp.before && (
        <div className="x-empty">
          <b>{tab === "following" ? "Nobody followed yet" : tab === "hiring" ? (urgent ? "No urgent jobs right now" : "No open jobs right now") : tab === "crew" ? "No availability posts yet" : "Nothing here yet"}</b>
          {tab === "following" ? "Tap a name or photo on any post and press Follow. Their posts will show here." : tab === "hiring" ? "New jobs show here the moment a company posts one." : v ? "Be the first to post." : "Join free and be the first to post."}
        </div>
      )}
      {posts.map((p) => (
        <PostCard key={p.id} p={p} v={v} back={q(tab)} />
      ))}
      {posts.length === 25 && last && (
        <Link className="x-more" href={(tab === "for" ? "/feed?" : "/feed?tab=" + tab + (urgent ? "&urgent=1" : "") + "&") + "before=" + encodeURIComponent(last.created_at)}>
          Show older posts
        </Link>
      )}
      {tab === "for" && !sp.before && (
        <section className="x-faq" id="faq" aria-label="Questions">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(homeFaqSchema) }} />
          <h2>Questions</h2>
          {HOME_FAQS.map(([q2, a2]) => (
            <details key={q2}>
              <summary>{q2}</summary>
              <p>{a2}</p>
            </details>
          ))}
        </section>
      )}
    </>
  );
}

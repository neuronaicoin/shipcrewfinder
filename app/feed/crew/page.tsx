import Link from "next/link";
import { getViewer } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { ALL_RANKS, COUNTRY_LIST, rankLabel, countryName, availabilityLabel, initials } from "@/lib/feed/constants";
import { getPlanAccess } from "@/lib/plan-access";
import Head from "../_ui/head";
import AutoForm from "../_ui/auto-form";
import { RankSelect } from "../_ui/composer";

export const dynamic = "force-dynamic";

type Row = { id: string; name: string | null; rank: string; nationality: string | null; years: number | null; availability: string | null; vessel: string | null };

export default async function CrewPage({ searchParams }: { searchParams: Promise<{ rank?: string; nat?: string; now?: string; page?: string }> }) {
  const sp = await searchParams;
  const rank = sp.rank && ALL_RANKS.includes(sp.rank) ? sp.rank : "";
  const nat = sp.nat && COUNTRY_LIST.some((c) => c.code === sp.nat) ? sp.nat : "";
  const now = sp.now === "1";
  const page = Math.max(0, Math.min(50, parseInt(sp.page || "0", 10) || 0));
  const v = await getViewer();
  const supabase = await createClient();
  const { data } = await supabase.rpc("feed_crew_search", {
    p_rank: rank || null, p_nat: nat || null, p_vessel: null, p_now: now, p_limit: 30, p_offset: page * 30,
  });
  const rows = (data || []) as Row[];
  const isC = v?.type === "company";
  const access = isC ? getPlanAccess(v!.plan as never) : null;
  const q = (p: number) => {
    const u = new URLSearchParams({ ...(rank ? { rank } : {}), ...(nat ? { nat } : {}), ...(now ? { now: "1" } : {}), ...(p ? { page: String(p) } : {}) });
    return "/feed/crew" + (u.toString() ? "?" + u.toString() : "");
  };

  return (
    <>
      <Head title="Find crew">
        <AutoForm action="/feed/crew" className="x-filters">
          <RankSelect name="rank" value={rank} any="All ranks" />
          <select name="nat" defaultValue={nat} className="x-fsel" aria-label="Nationality">
            <option value="">All nationalities</option>
            {COUNTRY_LIST.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="x-chips" style={{ gridColumn: "1/-1" }}>
            <label className="x-chip urg" style={{ position: "relative" }}>
              <input type="checkbox" name="now" value="1" defaultChecked={now} />
              Available now
            </label>
            {(rank || nat || now) && (
              <Link className="x-chip" href="/feed/crew">
                Clear
              </Link>
            )}
          </div>
        </AutoForm>
      </Head>
      {!isC && (
        <div className="x-note gd">
          Companies use this page to find crew. {v ? "Names and contact details are visible to verified companies only." : <>Hiring? <Link href="/feed/join/company" style={{ textDecoration: "underline", fontWeight: 800 }}>Join as a company</Link>.</>}
        </div>
      )}
      {isC && access && !access.canSearchCrew && (
        <div className="x-note gd">
          Opening full crew profiles is part of the Pro and Fleet plans. <Link href="/feed/me#plan" style={{ textDecoration: "underline", fontWeight: 800 }}>Request a plan</Link>
        </div>
      )}
      {isC && access?.canSearchCrew && access.cvViewLimit !== null && <div className="x-note">Your plan includes {access.cvViewLimit} full profile views a month. Re-opening a profile you already opened this month is free.</div>}
      <div className="x-list">
        {rows.length === 0 && (
          <div className="x-empty">
            <b>No seafarers match this search</b>Try another rank or remove a filter.
          </div>
        )}
        {rows.map((r) => (
          <Link key={r.id} className="x-item" href={"/feed/crew/" + r.id}>
            <div className="x-av">{r.name ? initials(r.name) : initials(rankLabel(r.rank))}</div>
            <div className="bd">
              <b>
                {r.name ? r.name + " · " : ""}
                {rankLabel(r.rank)}
              </b>
              <small>{[countryName(r.nationality), r.years != null ? r.years + (r.years === 1 ? " year" : " years") + " at sea" : "", r.vessel && r.vessel !== "Yacht" ? r.vessel : ""].filter(Boolean).join(" · ")}</small>
            </div>
            <span className={"x-tag " + (r.availability === "immediate" ? "ok" : "bl")}>{availabilityLabel(r.availability)}</span>
          </Link>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", padding: 16 }}>
        {page > 0 ? <Link className="x-btn sm ln" href={q(page - 1)}>Previous</Link> : <span />}
        {rows.length === 30 ? <Link className="x-btn sm ln" href={q(page + 1)}>Next</Link> : <span />}
      </div>
    </>
  );
}

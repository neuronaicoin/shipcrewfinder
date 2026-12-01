import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { notFound, redirect } from "next/navigation";
import { getViewer, getProfile, getPosts } from "@/lib/feed/data";
import ProfileHead from "../../_ui/profile-head";
import FollowButton from "../../_ui/follow-button";
import PostCard from "../../_ui/post-card";
import { createClient } from "@/lib/supabase/server";
import { openCv, type CvAccess } from "@/lib/feed/cv-access";
import { rankLabel, countryName, availabilityLabel, initials } from "@/lib/feed/constants";
import { startChat, requestPlan } from "@/lib/actions/feed";
import Head from "../../_ui/head";

export const dynamic = "force-dynamic";

type Card = { id: string; rank: string; nationality: string | null; years: number | null; availability: string | null; available_from: string | null; vessel: string | null; languages: string[] | null; english: string | null; joined: string; kind: string };

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

export default async function CrewProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const v = await getViewer();
  if (v && v.id === id) redirect("/feed/me");
  const supabase = await createClient();
  const { data: cd } = await supabase.rpc("feed_crew_card", { p_id: id });
  const c = ((cd || []) as Card[])[0];
  if (!c) {
    const other = await getProfile(id);
    if (other?.kind === "company") redirect("/feed/c/" + id);
    notFound();
  }
  const [pf, posts] = await Promise.all([getProfile(id), getPosts({ authorId: id, limit: 10 }, v)]);

  let access: CvAccess | null = null;
  let full: { name: string; email: string | null; phone: string | null; cv: string | null; lastVessel: string | null; lastCompany: string | null; docs: [string, string | null][] } | null = null;
  if (v?.type === "company") {
    const { data: prof } = await createAdminClient().from("profiles").select("full_name, email, phone, passport_expiry, seaman_book_expiry, stcw_expiry, medical_expiry").eq("id", id).maybeSingle();
    access = await openCv(v.id, id, (prof?.email as string) || null, (prof?.full_name as string) || null);
    if (access.state === "open" && prof) {
      const table = c.kind === "yacht" ? "yacht_details" : "seafarer_details";
      const { data: det } = await createAdminClient().from(table).select("*").eq("id", id).maybeSingle();
      const d = (det || {}) as Record<string, unknown>;
      full = {
        name: (prof.full_name as string) || "Seafarer",
        email: (prof.email as string) || null,
        phone: (prof.phone as string) || null,
        cv: (d.cv_url as string) || null,
        lastVessel: [d.last_vessel_type, d.last_vessel_name || d.last_yacht_name].filter(Boolean).join(" · ") || null,
        lastCompany: (d.last_company as string) || null,
        docs: [
          ["Passport", prof.passport_expiry as string | null],
          ["Seaman's book", prof.seaman_book_expiry as string | null],
          ["STCW", prof.stcw_expiry as string | null],
          ["Medical", prof.medical_expiry as string | null],
        ],
      };
    }
  }
  const title = rankLabel(c.rank);
  const avail = availabilityLabel(c.availability);

  return (
    <>
      <Head title="Crew profile" back={v?.type === "company" ? "/feed/crew" : "/feed"} />
      {pf ? (
        <ProfileHead p={pf} name={full ? full.name : pf.name} sub={[title, c.nationality ? countryName(c.nationality) : ""].filter(Boolean).join(" · ")}>
          <FollowButton id={id} initial={pf.i_follow} followers={pf.followers} logged={!!v} />
        </ProfileHead>
      ) : null}
      <div className="x-pad" style={{ paddingTop: 4 }}>
        <div style={{ marginTop: 12 }}>
          <span className={"x-tag " + (c.availability === "immediate" ? "ok" : "bl")}>{avail}</span>
          {c.available_from && <span className="x-tag bl">From {fmt(c.available_from)}</span>}
        </div>
      </div>
      <div className="x-kv">
        <div>
          <small>Experience</small>
          <b>{c.years != null ? c.years + (c.years === 1 ? " year" : " years") : "—"}</b>
        </div>
        <div>
          <small>Vessel type</small>
          <b style={{ fontSize: 16 }}>{c.vessel || (c.kind === "yacht" ? "Yacht" : "—")}</b>
        </div>
        <div>
          <small>Languages</small>
          <b style={{ fontSize: 16 }}>{c.languages && c.languages.length ? c.languages.slice(0, 4).map((l) => l.toUpperCase()).join(", ") : "—"}</b>
        </div>
        <div>
          <small>Member since</small>
          <b style={{ fontSize: 16 }}>{c.joined ? new Date(c.joined).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : "—"}</b>
        </div>
      </div>

      {full && (
        <>
          <div className="x-sec">Contact</div>
          <div className="x-list">
            {full.phone && (
              <a className="x-item" href={"tel:" + full.phone.replace(/[^\d+]/g, "")}>
                <div className="bd">
                  <b>{full.phone}</b>
                  <small>Phone / WhatsApp</small>
                </div>
              </a>
            )}
            {full.email && (
              <a className="x-item" href={"mailto:" + full.email}>
                <div className="bd">
                  <b style={{ overflowWrap: "anywhere" }}>{full.email}</b>
                  <small>Email</small>
                </div>
              </a>
            )}
          </div>
          {(full.lastVessel || full.lastCompany) && (
            <>
              <div className="x-sec">Last service</div>
              <p className="x-pad" style={{ margin: 0, paddingTop: 0 }}>{[full.lastVessel, full.lastCompany].filter(Boolean).join(" · ")}</p>
            </>
          )}
          {full.docs.some((d) => d[1]) && (
            <>
              <div className="x-sec">Documents</div>
              <div className="x-list">
                {full.docs.filter((d) => d[1]).map(([n, e]) => (
                  <div key={n} className="x-item">
                    <div className="bd">
                      <b>{n}</b>
                      <small>Expires {fmt(e)}</small>
                    </div>
                    <span className={"x-tag " + (new Date(e as string) > new Date() ? "ok" : "red")}>{new Date(e as string) > new Date() ? "Valid" : "Expired"}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="x-pad" style={{ display: "grid", gap: 10 }}>
            <form action={startChat}>
              <input type="hidden" name="to" value={id} />
              <button className="x-btn gd w">Message</button>
            </form>
            {full.cv && (
              <a className="x-btn ln w" href={full.cv} target="_blank" rel="noopener noreferrer">
                Open CV (PDF)
              </a>
            )}
            {access && access.state === "open" && access.limit !== null && (
              <p style={{ color: "var(--mu)", fontSize: 13, margin: 0 }}>
                Full profiles opened this month: {access.used}/{access.limit}
              </p>
            )}
          </div>
        </>
      )}

      {access && access.state !== "open" && (
        <div className="x-pad" id="plan">
          <div className="x-note gd" style={{ margin: 0 }}>
            {access.state === "noplan" ? (
              <>
                <b>Full crew profiles are part of the Pro and Fleet plans.</b>
                <br />
                Name, contact details and CV open with a plan. Pro includes 100 profiles a month, Fleet is unlimited.
              </>
            ) : access.daily ? (
              <>
                <b>Daily limit reached.</b> You can open more profiles tomorrow.
              </>
            ) : (
              <>
                <b>
                  You used all {access.limit} profile views for this month.
                </b>
                <br />
                Upgrade to Fleet for unlimited views, or wait until next month.
              </>
            )}
          </div>
          {!("daily" in access && access.daily) && (
            <form action={requestPlan} style={{ display: "grid", gap: 10, marginTop: 12 }}>
              <input type="hidden" name="reason" value={access.state === "noplan" ? "wants crew profiles" : "monthly CV limit reached"} />
              <button className="x-btn gd w" name="plan" value={access.state === "noplan" ? "pro" : "fleet"}>
                {access.state === "noplan" ? "Request Pro plan" : "Request Fleet (unlimited)"}
              </button>
              {access.state === "noplan" && (
                <button className="x-btn ln w" name="plan" value="fleet">Request Fleet plan</button>
              )}
              <small style={{ color: "var(--mu)" }}>We email you the payment details. No card needed now.</small>
            </form>
          )}
        </div>
      )}

      {!v && (
        <div className="x-pad" style={{ display: "grid", gap: 10 }}>
          <Link className="x-btn gd w" href="/feed/join/company">Join as a company to contact</Link>
          <Link className="x-btn ln w" href="/feed/login">Log in</Link>
        </div>
      )}
      {v?.type === "crew" && (
        <div className="x-pad">
          <form action={startChat}>
            <input type="hidden" name="to" value={id} />
            <button className="x-btn ln w">Message</button>
          </form>
        </div>
      )}
      {posts.length > 0 && (
        <>
          <div className="x-sec">Posts</div>
          {posts.map((x) => (
            <PostCard key={x.id} p={x} v={v} back={"/feed/crew/" + id} />
          ))}
        </>
      )}
    </>
  );
}

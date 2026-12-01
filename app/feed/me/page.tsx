import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewer, getPosts, decorate, getProfile, type FeedPost } from "@/lib/feed/data";
import { saveBio, removeProfileImage } from "@/lib/actions/feed-profile";
import ProfileHead from "../_ui/profile-head";
import { createClient } from "@/lib/supabase/server";
import { getPlanAccess } from "@/lib/plan-access";
import { rankLabel, countryName, initials, ago, availabilityLabel, COUNTRY_LIST, VESSEL_TYPES } from "@/lib/feed/constants";
import { setAvailability, updateBasics, uploadCv, addDoc, removeDoc, toggleAlert, requestPlan } from "@/lib/actions/feed";
import { logout } from "@/lib/actions/auth";
import Head from "../_ui/head";
import OldDashboard from "@/app/dashboard/page";
import FrameLinks from "../_ui/frame-links";
import PostCard from "../_ui/post-card";
import { RankSelect } from "../_ui/composer";
import { Ico } from "../_ui/icons";

export const dynamic = "force-dynamic";

const DOC_TYPES = ["STCW Certificate", "COC / License", "GMDSS / Endorsement", "Medical Certificate", "Passport", "Seaman's Book", "Visa", "Flag State Endorsement", "Vaccination / Health", "Other"];
const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

export default async function Me({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const v = await getViewer();
  if (!v)
    return (
      <>
        <Head title="Profile" />
        <div className="x-pad">
          <h2 className="x-big">Free for seafarers. Simple for companies.</h2>
          <p style={{ color: "var(--mu)" }}>Choose your account type.</p>
          <div className="x-pick">
            <Link href="/feed/join/crew">
              {Ico.user}
              <b>I’m a seafarer</b>
              <small>Find contracts, 0% commission</small>
            </Link>
            <Link href="/feed/join/company">
              {Ico.ship}
              <b>I’m a company</b>
              <small>Find verified crew fast</small>
            </Link>
          </div>
          <p style={{ marginTop: 18, textAlign: "center" }}>
            Already a member? <Link href="/feed/login" style={{ fontWeight: 800, color: "var(--ac)" }}>Log in</Link>
          </p>
        </div>
      </>
    );

  const supabase = await createClient();
  const [myPosts, pf] = await Promise.all([getPosts({ authorId: v.id, limit: 20 }, v), getProfile(v.id)]);
  const flash =
    sp.saved ? "Saved." :
    sp.cv === "ok" ? "CV uploaded." : sp.cv === "type" ? "Please upload a PDF file." : sp.cv === "big" ? "The file is larger than 5 MB." : sp.cv === "failed" ? "Upload failed. Please try again." : sp.cv === "empty" ? "Choose a PDF first." :
    sp.doc === "ok" ? "Document saved. We remind you before it expires." : sp.doc === "date" ? "Add the expiry date." :
    sp.requested ? "Request sent. We will email you the payment details shortly." :
    sp.bio === "links" ? "Links and email addresses can't go in your bio." : "";

  // Short bio + picture controls, shared by both account types
  const BioForm = ({ ph }: { ph: string }) => (
    <details className="x-det" open={!pf?.bio}>
      <summary className="x-sec">{pf?.bio ? "Edit bio" : "Add a short bio"} <small>Shown on your profile</small></summary>
      <form action={saveBio} className="x-form">
        <textarea name="bio" defaultValue={pf?.bio || ""} maxLength={300} rows={3} placeholder={ph} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="x-btn gd">Save bio</button>
          {pf?.avatar && (
            <button className="x-btn sm ln" formAction={removeProfileImage} name="kind" value="avatar" formNoValidate>
              Remove photo
            </button>
          )}
          {pf?.banner && (
            <button className="x-btn sm ln" formAction={removeProfileImage} name="kind" value="banner" formNoValidate>
              Remove cover
            </button>
          )}
        </div>
      </form>
    </details>
  );
  const Tool = ({ h, e, t, s: sub }: { h: string; e: string; t: string; s: string }) => (
    <Link className="x-erow" href={h}>
      <span className="x-eic" aria-hidden>{e}</span>
      <span className="x-ebd">
        <b>{t}</b>
        <small>{sub}</small>
      </span>
      <span className="x-ech" aria-hidden>›</span>
    </Link>
  );

  // ───────────── Company ─────────────
  if (v.type === "company") {
    const access = getPlanAccess(v.plan as never);
    const month = new Date().toISOString().slice(0, 7);
    const [{ data: cd }, { count: used }] = await Promise.all([
      supabase.from("company_details").select("company_name, description, headquarters_country").eq("id", v.id).maybeSingle(),
      supabase.from("company_profile_views").select("id", { count: "exact", head: true }).eq("company_id", v.id).eq("month_key", month),
    ]);
    const jobs = myPosts.filter((p) => p.type === "hiring");
    const planLabel = v.plan === "founding" ? "Founding member" : v.plan === "pro" ? "Pro" : v.plan === "fleet" ? "Fleet" : "Free";
    return (
      <>
        <Head title="Company profile" />
        {flash && <div className="x-note gd" role="status">{flash}</div>}
        {pf && (
          <ProfileHead p={pf} name={v.name} mine>
            <Link className="x-btn sm ln" href={"/feed/c/" + v.id}>View as others</Link>
          </ProfileHead>
        )}
        <div className="x-pad" style={{ paddingBottom: 0 }}>
          <span className="x-tag">{planLabel} plan</span>
        </div>
        <BioForm ph="One or two lines: what you operate and who you hire" />
        <div className="x-kv">
          <div>
            <small>Job posts</small>
            <b>{jobs.length}</b>
          </div>
          <div>
            <small>Applicants</small>
            <b>{jobs.reduce((a, p) => a + p.apply_count, 0)}</b>
          </div>
          <div>
            <small>CV views this month</small>
            <b>{access.canSearchCrew ? (access.cvViewLimit === null ? (used || 0) + " / ∞" : (used || 0) + " / " + access.cvViewLimit) : "—"}</b>
          </div>
        </div>
        <div style={{ padding: "14px 16px 0", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="x-btn gd" href="/feed?compose=1#compose">Post a job</Link>
          <Link className="x-btn ln" href="/feed/crew">Find crew</Link>
        </div>
        <div className="x-sec">Company dashboard</div>
        {/* The full company dashboard from the old site: My Fleet, crew planning, applications, views… */}
        <div className="x-frame x-wide x-dash">
          <OldDashboard searchParams={Promise.resolve(sp as Record<string, string | undefined>)} />
        </div>
        <FrameLinks />
        <div className="x-sec" id="plan">Plan</div>
        <div className="x-pad" style={{ paddingTop: 0 }}>
          <p style={{ margin: "0 0 10px", color: "var(--mu)" }}>
            {access.canSearchCrew
              ? access.cvViewLimit === null
                ? "Unlimited full crew profiles and job posts."
                : `You can open ${access.cvViewLimit} full crew profiles a month and keep up to ${access.jobPostLimit} jobs live.`
              : "Your free account can post updates. Job posts and full crew profiles (name, contact, CV) need the Pro or Fleet plan."}
          </p>
          {v.plan !== "fleet" && (
            <form action={requestPlan} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input type="hidden" name="reason" value="from profile" />
              {!access.canSearchCrew && <button className="x-btn gd" name="plan" value="pro">Request Pro · 100 CVs/month</button>}
              <button className={"x-btn " + (access.canSearchCrew ? "gd" : "ln")} name="plan" value="fleet">Request Fleet · unlimited</button>
            </form>
          )}
        </div>
        <div className="x-sec">My job posts</div>
        {jobs.length === 0 && <p className="x-pad" style={{ margin: 0, color: "var(--mu)" }}>No job posts yet.</p>}
        {jobs.map((p) => (
          <PostCard key={p.id} p={p} v={v} back="/feed/me" />
        ))}
        {myPosts.filter((p) => p.type !== "hiring").length > 0 && (
          <>
            <div className="x-sec">Other posts</div>
            {myPosts.filter((p) => p.type !== "hiring").map((p) => (
              <PostCard key={p.id} p={p} v={v} back="/feed/me" />
            ))}
          </>
        )}
        <details className="x-det">
          <summary className="x-sec">Edit company <small>Tap to open</small></summary>
          <form action={updateBasics} className="x-form">
            <label>
              Company name
              <input name="company" defaultValue={(cd?.company_name as string) || v.name} required maxLength={120} />
            </label>
            <label>
              About
              <textarea name="about" defaultValue={(cd?.description as string) || ""} maxLength={1500} placeholder="Fleet, trading areas, why crew like working with you" />
            </label>
            <button className="x-btn gd w">Save changes</button>
          </form>
        </details>
        <div className="x-pad">
          <form action={logout}>
            <button className="x-btn red w">Log out</button>
          </form>
        </div>
      </>
    );
  }

  // ───────────── Seafarer ─────────────
  const table = v.userType === "yacht" ? "yacht_details" : "seafarer_details";
  const [{ data: prof }, { data: det }, { data: apps }, { data: saves }, { data: docs }, { data: alerts }] = await Promise.all([
    createAdminClient().from("profiles").select("full_name, phone, country").eq("id", v.id).maybeSingle(),
    createAdminClient().from(table).select("*").eq("id", v.id).maybeSingle(),
    supabase.from("feed_applications").select("post_id, created_at").eq("crew_id", v.id).order("created_at", { ascending: false }).limit(30),
    supabase.from("feed_saves").select("post_id, created_at").eq("user_id", v.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("crew_documents").select("id, doc_type, name, expiry_date").eq("user_id", v.id).order("expiry_date", { ascending: true }).limit(40),
    supabase.from("job_alerts").select("rank, active").eq("user_id", v.id),
  ]);
  const d = (det || {}) as Record<string, unknown>;
  const ids = Array.from(new Set([...((apps || []) as { post_id: string }[]).map((a) => a.post_id), ...((saves || []) as { post_id: string }[]).map((x) => x.post_id)]));
  const { data: rows } = ids.length
    ? await supabase.from("feed_posts").select("id, author_id, author_kind, type, rank, vessel_type, location, join_text, salary, available_from, urgent, category, body, like_count, comment_count, apply_count, created_at").in("id", ids)
    : { data: [] };
  const linked = await decorate((rows || []) as never, v);
  const byId = new Map<string, FeedPost>(linked.map((p) => [p.id, p]));
  const avail = (d.availability as string) || null;
  const rank = (d.rank as string) || (d.position as string) || v.rank || "";
  const hasCv = !!d.cv_url;
  const docList = (docs || []) as { id: string; doc_type: string; name: string; expiry_date: string | null }[];
  const alertOn = ((alerts || []) as { rank: string; active: boolean }[]).some((a) => a.rank === rank && a.active);
  const pc = Math.min(100, 40 + (rank ? 15 : 0) + (avail ? 15 : 0) + (hasCv ? 20 : 0) + (docList.length ? 10 : 0));
  const now = Date.now();

  return (
    <>
      <Head title="My profile" />
      {flash && <div className="x-note gd" role="status">{flash}</div>}
      {pf && (
        <ProfileHead p={pf} name={(prof?.full_name as string) || v.name} mine>
          <Link className="x-btn sm ln" href={"/feed/crew/" + v.id}>View as others</Link>
        </ProfileHead>
      )}
      <BioForm ph="e.g. Chief Officer on tankers, 8 years at sea, looking for my next contract" />
      <div className="x-pad">
        <div style={{ margin: "16px 0 6px", display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 14 }}>
          <span>Profile completion</span>
          <span>{pc}%</span>
        </div>
        <div className="x-bar">
          <i style={{ width: pc + "%" }} />
        </div>
      </div>
      <div className="x-sec">
        Availability <small>{availabilityLabel(avail)}</small>
      </div>
      <form action={setAvailability} className="x-chips" style={{ padding: "0 16px" }}>
        {[
          ["immediate", "Available now"],
          ["1-3_months", "In 1–3 months"],
          ["3+_months", "In 3+ months"],
        ].map(([k, l]) => (
          <button key={k} className={"x-chip" + (avail === k ? " on" : "")} name="value" value={k} aria-pressed={avail === k}>
            {l}
          </button>
        ))}
      </form>
      <p style={{ color: "var(--mu)", fontSize: 13, padding: "8px 16px 0", margin: 0 }}>
        Companies searching for your rank see this. To show up in the feed too, <Link href="/feed?compose=1#compose" style={{ fontWeight: 800, color: "var(--ac)" }}>post that you’re available</Link>.
      </p>

      <div className="x-sec">My seafarer tools</div>
      <div className="x-elist">
        <Tool h="/cv" e="📄" t="CV builder" s="Create a professional CV and share it with a link" />
        <Tool h="/vault" e="🗂️" t="Document Vault" s="All certificates in one place, with expiry reminders" />
        <Tool h="/seatime" e="⏱️" t="Sea Time" s="Your sea service log" />
        <Tool h="/radar" e="📡" t="Rotation Radar" s="Who is signing off soon" />
      </div>

      <div className="x-sec">
        My applications <small>{(apps || []).length}</small>
      </div>
      <div className="x-list">
        {((apps || []) as { post_id: string; created_at: string }[]).map((a) => {
          const p = byId.get(a.post_id);
          return p ? (
            <Link key={a.post_id} className="x-item" href={"/feed/post/" + a.post_id}>
              <div className="x-av n">{initials(p.author.name)}</div>
              <div className="bd">
                <b>{rankLabel(p.rank)}</b>
                <small>
                  {p.author.name} · applied {ago(a.created_at)}
                </small>
              </div>
              <span className="x-tag bl">Sent</span>
            </Link>
          ) : null;
        })}
        {(apps || []).length === 0 && <p className="x-pad" style={{ margin: 0, color: "var(--mu)" }}>No applications yet. Tap “Apply now” on any hiring post.</p>}
      </div>

      <div className="x-sec">My CV</div>
      <form action={uploadCv} className="x-list">
        <label className="x-item" style={{ cursor: "pointer" }}>
          <div className="x-av">{Ico.doc}</div>
          <div className="bd">
            <b>{hasCv ? "CV on file" : "No CV uploaded"}</b>
            <small>{hasCv ? "Companies with a plan can open it" : "PDF, max 5 MB"}</small>
          </div>
          <input type="file" name="cv" accept="application/pdf" required style={{ maxWidth: 190, fontSize: 13 }} />
        </label>
        <div style={{ padding: "8px 16px", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="x-btn sm gd">{hasCv ? "Replace CV" : "Upload CV"}</button>
          {hasCv && (
            <a className="x-btn sm ln" href={d.cv_url as string} target="_blank" rel="noopener noreferrer">
              View my CV
            </a>
          )}
        </div>
      </form>

      <div className="x-sec" id="docs">
        Documents <small>{docList.length}</small>
      </div>
      <div className="x-list">
        {docList.map((doc) => {
          const exp = doc.expiry_date ? new Date(doc.expiry_date).getTime() : null;
          const soon = exp !== null && exp - now < 60 * 86400000;
          return (
            <div key={doc.id} className="x-item">
              <div className="x-av">{Ico.doc}</div>
              <div className="bd">
                <b>{doc.name || doc.doc_type}</b>
                <small>{doc.expiry_date ? "Expires " + fmt(doc.expiry_date) : "No expiry"}</small>
              </div>
              {exp !== null && <span className={"x-tag " + (exp < now ? "red" : soon ? "" : "ok")}>{exp < now ? "Expired" : soon ? "Renew soon" : "Valid"}</span>}
              <form action={removeDoc}>
                <input type="hidden" name="id" value={doc.id} />
                <button className="x-ac" aria-label="Remove document">{Ico.trash}</button>
              </form>
            </div>
          );
        })}
      </div>
      <details className="x-det">
        <summary className="x-sec" style={{ fontSize: 15, color: "var(--ac)" }}>+ Add a document</summary>
        <form action={addDoc} className="x-form">
          <div className="x-two">
            <label>
              Type
              <select name="docType" required defaultValue="">
                <option value="" disabled>Choose</option>
                {DOC_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Expiry date
              <input type="date" name="expiry" required />
            </label>
          </div>
          <label>
            Name (optional)
            <input name="name" maxLength={80} placeholder="e.g. Panama CoC, STCW Basic Safety" />
          </label>
          <button className="x-btn gd w">Save document</button>
        </form>
      </details>

      {rank && (
        <>
          <div className="x-sec">Job alerts</div>
          <form action={toggleAlert} className="x-list">
            <input type="hidden" name="rank" value={rank} />
            <div className="x-item">
              <div className="x-av">{Ico.bell}</div>
              <div className="bd">
                <b>{rankLabel(rank)}</b>
                <small>{alertOn ? "We email you when a new job is posted" : "Off"}</small>
              </div>
              <button className={"x-btn sm " + (alertOn ? "ok" : "gd")}>{alertOn ? "On" : "Turn on"}</button>
            </div>
          </form>
        </>
      )}

      {(saves || []).length > 0 && (
        <>
          <div className="x-sec">Saved posts</div>
          {((saves || []) as { post_id: string }[]).map((x) => {
            const p = byId.get(x.post_id);
            return p ? <PostCard key={x.post_id} p={p} v={v} back="/feed/me" /> : null;
          })}
        </>
      )}

      <div className="x-sec">My posts</div>
      {myPosts.length === 0 && <p className="x-pad" style={{ margin: 0, color: "var(--mu)" }}>You have not posted yet.</p>}
      {myPosts.map((p) => (
        <PostCard key={p.id} p={p} v={v} back="/feed/me" />
      ))}

      <details className="x-det">
        <summary className="x-sec">Edit profile <small>Tap to open</small></summary>
        <form action={updateBasics} className="x-form">
          <label>
            Full name
            <input name="name" defaultValue={(prof?.full_name as string) || ""} required maxLength={80} />
          </label>
          <label>
            Rank
            <RankSelect name="rank" value={rank} />
          </label>
          {v.userType !== "yacht" && (
            <label>
              Nationality
              <select name="nat" defaultValue={(d.nationality as string) || ""}>
                <option value="">Choose</option>
                {COUNTRY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {v.userType !== "yacht" && (
            <div className="x-two">
              <label>
                Vessel type
                <select name="vessel" defaultValue={(d.last_vessel_type as string) || ""}>
                  <option value="">Choose</option>
                  {VESSEL_TYPES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Years at sea
                <input name="years" type="number" min={0} max={60} inputMode="numeric" defaultValue={d.years_experience != null ? String(d.years_experience) : ""} />
              </label>
            </div>
          )}
          <label>
            Phone / WhatsApp
            <input name="phone" defaultValue={(prof?.phone as string) || ""} inputMode="tel" maxLength={40} placeholder="+90 555 123 4567" />
          </label>
          <button className="x-btn gd w">Save changes</button>
        </form>
      </details>
      <div className="x-pad">
        <form action={logout}>
          <button className="x-btn red w">Log out</button>
        </form>
      </div>
    </>
  );
}

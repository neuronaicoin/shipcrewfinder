import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { rankLabel, countryName } from "@/lib/feed/constants";

// Keeps Home current without waiting for anyone:
//  - every new seafarer (once their profile is finished) and every new company gets a welcome post from
//    the verified ShipCrewFinder account, one post per member, never twice;
//  - a job posted anywhere on ShipCrewFinder (including the classic job form) appears on Home as a hiring post.
// Cheap: a few small queries, and at most once every 20 seconds per server.
let lastRun = 0;

const mask = (full: string) => {
  const parts = (full || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  const first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
  return first + (parts.length > 1 ? " " + parts[parts.length - 1][0].toUpperCase() + "." : "");
};
const clean = (t: string) =>
  (t || "")
    .replace(/(https?:\/\/|www\.)\S+/gi, "")
    .replace(/\S+@\S+\.\S+/g, "")
    .replace(/\b(t\.me|wa\.me|bit\.ly)\/?\S*/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 1100);

export async function syncFeed(force = false): Promise<void> {
  if (!force && Date.now() - lastRun < 20000) return;
  lastRun = Date.now();
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return;
  }
  const since = new Date(Date.now() - 48 * 3600 * 1000).toISOString();

  // Welcome posts
  const { data: fresh } = await admin
    .from("profiles")
    .select("id, user_type, full_name, visibility, created_at")
    .gt("created_at", since)
    .order("created_at", { ascending: true })
    .limit(30);
  const people = (fresh || []) as { id: string; user_type: string; full_name: string | null; visibility: string | null }[];
  if (people.length) {
    const ids = people.map((p) => p.id);
    const [{ data: done }, { data: sd }, { data: cd }] = await Promise.all([
      admin.from("feed_posts").select("about_id").in("about_id", ids),
      admin.from("seafarer_details").select("id, rank, nationality").in("id", ids),
      admin.from("company_details").select("id, company_name, headquarters_country").in("id", ids),
    ]);
    const welcomed = new Set(((done || []) as { about_id: string }[]).map((d) => d.about_id));
    for (const p of people) {
      if (welcomed.has(p.id)) continue;
      let body = "";
      if (p.user_type === "company") {
        const d = ((cd || []) as { id: string; company_name: string | null; headquarters_country: string | null }[]).find((x) => x.id === p.id);
        const name = clean(d?.company_name || p.full_name || "");
        if (name.length < 2) continue;
        const where = d?.headquarters_country ? countryName(d.headquarters_country) : "";
        body = `👋 Welcome aboard, ${name}! A new company${where ? " from " + where : ""} just joined ShipCrewFinder. Seafarers, keep an eye out for their job posts.`;
      } else {
        if (p.visibility !== "public") continue; // wait until the profile is finished
        const d = ((sd || []) as { id: string; rank: string | null; nationality: string | null }[]).find((x) => x.id === p.id);
        const name = mask(p.full_name || "");
        if (!name || !d?.rank) continue;
        const where = d.nationality ? countryName(d.nationality) : "";
        body = `👋 Welcome aboard, ${name}! ${rankLabel(d.rank)}${where ? " from " + where : ""} just joined the ShipCrewFinder crew pool.`;
      }
      await admin.from("feed_posts").insert({ author_kind: "official", type: "official", category: "Welcome", body, about_id: p.id });
    }
  }

  // Jobs from the classic job form
  const { data: jobs } = await admin
    .from("jobs")
    .select("id, company_id, title, rank_required, position, vessel_type, description, location_city, location_country, salary_min, salary_max, salary_currency, contract_start_date, created_at")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(40);
  const js = (jobs || []) as Record<string, string | number | null>[];
  if (js.length) {
    const { data: have } = await admin.from("feed_posts").select("job_id").in("job_id", js.map((j) => j.id as string));
    const got = new Set(((have || []) as { job_id: string }[]).map((h) => h.job_id));
    for (const j of js) {
      if (got.has(j.id as string) || !j.company_id) continue;
      const cur = (j.salary_currency as string) || "USD";
      const sal = j.salary_min ? `${cur} ${j.salary_min}${j.salary_max && j.salary_max !== j.salary_min ? "–" + j.salary_max : ""}` : null;
      const row = {
        author_id: j.company_id,
        author_kind: "company",
        type: "hiring",
        job_id: j.id,
        rank: ((j.rank_required || j.position || j.title || "") as string).toString().slice(0, 60),
        vessel_type: (j.vessel_type as string) || null,
        location: [j.location_city, j.location_country ? countryName(j.location_country as string) : ""].filter(Boolean).join(", ") || null,
        salary: sal,
        join_text: (j.contract_start_date as string) || null,
        body: clean((j.description as string) || (j.title as string) || ""),
        created_at: j.created_at,
      };
      const { error } = await admin.from("feed_posts").insert(row);
      if (error) await admin.from("feed_posts").insert({ ...row, body: clean((j.title as string) || "") });
    }
  }
}

import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { rankLabel, countryName } from "@/lib/feed/constants";

// Verified ShipCrewFinder account posts. Runs lazily when the app is opened:
// at most one post per ~3.5 hours and at most 6 per UTC day. Only real data or accurate,
// convention-based tips — never invented news.
const TIPS = [
  "Under MLC 2006, recruitment and placement services must not charge seafarers fees for finding them a job. On ShipCrewFinder, crew never pay commission.",
  "Under MLC 2006, you have the right to see a doctor or dentist without delay in port, where practicable. Medical care on board and ashore abroad is free of charge for the seafarer.",
  "STCW medical certificates are valid for a maximum of 2 years (1 year for seafarers under 18). Add your medical to your profile and we remind you before it expires.",
  "Certificates of competency must be revalidated at intervals not exceeding 5 years under STCW. Plan the revalidation before your next contract, not during it.",
  "MLC 2006 minimum rest: at least 10 hours in any 24-hour period and 77 hours in any 7-day period. Keep your own record of hours of rest.",
  "Your seafarer employment agreement must be signed by you and the shipowner (or their representative), and you must get an original copy. Read it before you sign.",
  "Under MLC 2006, repatriation is at no cost to the seafarer, and the maximum service period on board before repatriation is less than 12 months.",
  "Before joining: passport, seaman's book, CoC, STCW certificates, medical and any visa should all be valid well beyond your contract end date.",
  "Companies: a clear post gets better applicants. Include rank, vessel type, joining date, contract length and salary range.",
  "Yacht crew: the UK MCA ENG1 medical is valid for up to 2 years. Many yachts ask for ENG1 or an MCA-accepted equivalent.",
];

export async function maybePostOfficial(): Promise<void> {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return;
  }
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const { data: last } = await admin
    .from("feed_posts").select("created_at, category").eq("author_kind", "official").order("created_at", { ascending: false }).limit(40);
  const recent = (last || []) as { created_at: string; category: string }[];
  if (recent[0] && Date.now() - new Date(recent[0].created_at).getTime() < 3.5 * 3600 * 1000) return;
  if (recent.filter((r) => new Date(r.created_at) >= dayStart).length >= 6) return;

  const lastOf = (cat: string) => recent.find((r) => r.category === cat)?.created_at;
  const since = (cat: string, fallbackH: number) => lastOf(cat) || new Date(Date.now() - fallbackH * 3600 * 1000).toISOString();

  // 1) Welcome new companies
  const { data: comps } = await admin
    .from("profiles").select("id, full_name, created_at").eq("user_type", "company").gt("created_at", since("New company", 72)).order("created_at", { ascending: true }).limit(5);
  if (comps && comps.length) {
    const { data: cd } = await admin.from("company_details").select("id, company_name, headquarters_country").in("id", comps.map((c) => c.id));
    const names = comps.map((c) => {
      const d = (cd || []).find((x) => x.id === c.id);
      return ((d?.company_name as string) || (c.full_name as string) || "").trim();
    }).filter((n) => n.length > 2);
    if (names.length) {
      const body = names.length === 1
        ? `Welcome aboard, ${names[0]}. A new company just joined ShipCrewFinder. Seafarers, keep an eye on their posts.`
        : `Welcome aboard to ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""}. New companies just joined ShipCrewFinder.`;
      await admin.from("feed_posts").insert({ author_kind: "official", type: "official", category: "New company", body });
      return;
    }
  }

  // 2) Welcome new crew (public profiles with a rank)
  const { data: crew } = await admin
    .from("profiles").select("id, full_name, created_at, visibility").in("user_type", ["seafarer", "yacht"]).eq("visibility", "public")
    .gt("created_at", since("New crew", 24)).order("created_at", { ascending: false }).limit(30);
  if (crew && crew.length) {
    const { data: sd } = await admin.from("seafarer_details").select("id, rank, nationality").in("id", crew.map((c) => c.id));
    const items = crew.map((c) => {
      const d = (sd || []).find((x) => x.id === c.id);
      const parts = ((c.full_name as string) || "").trim().split(/\s+/).filter(Boolean);
      const name = parts.length ? parts[0] + (parts.length > 1 ? " " + parts[parts.length - 1][0] + "." : "") : "";
      return name && d?.rank ? `${name} (${rankLabel(d.rank as string)}${d.nationality ? ", " + countryName(d.nationality as string) : ""})` : "";
    }).filter(Boolean);
    if (items.length) {
      const body = items.length === 1
        ? `Welcome aboard, ${items[0]}. Glad to have you in the crew pool.`
        : `Welcome aboard, ${items.slice(0, 3).join(", ")}${items.length > 3 ? ` and ${items.length - 3} more seafarers` : ""}. Glad to have you in the crew pool.`;
      await admin.from("feed_posts").insert({ author_kind: "official", type: "official", category: "New crew", body });
      return;
    }
  }

  // 3) Daily summary, once a day, only with real numbers
  if (!recent.some((r) => r.category === "Daily update" && new Date(r.created_at) >= dayStart)) {
    const d1 = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const [{ count: hiring }, { count: avail }, { count: joined }] = await Promise.all([
      admin.from("feed_posts").select("id", { count: "exact", head: true }).eq("type", "hiring").is("deleted_at", null).gt("created_at", d1),
      admin.from("feed_posts").select("id", { count: "exact", head: true }).eq("type", "available").is("deleted_at", null).gt("created_at", d1),
      admin.from("profiles").select("id", { count: "exact", head: true }).gt("created_at", d1),
    ]);
    const bits = [
      hiring ? `${hiring} new hiring post${hiring > 1 ? "s" : ""}` : "",
      avail ? `${avail} seafarer${avail > 1 ? "s" : ""} marked available` : "",
      joined ? `${joined} new member${joined > 1 ? "s" : ""}` : "",
    ].filter(Boolean);
    if (bits.length) {
      await admin.from("feed_posts").insert({
        author_kind: "official", type: "official", category: "Daily update",
        body: `Last 24 hours on ShipCrewFinder: ${bits.join(", ")}. Use Jobs to filter by your rank.`,
      });
      return;
    }
  }

  // 4) Crew tip (rotates, never repeats the last 8)
  const { data: lastTips } = await admin.from("feed_posts").select("body").eq("category", "Crew tip").order("created_at", { ascending: false }).limit(8);
  const seen = new Set(((lastTips || []) as { body: string }[]).map((t) => t.body));
  const tip = TIPS.find((t) => !seen.has(t)) || TIPS[Math.floor(Date.now() / 86400000) % TIPS.length];
  await admin.from("feed_posts").insert({ author_kind: "official", type: "official", category: "Crew tip", body: tip });
}

import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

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
    .from("feed_posts").select("created_at, category").eq("author_kind", "official").neq("category", "Welcome").order("created_at", { ascending: false }).limit(40);
  const recent = (last || []) as { created_at: string; category: string }[];
  if (recent[0] && Date.now() - new Date(recent[0].created_at).getTime() < 3.5 * 3600 * 1000) return;
  if (recent.filter((r) => new Date(r.created_at) >= dayStart).length >= 6) return;


  // New members are welcomed one by one, right away, by syncFeed().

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

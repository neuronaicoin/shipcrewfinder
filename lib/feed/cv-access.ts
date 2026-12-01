import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlanAccess } from "@/lib/plan-access";

// Same rules as /candidate/[id]: free plan = no access; Pro/Founding = 100 distinct CVs a month;
// Fleet = unlimited with a silent 50/day abuse cap. Re-opening a CV already opened this month is free.
export type CvAccess =
  | { state: "noplan"; plan: string }
  | { state: "locked"; plan: string; used: number; limit: number | null; daily?: boolean }
  | { state: "open"; plan: string; used: number; limit: number | null };

export async function openCv(companyId: string, crewId: string, crewEmail: string | null, crewName: string | null): Promise<CvAccess> {
  const supabase = await createClient();
  const [{ data: me }, { data: cd }] = await Promise.all([
    supabase.from("profiles").select("plan, full_name, is_admin").eq("id", companyId).single(),
    supabase.from("company_details").select("company_name").eq("id", companyId).maybeSingle(),
  ]);
  // The ShipCrewFinder admin account sees every profile, without limits and without notifying the seafarer.
  if (me?.is_admin) return { state: "open", plan: "admin", used: 0, limit: null };
  const plan = ((me?.plan as string) || "free") as string;
  const access = getPlanAccess(plan as never);
  const limit = access.cvViewLimit;
  if (!access.canSearchCrew) return { state: "noplan", plan };

  const monthKey = new Date().toISOString().slice(0, 7);
  const { data: existing } = await supabase
    .from("company_profile_views").select("id").eq("company_id", companyId).eq("crew_id", crewId).eq("month_key", monthKey).maybeSingle();
  const { count } = await supabase
    .from("company_profile_views").select("id", { count: "exact", head: true }).eq("company_id", companyId).eq("month_key", monthKey);
  let used = count || 0;
  if (existing) return { state: "open", plan, used, limit };

  if (plan === "fleet") {
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    const { count: today } = await supabase
      .from("company_profile_views").select("id", { count: "exact", head: true }).eq("company_id", companyId).gte("created_at", day.toISOString());
    if ((today || 0) >= 50) return { state: "locked", plan, used, limit, daily: true };
  }
  if (limit !== null && used >= limit) return { state: "locked", plan, used, limit };

  const { error } = await supabase.from("company_profile_views").insert({ company_id: companyId, crew_id: crewId, month_key: monthKey });
  if (!error) {
    used += 1;
    const label = (cd?.company_name as string) || (me?.full_name as string) || "A company";
    try {
      await supabase.from("notifications").insert({
        user_id: crewId, type: "profile_view", title: "👀 " + label + " viewed your profile",
        message: "A verified company opened your full profile on ShipCrewFinder today.", link: "/feed/notifications", read: false,
      });
      if (crewEmail) {
        const admin = createAdminClient();
        const { data: secret } = await admin.from("app_secrets").select("value").eq("key", "resend_api_key").single();
        if (secret?.value) {
          const first = (crewName || "there").split(" ")[0];
          await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${secret.value as string}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: "ShipCrewFinder <jobs@shipcrewfinder.com>", to: [crewEmail],
              subject: `👀 ${label} viewed your ShipCrewFinder profile`,
              html: `<div style="font-family:Arial,sans-serif;max-width:560px"><h2 style="color:#0d1030">⚓ Someone found you on ShipCrewFinder</h2><p>Hi ${first.replace(/</g, "")},</p><p><b>${label.replace(/</g, "")}</b> just opened your full verified profile on ShipCrewFinder, including your contact details.</p><p style="color:#888;font-size:12px">You're receiving this because a company viewed your profile on shipcrewfinder.com.</p></div>`,
              text: `${label} just viewed your ShipCrewFinder profile.`,
            }),
          });
        }
      }
    } catch { /* silent */ }
  }
  return { state: "open", plan, used, limit };
}

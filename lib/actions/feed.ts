"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getPlanAccess } from "@/lib/plan-access";
import { sendJobAlerts } from "@/lib/send-job-alerts";
import { ALL_RANKS, VESSEL_TYPES, hasContactLeak, rankLabel, countryName } from "@/lib/feed/constants";

const s = (f: FormData, k: string, max = 200) => ((f.get(k) as string) || "").trim().slice(0, max);
const RESEND = "https://api.resend.com/emails";
const FROM = "ShipCrewFinder <jobs@shipcrewfinder.com>";

async function me() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await createAdminClient().from("profiles").select("id, user_type, full_name, email, plan").eq("id", user.id).maybeSingle();
  return { supabase, user, profile };
}

async function mail(to: string, subject: string, html: string, text: string) {
  try {
    const admin = createAdminClient();
    const { data: secret } = await admin.from("app_secrets").select("value").eq("key", "resend_api_key").single();
    if (!secret?.value) return;
    await fetch(RESEND, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret.value as string}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
    });
  } catch {
    /* never block the user on email */
  }
}

export type FormState = { ok?: boolean; error?: string; at?: number };

const POST_MAX = 150;

// One photo per post. The phone already shrank it; here we only check it and store it.
async function savePostImage(f: FormDataEntryValue | null, uid: string): Promise<{ url?: string; path?: string; error?: string }> {
  if (!(f instanceof File) || !f.size) return {};
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return { error: "Please choose a JPG or PNG photo." };
  if (f.size > 2 * 1024 * 1024) return { error: "The photo is too large." };
  const admin = createAdminClient();
  const path = `${uid}/${Date.now()}.${f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await admin.storage.from("feed").upload(path, Buffer.from(await f.arrayBuffer()), { contentType: f.type });
  if (error) return { error: "Photo upload failed. Please try again." };
  return { url: admin.storage.from("feed").getPublicUrl(path).data.publicUrl, path };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// People tagged with @ (picked from the list in the form), at most 5.
function parseMentions(form: FormData, self: string): string[] {
  return Array.from(new Set(String(form.get("mentions") || "").split(",").map((x) => x.trim()).filter((x) => UUID.test(x) && x !== self))).slice(0, 5);
}
async function notifyMentions(ids: string[], fromId: string, postId: string, where: "post" | "comment") {
  if (!ids.length) return;
  const admin = createAdminClient();
  const { data: a } = await admin.rpc("feed_authors", { ids: [fromId] });
  const who = ((a || []) as { name: string }[])[0]?.name || "Someone";
  await admin.from("notifications").insert(
    ids.map((id) => ({
      user_id: id, type: "feed_mention", title: "You were tagged",
      message: `${who} tagged you in a ${where}.`, link: "/feed/post/" + postId, read: false,
    })),
  );
}

const feedPath = (url?: string | null) => url?.match(/\/feed\/(.+)$/)?.[1] || null;

// Edit your own post: text and photo. Shows "edited" on the post.
export async function editPost(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const id = s(form, "id", 60);
  const body = s(form, "body", 1200);
  const { data: post } = await supabase.from("feed_posts").select("author_id, image_url, type").eq("id", id).is("deleted_at", null).maybeSingle();
  if (!post || post.author_id !== user.id) return { error: "You can only edit your own posts." };
  if (hasContactLeak(body)) return { error: "Links and email addresses are not allowed in posts." };
  if (body.length > POST_MAX) return { error: `Keep it short: ${POST_MAX} characters at most.` };
  const pic = await savePostImage(form.get("image"), user.id);
  if (pic.error) return { error: pic.error };
  const old = post.image_url as string | null;
  const image_url = pic.url ? pic.url : form.get("removeImage") === "1" ? null : old;
  if (post.type === "update" && !body && !image_url) return { error: "Write something or add a photo." };
  const admin = createAdminClient();
  const { data: prevRow } = await admin.from("feed_posts").select("mentions").eq("id", id).maybeSingle();
  const prev = ((prevRow?.mentions as string[] | null) || []).filter((m) => body.includes("@"));
  const added = parseMentions(form, user.id).filter((m) => !prev.includes(m));
  const mentions = Array.from(new Set([...prev, ...added])).slice(0, 5);
  const { error } = await admin.from("feed_posts").update({ body, image_url, edited_at: new Date().toISOString(), mentions: mentions.length ? mentions : null }).eq("id", id).eq("author_id", user.id);
  if (!error && added.length) {
    try {
      await notifyMentions(added, user.id, id, "post");
    } catch {
      /* ignore */
    }
  }
  if (error) {
    if (pic.path) await admin.storage.from("feed").remove([pic.path]);
    return { error: "Could not save. Please try again." };
  }
  if (old && old !== image_url) {
    const op = feedPath(old);
    if (op && op.startsWith(user.id + "/")) await admin.storage.from("feed").remove([op]);
  }
  revalidatePath("/feed", "layout");
  return { ok: true, at: Date.now() };
}

// ─────────────────────────────── Posts ───────────────────────────────
export async function createPost(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await me();
  if (!user || !profile) return { error: "Please log in to post." };
  const isCompany = profile.user_type === "company";
  let type = s(form, "type", 20);
  if (!["hiring", "available", "update"].includes(type)) type = "update";
  if (isCompany && type === "available") type = "update";
  if (!isCompany && type === "hiring") type = "update";
  const body = s(form, "body", 1200);

  // Admin: post as the verified ShipCrewFinder account (gold tick). Links are allowed for official posts.
  if (form.get("official") === "1") {
    const { data: adm } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
    if (!adm?.is_admin) return { error: "Not allowed." };
    if (!body) return { error: "Write something first." };
    const { error } = await createAdminClient().from("feed_posts").insert({ author_kind: "official", type: "official", category: s(form, "category", 40) || "Update", body });
    if (error) return { error: "Could not post. Please try again." };
    revalidatePath("/feed");
    return { ok: true, at: Date.now() };
  }
  if (hasContactLeak(body)) return { error: "Links and email addresses are not allowed in posts." };
  if (body.length > POST_MAX) return { error: `Keep it short: ${POST_MAX} characters at most.` };
  const pic = await savePostImage(form.get("image"), user.id);
  if (pic.error) return { error: pic.error };

  const row: Record<string, unknown> = { author_id: user.id, author_kind: isCompany ? "company" : "crew", type, body };

  if (type === "hiring") {
    const access = getPlanAccess(((profile.plan as string) || "free") as never);
    if (!access.canPostJob) return { error: "PLAN" };
    const rank = s(form, "rank", 60);
    const vessel = s(form, "vessel", 60);
    const country = s(form, "country", 4);
    const city = s(form, "city", 80);
    const join = s(form, "join", 40);
    const salary = s(form, "salary", 60);
    if (!ALL_RANKS.includes(rank)) return { error: "Choose the rank you need." };
    if (vessel && !VESSEL_TYPES.includes(vessel)) return { error: "Choose a vessel type from the list." };
    if (!country) return { error: "Choose the country." };
    if (!join) return { error: "Add the joining date, e.g. Jan 2026 or Immediate." };
    if (hasContactLeak(city + join + salary)) return { error: "Links and email addresses are not allowed." };
    if (access.jobPostLimit !== null) {
      const { count } = await supabase.from("jobs").select("id", { count: "exact", head: true }).eq("company_id", user.id).eq("status", "active");
      if ((count || 0) >= access.jobPostLimit) return { error: "You reached your plan's active job limit. Close an old job first." };
    }
    Object.assign(row, {
      rank, vessel_type: vessel || null, location: [city, countryName(country)].filter(Boolean).join(", "),
      join_text: join, salary: salary || null, urgent: form.get("urgent") === "on",
    });
    // Also publish it as a normal job, so it shows on /jobs and reaches job-alert emails like every job today.
    const title = rankLabel(rank) + (vessel ? " — " + vessel : "");
    const sal = salary.match(/(\d[\d,.]*)/g)?.map((x) => parseInt(x.replace(/[,.]/g, ""), 10)).filter((n) => n > 0 && n < 1000000) || [];
    const { data: job } = await supabase
      .from("jobs")
      .insert({
        company_id: user.id, title, position: rank, rank_required: rank, job_type: "seafarer",
        location_country: country, location_city: city || null,
        description: (body || title) + (join ? "\n\nJoining: " + join : ""),
        salary_min: sal[0] ?? null, salary_max: sal[1] ?? sal[0] ?? null, salary_currency: "USD", status: "active",
      })
      .select("id")
      .single();
    if (job?.id) {
      const jobId = job.id as string;
      row.job_id = jobId;
      after(async () => {
        try { await sendJobAlerts(jobId); } catch { /* silent */ }
      });
    }
  }

  if (type === "available") {
    const rank = s(form, "rank", 60);
    if (!ALL_RANKS.includes(rank)) return { error: "Choose your rank." };
    const vessel = s(form, "vessel", 60);
    Object.assign(row, { rank, vessel_type: VESSEL_TYPES.includes(vessel) ? vessel : null, available_from: s(form, "from", 40) || "Now" });
  }

  if (type === "update" && !body && !pic.url) return { error: "Write something or add a photo." };
  if (pic.url) row.image_url = pic.url;

  const mentions = parseMentions(form, user.id);
  if (mentions.length) row.mentions = mentions;
  const { data: created, error } = await supabase.from("feed_posts").insert(row).select("id").single();
  if (!error && created?.id && mentions.length) {
    try {
      await notifyMentions(mentions, user.id, created.id as string, "post");
    } catch {
      /* the post is saved even if a notification fails */
    }
  }
  if (error && pic.path) await createAdminClient().storage.from("feed").remove([pic.path]);
  if (error) {
    if (/DAILY_LIMIT/.test(error.message)) return { error: "You can post up to 5 times a day. Try again tomorrow." };
    if (/no_links/.test(error.message)) return { error: "Links and email addresses are not allowed in posts." };
    return { error: "Could not post. Please try again." };
  }
  revalidatePath("/feed");
  return { ok: true, at: Date.now() };
}

export async function deletePost(form: FormData): Promise<void> {
  const { supabase, user } = await me();
  if (!user) return;
  const id = s(form, "id", 60);
  await createAdminClient().from("feed_posts").update({ deleted_at: new Date().toISOString() }).eq("id", id).eq("author_id", user.id);
  revalidatePath("/feed");
  const back = s(form, "back", 100);
  if (back.startsWith("/feed")) redirect(back);
}

export async function toggleLike(id: string): Promise<{ liked: boolean; count: number } | { error: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "login" };
  const { data: ex } = await supabase.from("feed_likes").select("post_id").eq("post_id", id).eq("user_id", user.id).maybeSingle();
  if (ex) await supabase.from("feed_likes").delete().eq("post_id", id).eq("user_id", user.id);
  else await supabase.from("feed_likes").insert({ post_id: id, user_id: user.id });
  const { data: p } = await supabase.from("feed_posts").select("like_count, author_id").eq("id", id).maybeSingle();
  if (!ex && p?.author_id && p.author_id !== user.id) {
    await supabase.from("notifications").insert({
      user_id: p.author_id, type: "feed_like", title: "Someone liked your post", message: "Your post got a new like.", link: "/feed/post/" + id, read: false,
    });
  }
  return { liked: !ex, count: (p?.like_count as number) || 0 };
}

// Repost: share someone's post to your followers' feed (tap again to undo).
export async function toggleRepost(id: string): Promise<{ reposted: boolean; count: number } | { error: string }> {
  const { supabase, user, profile } = await me();
  if (!user || !profile) return { error: "login" };
  const { data: orig } = await supabase.from("feed_posts").select("id, author_id, type, repost_count").eq("id", id).is("deleted_at", null).maybeSingle();
  if (!orig || orig.type === "repost") return { error: "Post not found" };
  const { data: ex } = await supabase.from("feed_posts").select("id").eq("author_id", user.id).eq("type", "repost").eq("repost_of", id).is("deleted_at", null).maybeSingle();
  if (ex) {
    // hiding your own row is blocked by the read policy, so the server does it (only for your own repost)
    await createAdminClient().from("feed_posts").update({ deleted_at: new Date().toISOString() }).eq("id", ex.id).eq("author_id", user.id).eq("type", "repost");
  } else {
    const { error } = await supabase.from("feed_posts").insert({
      author_id: user.id, author_kind: profile.user_type === "company" ? "company" : "crew", type: "repost", repost_of: id, body: "",
    });
    if (error) return { error: "Could not repost. Please try again." };
    if (orig.author_id && orig.author_id !== user.id) {
      try {
        const admin = createAdminClient();
        const { data: a } = await admin.rpc("feed_authors", { ids: [user.id] });
        const who = ((a || []) as { name: string }[])[0]?.name || "Someone";
        await admin.from("notifications").insert({ user_id: orig.author_id, type: "feed_repost", title: "Your post was reposted", message: `${who} reposted your post.`, link: "/feed/post/" + id, read: false });
      } catch {
        /* ignore */
      }
    }
  }
  const { data: c } = await supabase.from("feed_posts").select("repost_count").eq("id", id).maybeSingle();
  revalidatePath("/feed");
  return { reposted: !ex, count: (c?.repost_count as number) || 0 };
}

export async function toggleSave(id: string): Promise<{ saved: boolean } | { error: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "login" };
  const { data: ex } = await supabase.from("feed_saves").select("post_id").eq("post_id", id).eq("user_id", user.id).maybeSingle();
  if (ex) await supabase.from("feed_saves").delete().eq("post_id", id).eq("user_id", user.id);
  else await supabase.from("feed_saves").insert({ post_id: id, user_id: user.id });
  return { saved: !ex };
}

export async function addComment(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await me();
  if (!user || !profile) return { error: "Please log in to comment." };
  const id = s(form, "post", 60);
  const body = s(form, "body", 600);
  if (!body) return { error: "Write a comment first." };
  if (hasContactLeak(body)) return { error: "Links and email addresses are not allowed." };
  const { data: recent } = await supabase.from("feed_comments").select("created_at").eq("author_id", user.id).order("created_at", { ascending: false }).limit(1);
  if (recent?.[0] && Date.now() - new Date(recent[0].created_at as string).getTime() < 8000) return { error: "Please wait a few seconds." };
  const mentions = parseMentions(form, user.id);
  const { error } = await supabase.from("feed_comments").insert({ post_id: id, author_id: user.id, body, ...(mentions.length ? { mentions } : {}) });
  if (error) return { error: "Could not send. Please try again." };
  try {
    await notifyMentions(mentions, user.id, id, "comment");
  } catch {
    /* ignore */
  }
  const { data: p } = await supabase.from("feed_posts").select("author_id").eq("id", id).maybeSingle();
  if (p?.author_id && p.author_id !== user.id) {
    await supabase.from("notifications").insert({
      user_id: p.author_id, type: "feed_comment", title: "New comment on your post", message: body.slice(0, 90), link: "/feed/post/" + id, read: false,
    });
  }
  revalidatePath("/feed/post/" + id);
  return { ok: true, at: Date.now() };
}

export async function deleteComment(form: FormData): Promise<void> {
  const { supabase, user } = await me();
  if (!user) return;
  const id = s(form, "id", 60);
  const post = s(form, "post", 60);
  await createAdminClient().from("feed_comments").update({ deleted_at: new Date().toISOString() }).eq("id", id).eq("author_id", user.id);
  revalidatePath("/feed/post/" + post);
}

// ─────────────────────────────── Apply ───────────────────────────────
export async function applyToPost(id: string): Promise<{ ok: true } | { error: string }> {
  const { supabase, user, profile } = await me();
  if (!user || !profile) return { error: "login" };
  if (profile.user_type === "company") return { error: "Only seafarers can apply." };
  const { data: post } = await supabase.from("feed_posts").select("id, author_id, rank, type").eq("id", id).is("deleted_at", null).maybeSingle();
  if (!post || post.type !== "hiring") return { error: "This job is no longer open." };
  const { error } = await supabase.from("feed_applications").insert({ post_id: id, crew_id: user.id });
  if (error && error.code !== "23505") return { error: "Could not apply. Please try again." };
  if (!error && post.author_id) {
    const who = (profile.full_name as string) || "A seafarer";
    await supabase.from("notifications").insert({
      user_id: post.author_id, type: "job_application", title: "New application",
      message: `${who} applied for ${rankLabel(post.rank as string)}.`, link: "/feed/post/" + id, read: false,
    });
    const companyId = post.author_id as string;
    after(async () => {
      try {
        const admin = createAdminClient();
        const { data: c } = await admin.from("profiles").select("email").eq("id", companyId).single();
        if (c?.email) {
          await mail(
            c.email as string,
            `New application: ${rankLabel(post.rank as string)} — ShipCrewFinder`,
            `<div style="font-family:Arial,sans-serif;max-width:560px"><h2 style="color:#0d1030">New application</h2><p><b>${who.replace(/</g, "")}</b> applied for your <b>${rankLabel(post.rank as string)}</b> post.</p><p><a href="https://shipcrewfinder.com/feed/post/${id}">See applicants</a></p></div>`,
            `${who} applied for your ${rankLabel(post.rank as string)} post. See applicants: https://shipcrewfinder.com/feed/post/${id}`
          );
        }
      } catch { /* silent */ }
    });
  }
  revalidatePath("/feed/me");
  return { ok: true };
}

// ─────────────────────────────── Crew profile ───────────────────────────────
export async function setAvailability(form: FormData): Promise<void> {
  const { supabase, user, profile } = await me();
  if (!user || !profile || profile.user_type === "company") return;
  const value = s(form, "value", 20);
  const avail = ["immediate", "1-3_months", "3+_months"].includes(value) ? value : "immediate";
  const table = profile.user_type === "yacht" ? "yacht_details" : "seafarer_details";
  await supabase.from(table).update({ availability: avail }).eq("id", user.id);
  revalidatePath("/feed/me");
  revalidatePath("/feed");
}

export async function updateBasics(form: FormData): Promise<void> {
  const { supabase, user, profile } = await me();
  if (!user || !profile) redirect("/feed/login");
  const name = s(form, "name", 80);
  if (profile.user_type === "company") {
    const company = s(form, "company", 120);
    const about = s(form, "about", 1500);
    if (company) await supabase.from("company_details").update({ company_name: company, description: about || null }).eq("id", user.id);
  } else {
    if (name) await supabase.from("profiles").update({ full_name: name }).eq("id", user.id);
    const rank = s(form, "rank", 60);
    const nat = s(form, "nat", 4);
    const phone = s(form, "phone", 40);
    if (phone) await supabase.from("profiles").update({ phone }).eq("id", user.id);
    if (profile.user_type === "yacht") {
      if (ALL_RANKS.includes(rank)) await supabase.from("yacht_details").update({ position: rank }).eq("id", user.id);
    } else {
      const upd: Record<string, unknown> = {};
      if (ALL_RANKS.includes(rank)) upd.rank = rank;
      if (nat) upd.nationality = nat;
      const vessel = s(form, "vessel", 60);
      if (VESSEL_TYPES.includes(vessel)) upd.last_vessel_type = vessel;
      const yrs = parseInt(s(form, "years", 3), 10);
      if (!isNaN(yrs) && yrs >= 0 && yrs <= 60) upd.years_experience = yrs;
      if (Object.keys(upd).length) await supabase.from("seafarer_details").update(upd).eq("id", user.id);
    }
  }
  revalidatePath("/feed/me");
  redirect("/feed/me?saved=1");
}

export async function uploadCv(form: FormData): Promise<void> {
  const { supabase, user, profile } = await me();
  if (!user || !profile) redirect("/feed/login");
  const file = form.get("cv") as File | null;
  if (!file || file.size === 0) redirect("/feed/me?cv=empty");
  if (file.size > 5 * 1024 * 1024) redirect("/feed/me?cv=big");
  if (file.type !== "application/pdf") redirect("/feed/me?cv=type");
  const fileName = `${user.id}-${Date.now()}.pdf`;
  const { error } = await supabase.storage.from("cvs").upload(fileName, file, { upsert: true, contentType: "application/pdf" });
  if (error) redirect("/feed/me?cv=failed");
  const { data: { publicUrl } } = supabase.storage.from("cvs").getPublicUrl(fileName);
  const table = profile.user_type === "yacht" ? "yacht_details" : "seafarer_details";
  await supabase.from(table).update({ cv_url: publicUrl }).eq("id", user.id);
  revalidatePath("/feed/me");
  redirect("/feed/me?cv=ok");
}

export async function addDoc(form: FormData): Promise<void> {
  const { supabase, user } = await me();
  if (!user) redirect("/feed/login");
  const docType = s(form, "docType", 40) || "other";
  const name = s(form, "name", 80) || docType;
  const expiry = s(form, "expiry", 12);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) redirect("/feed/me?doc=date#docs");
  await supabase.from("crew_documents").insert({ user_id: user.id, doc_type: docType, name, expiry_date: expiry, source: "app" });
  revalidatePath("/feed/me");
  redirect("/feed/me?doc=ok#docs");
}

export async function removeDoc(form: FormData): Promise<void> {
  const { supabase, user } = await me();
  if (!user) return;
  await supabase.from("crew_documents").delete().eq("id", s(form, "id", 60)).eq("user_id", user.id);
  revalidatePath("/feed/me");
}

export async function toggleAlert(form: FormData): Promise<void> {
  const { supabase, user, profile } = await me();
  if (!user || !profile || profile.user_type === "company") return;
  const rank = s(form, "rank", 60);
  if (!rank) return;
  const email = (profile.email as string) || user.email;
  const { data: ex } = await supabase.from("job_alerts").select("id, active").eq("user_id", user.id).eq("rank", rank).maybeSingle();
  if (ex) await supabase.from("job_alerts").update({ active: !ex.active }).eq("id", ex.id);
  else if (email) await supabase.from("job_alerts").insert({ user_id: user.id, rank, email, active: true });
  revalidatePath("/feed/me");
  revalidatePath("/feed/jobs");
}

// ─────────────────────────────── Company plan request ───────────────────────────────
export async function requestPlan(form: FormData): Promise<void> {
  const { supabase, user, profile } = await me();
  if (!user || !profile) redirect("/feed/login");
  const plan = s(form, "plan", 10) === "fleet" ? "fleet" : "pro";
  const reason = s(form, "reason", 40);
  const { data: cd } = await supabase.from("company_details").select("company_name").eq("id", user.id).maybeSingle();
  const company = (cd?.company_name as string) || (profile.full_name as string) || "Unknown company";
  const email = (profile.email as string) || user.email || "unknown";
  const label = plan === "fleet" ? "Fleet — $499.90/month (unlimited CV views)" : "Pro — $299.90/month (100 CV views/month)";
  await mail(
    "shipcrewfinder@gmail.com",
    `💳 Plan request: ${company} — ${label}`,
    `<div style="font-family:Arial,sans-serif;max-width:560px"><h2 style="color:#0d1030">New plan request</h2><p><b>Company:</b> ${company.replace(/</g, "")}</p><p><b>Email:</b> ${email}</p><p><b>Plan:</b> ${label}</p><p><b>Why:</b> ${reason || "-"}</p><p style="color:#888;font-size:12px">Reply to send payment details to the company.</p></div>`,
    `Company: ${company}\nEmail: ${email}\nPlan: ${label}\nWhy: ${reason}`
  );
  redirect("/feed/me?requested=" + plan);
}

// ─────────────────────────────── Messages ───────────────────────────────
const orderPair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);

export async function startChat(form: FormData): Promise<void> {
  const { supabase, user } = await me();
  if (!user) redirect("/feed/login");
  const to = s(form, "to", 60);
  if (!to || to === user.id) redirect("/feed/messages");
  const { data: target } = await supabase.rpc("feed_authors", { ids: [to] });
  const t = ((target || []) as { kind: string }[])[0];
  if (!t) redirect("/feed/messages");
  const [{ data: mine }, { data: existingConv }] = await Promise.all([
    supabase.from("profiles").select("user_type").eq("id", user.id).single(),
    supabase.from("conversations").select("id").eq("p1", orderPair(user.id, to)[0]).eq("p2", orderPair(user.id, to)[1]).maybeSingle(),
  ]);
  // Companies may start a chat with a seafarer only after opening the full profile (uses a CV view), unless the seafarer applied to them.
  if (mine?.user_type === "company" && t.kind === "crew" && !existingConv) {
    const month = new Date().toISOString().slice(0, 7);
    const [{ data: viewed }, { data: applied }] = await Promise.all([
      supabase.from("company_profile_views").select("id").eq("company_id", user.id).eq("crew_id", to).eq("month_key", month).maybeSingle(),
      supabase.from("feed_applications").select("post_id, feed_posts!inner(author_id)").eq("crew_id", to).eq("feed_posts.author_id", user.id).limit(1),
    ]);
    if (!viewed && !(applied && applied.length)) redirect("/feed/crew/" + to);
  }
  const [p1, p2] = orderPair(user.id, to);
  const { data: ex } = await supabase.from("conversations").select("id").eq("p1", p1).eq("p2", p2).maybeSingle();
  let id = ex?.id as string | undefined;
  if (!id) {
    const { data: c } = await supabase.from("conversations").insert({ p1, p2 }).select("id").single();
    id = c?.id as string | undefined;
  }
  if (!id) redirect("/feed/messages?err=1");
  redirect("/feed/messages/" + id);
}

export async function sendChat(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in." };
  const conv = s(form, "conv", 60);
  const body = s(form, "body", 2000);
  if (!body) return {};
  if (hasContactLeak(body)) return { error: "For your safety, links and email addresses are blocked." };
  const { data: c } = await supabase.from("conversations").select("id, p1, p2").eq("id", conv).maybeSingle();
  if (!c || (c.p1 !== user.id && c.p2 !== user.id)) return { error: "Conversation not found." };
  const other = c.p1 === user.id ? (c.p2 as string) : (c.p1 as string);
  const { error } = await supabase.from("messages").insert({ conversation_id: conv, sender_id: user.id, body });
  if (error) return { error: "Could not send. Please try again." };
  await supabase.from("conversations").update({ last_message_at: new Date().toISOString(), last_message_preview: body.slice(0, 80) }).eq("id", conv);
  await supabase.from("notifications").insert({ user_id: other, type: "message", title: "💬 New message", message: body.slice(0, 90), link: "/feed/messages/" + conv, read: false });
  await supabase.rpc("purge_old_messages");
  revalidatePath("/feed/messages/" + conv);
  return { ok: true, at: Date.now() };
}

export async function markAllRead(): Promise<void> {
  const { supabase, user } = await me();
  if (!user) return;
  await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false).neq("type", "message");
  revalidatePath("/feed", "layout");
}

"use server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasContactLeak } from "@/lib/feed/constants";

async function me() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

// Profile photo / company logo and banner. The phone shrinks the picture before sending, so it is small.
export async function uploadProfileImage(form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "Please log in again." };
  const kind = form.get("kind") === "banner" ? "banner" : "avatar";
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a picture." };
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { error: "Please choose a JPG or PNG picture." };
  if (file.size > 3 * 1024 * 1024) return { error: "The picture is too large." };
  const admin = createAdminClient();
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${user.id}/${kind}-${Date.now()}.${ext}`;
  const { error } = await admin.storage.from("avatars").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: true });
  if (error) return { error: "Upload failed. Please try again." };
  const url = admin.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  const { data: p } = await supabase.from("profiles").select("user_type, avatar_url, banner_url").eq("id", user.id).maybeSingle();
  await admin.from("profiles").update(kind === "banner" ? { banner_url: url } : { avatar_url: url }).eq("id", user.id);
  if (kind === "avatar" && p?.user_type === "company") await admin.from("company_details").update({ company_logo_url: url }).eq("id", user.id);
  // remove the previous file from storage, so old pictures don't pile up
  const old = (kind === "banner" ? p?.banner_url : p?.avatar_url) as string | null;
  const m = old?.match(/\/avatars\/(.+)$/);
  if (m && m[1].startsWith(user.id + "/")) await admin.storage.from("avatars").remove([decodeURIComponent(m[1])]);
  revalidatePath("/feed", "layout");
  return { ok: true };
}

export async function removeProfileImage(form: FormData): Promise<void> {
  const { user } = await me();
  if (!user) return;
  const kind = form.get("kind") === "banner" ? "banner" : "avatar";
  const admin = createAdminClient();
  await admin.from("profiles").update(kind === "banner" ? { banner_url: null } : { avatar_url: null }).eq("id", user.id);
  revalidatePath("/feed", "layout");
  redirect("/feed/me?saved=1");
}

export async function saveBio(form: FormData): Promise<void> {
  const { user } = await me();
  if (!user) redirect("/feed/login");
  const bio = String(form.get("bio") || "").trim().slice(0, 300);
  if (hasContactLeak(bio)) redirect("/feed/me?bio=links");
  const admin = createAdminClient();
  await admin.from("profiles").update({ bio: bio || null }).eq("id", user.id);
  revalidatePath("/feed", "layout");
  redirect("/feed/me?saved=1");
}

export async function toggleFollow(id: string): Promise<{ following?: boolean; followers?: number; error?: string }> {
  const { supabase, user } = await me();
  if (!user) return { error: "login" };
  if (!/^[0-9a-f-]{36}$/i.test(id) || id === user.id) return { error: "bad" };
  const { data: ex } = await supabase.from("feed_follows").select("followee_id").eq("follower_id", user.id).eq("followee_id", id).maybeSingle();
  if (ex) await supabase.from("feed_follows").delete().eq("follower_id", user.id).eq("followee_id", id);
  else {
    const { error } = await supabase.from("feed_follows").insert({ follower_id: user.id, followee_id: id });
    if (error) return { error: "Could not follow. Please try again." };
    const { data: a } = await supabase.rpc("feed_authors", { ids: [user.id] });
    const who = ((a || []) as { name: string; kind: string }[])[0];
    await supabase.from("notifications").insert({
      user_id: id, type: "feed_follow", title: "New follower", message: `${who?.name || "Someone"} started following you.`,
      link: who?.kind === "company" ? "/feed/c/" + user.id : "/feed/crew/" + user.id, read: false,
    });
  }
  const { count } = await supabase.from("feed_follows").select("follower_id", { count: "exact", head: true }).eq("followee_id", id);
  return { following: !ex, followers: count || 0 };
}

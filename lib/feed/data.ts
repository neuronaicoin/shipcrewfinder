import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  type: "crew" | "company";
  userType: string;
  name: string;
  rank: string | null;
  plan: string;
  setup: boolean;
  admin?: boolean;
} | null;

export type Author = { id: string; kind: "crew" | "company" | "official"; name: string; rank: string | null; nationality: string | null; avatar?: string | null };

export type FeedPost = {
  id: string;
  author_id: string | null;
  author_kind: "crew" | "company" | "official";
  type: "hiring" | "available" | "update" | "official";
  rank: string | null;
  vessel_type: string | null;
  location: string | null;
  join_text: string | null;
  salary: string | null;
  available_from: string | null;
  urgent: boolean;
  category: string | null;
  body: string;
  like_count: number;
  comment_count: number;
  apply_count: number;
  created_at: string;
  about_id?: string | null;
  image_url?: string | null;
  mentions?: string[] | null;
  mentioned?: Author[];
  edited_at?: string | null;
  job_id?: string | null;
  author: Author;
  liked: boolean;
  saved: boolean;
  applied: boolean;
};

const POST_COLS =
  "id, author_id, author_kind, type, rank, vessel_type, location, join_text, salary, available_from, urgent, category, body, like_count, comment_count, apply_count, created_at, about_id, job_id, image_url, edited_at, mentions";

type MeRow = { user_type: string; full_name: string | null; plan: string | null; visibility: string | null; name: string | null; rank: string | null; notifications: number; messages: number; is_admin: boolean };

// One database round trip for "who am I" + unread counts (fast page loads).
const loadMe = cache(async (): Promise<{ id: string; row: MeRow } | null> => {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return null;
  const { data } = await supabase.rpc("feed_me");
  const row = ((data || []) as MeRow[])[0];
  return row ? { id: user.id, row } : null;
});

export const getViewer = cache(async (): Promise<Viewer> => {
  const m = await loadMe();
  if (!m) return null;
  const p = m.row;
  return {
    id: m.id,
    type: p.user_type === "company" ? "company" : "crew",
    userType: p.user_type,
    name: (p.user_type === "company" ? p.name : p.full_name) || p.full_name || "Member",
    rank: p.rank || null,
    plan: p.plan || "free",
    setup: p.visibility === "hidden",
    admin: !!p.is_admin,
  };
});

export async function decorate(rows: Omit<FeedPost, "author" | "liked" | "saved" | "applied">[], viewer: Viewer): Promise<FeedPost[]> {
  if (!rows.length) return [];
  const supabase = await createClient();
  const ids = Array.from(new Set([...rows.map((r) => r.author_id), ...rows.flatMap((r) => (r as { mentions?: string[] | null }).mentions || [])].filter(Boolean))) as string[];
  const postIds = rows.map((r) => r.id);
  const [authorsRes, likesRes, savesRes, appsRes] = await Promise.all([
    ids.length ? supabase.rpc("feed_authors", { ids }) : Promise.resolve({ data: [] as unknown[] }),
    viewer ? supabase.from("feed_likes").select("post_id").eq("user_id", viewer.id).in("post_id", postIds) : Promise.resolve({ data: [] }),
    viewer ? supabase.from("feed_saves").select("post_id").eq("user_id", viewer.id).in("post_id", postIds) : Promise.resolve({ data: [] }),
    viewer && viewer.type === "crew"
      ? supabase.from("feed_applications").select("post_id").eq("crew_id", viewer.id).in("post_id", postIds)
      : Promise.resolve({ data: [] }),
  ]);
  const amap = new Map<string, Author>();
  for (const a of (authorsRes.data || []) as Author[]) amap.set(a.id, a);
  const liked = new Set(((likesRes.data || []) as { post_id: string }[]).map((x) => x.post_id));
  const saved = new Set(((savesRes.data || []) as { post_id: string }[]).map((x) => x.post_id));
  const applied = new Set(((appsRes.data || []) as { post_id: string }[]).map((x) => x.post_id));
  return rows.map((r) => ({
    ...r,
    author:
      r.author_kind === "official" || !r.author_id
        ? { id: "official", kind: "official", name: "ShipCrewFinder", rank: null, nationality: null }
        : amap.get(r.author_id) || { id: r.author_id, kind: r.author_kind as "crew", name: "Member", rank: null, nationality: null },
    mentioned: ((r as { mentions?: string[] | null }).mentions || []).map((m) => amap.get(m)).filter(Boolean) as Author[],
    liked: liked.has(r.id),
    saved: saved.has(r.id),
    applied: applied.has(r.id),
  }));
}

export async function getPosts(
  opts: { type?: string; rank?: string; vessel?: string; urgent?: boolean; before?: string; authorId?: string; authorIds?: string[]; limit?: number },
  viewer: Viewer
): Promise<FeedPost[]> {
  const supabase = await createClient();
  let q = supabase.from("feed_posts").select(POST_COLS).is("deleted_at", null).order("created_at", { ascending: false }).limit(opts.limit || 25);
  if (opts.type) q = q.eq("type", opts.type);
  if (opts.rank) q = q.eq("rank", opts.rank);
  if (opts.vessel) q = q.eq("vessel_type", opts.vessel);
  if (opts.urgent) q = q.eq("urgent", true);
  if (opts.authorId) q = q.eq("author_id", opts.authorId);
  if (opts.authorIds) q = q.in("author_id", opts.authorIds.length ? opts.authorIds : ["00000000-0000-0000-0000-000000000000"]);
  if (opts.before) q = q.lt("created_at", opts.before);
  const { data } = await q;
  return decorate((data || []) as never, viewer);
}

export async function getPost(id: string, viewer: Viewer): Promise<FeedPost | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("feed_posts").select(POST_COLS).eq("id", id).is("deleted_at", null).maybeSingle();
  if (!data) return null;
  return (await decorate([data] as never, viewer))[0];
}

export const getCounts = cache(async (viewer: Viewer): Promise<{ notifications: number; messages: number }> => {
  if (!viewer) return { notifications: 0, messages: 0 };
  const m = await loadMe();
  return { notifications: m?.row.notifications || 0, messages: m?.row.messages || 0 };
});

export type Profile = {
  id: string; kind: "crew" | "company"; name: string; rank: string | null; nationality: string | null; bio: string | null;
  avatar: string | null; banner: string | null; about: string | null; country: string | null; website: string | null;
  followers: number; following: number; i_follow: boolean; hidden: boolean;
};

export async function getProfile(id: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("feed_profile", { p_id: id });
  return (((data || []) as Profile[])[0] as Profile) || null;
}

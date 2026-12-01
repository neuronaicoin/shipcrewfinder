import Link from "next/link";
import { notFound } from "next/navigation";
import { getViewer, getPost } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { ago, initials, rankLabel, countryName } from "@/lib/feed/constants";
import { deleteComment } from "@/lib/actions/feed";
import Head from "../../_ui/head";
import PostCard from "../../_ui/post-card";
import { CommentForm } from "../../_ui/comment-form";
import MentionText from "../../_ui/mention-text";
import { Ico } from "../../_ui/icons";

export const dynamic = "force-dynamic";

type A = { id: string; kind: string; name: string; rank: string | null; nationality: string | null };

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const v = await getViewer();
  const p = await getPost(id, v);
  if (!p) notFound();
  const supabase = await createClient();
  const { data: cm } = await supabase
    .from("feed_comments")
    .select("id, author_id, body, created_at, mentions")
    .eq("post_id", id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(200);
  const comments = (cm || []) as { id: string; author_id: string; body: string; created_at: string; mentions: string[] | null }[];
  const mine = !!v && p.author_id === v.id;
  let applicants: { crew_id: string; created_at: string }[] = [];
  if (mine && p.type === "hiring") {
    const { data } = await supabase.from("feed_applications").select("crew_id, created_at").eq("post_id", id).order("created_at", { ascending: false });
    applicants = (data || []) as typeof applicants;
  }
  const ids = Array.from(new Set([...comments.map((c) => c.author_id), ...comments.flatMap((c) => c.mentions || []), ...applicants.map((a) => a.crew_id)]));
  const { data: au } = ids.length ? await supabase.rpc("feed_authors", { ids }) : { data: [] };
  const amap = new Map(((au || []) as A[]).map((a) => [a.id, a]));

  return (
    <>
      <Head title={p.type === "hiring" ? "Job" : "Post"} back="/feed" />
      <PostCard p={p} v={v} full back="/feed" />
      {mine && p.type === "hiring" && (
        <section id="applicants">
          <div className="x-sec">
            Applicants <small>{applicants.length}</small>
          </div>
          {applicants.length === 0 ? (
            <p className="x-pad" style={{ color: "var(--mu)", margin: 0 }}>No applicants yet. We notify you by email and in the app when someone applies.</p>
          ) : (
            <div className="x-list">
              {applicants.map((a) => {
                const x = amap.get(a.crew_id);
                return (
                  <Link key={a.crew_id} className="x-item" href={"/feed/crew/" + a.crew_id}>
                    <div className="x-av">{initials(x?.name)}</div>
                    <div className="bd">
                      <b>{x?.name || "Seafarer"}</b>
                      <small>{[rankLabel(x?.rank), countryName(x?.nationality), "applied " + ago(a.created_at)].filter(Boolean).join(" · ")}</small>
                    </div>
                    <span className="x-btn sm gd">View</span>
                  </Link>
                );
              })}
            </div>
          )}
          <p className="x-note">Opening a full profile uses one CV view from your plan, the same as before.</p>
        </section>
      )}
      <div className="x-sec">
        Comments <small>{comments.length}</small>
      </div>
      {comments.length === 0 && <p className="x-pad" style={{ color: "var(--mu)", margin: 0 }}>No comments yet.</p>}
      {comments.map((c) => {
        const a = amap.get(c.author_id);
        return (
          <div key={c.id} className="x-cmt">
            <div className={"x-av sm" + (a?.kind === "company" ? " n" : "")}>{initials(a?.name)}</div>
            <div style={{ flex: 1 }}>
              <div className="x-ph">
                <b>{a?.name || "Member"}</b>
                <span>
                  · {a?.kind === "company" ? "Company" : rankLabel(a?.rank)} · {ago(c.created_at)}
                </span>
                {v && c.author_id === v.id && (
                  <form action={deleteComment} style={{ marginLeft: "auto" }}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="post" value={id} />
                    <button className="x-ac" aria-label="Delete comment" style={{ minHeight: 28 }}>{Ico.trash}</button>
                  </form>
                )}
              </div>
              <div className="x-txt"><MentionText text={c.body} people={(c.mentions || []).map((m) => amap.get(m)).filter(Boolean) as never} /></div>
            </div>
          </div>
        );
      })}
      {v ? (
        <CommentForm post={id} />
      ) : (
        <div className="x-pad">
          <Link className="x-btn gd w" href="/feed/join">Join free to comment</Link>
        </div>
      )}
    </>
  );
}

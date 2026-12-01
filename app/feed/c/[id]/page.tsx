import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getViewer, getPosts, getProfile } from "@/lib/feed/data";
import Head from "../../_ui/head";
import PostCard from "../../_ui/post-card";
import ProfileHead from "../../_ui/profile-head";
import FollowButton from "../../_ui/follow-button";

export const dynamic = "force-dynamic";

export default async function CompanyProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const v = await getViewer();
  if (v && v.id === id) redirect("/feed/me");
  const p = await getProfile(id);
  if (!p) notFound();
  if (p.kind !== "company") redirect("/feed/crew/" + id);
  const posts = await getPosts({ authorId: id, limit: 25 }, v);
  const jobs = posts.filter((x) => x.type === "hiring");
  return (
    <>
      <Head title={p.name} back="/feed" />
      <ProfileHead p={p}>
        <FollowButton id={id} initial={p.i_follow} followers={p.followers} logged={!!v} />
      </ProfileHead>
      {p.about && (
        <>
          <div className="x-sec">About</div>
          <p className="x-pad" style={{ margin: 0, paddingTop: 0, whiteSpace: "pre-wrap", lineHeight: "21px" }}>{p.about}</p>
        </>
      )}
      <div className="x-sec">
        Open jobs <small>{jobs.length}</small>
      </div>
      {jobs.length === 0 && <p className="x-pad" style={{ margin: 0, paddingTop: 0, color: "var(--mu)" }}>No open jobs right now. Follow to see their next post on Home.</p>}
      {jobs.map((x) => (
        <PostCard key={x.id} p={x} v={v} back={"/feed/c/" + id} />
      ))}
      {posts.length > jobs.length && (
        <>
          <div className="x-sec">Posts</div>
          {posts.filter((x) => x.type !== "hiring").map((x) => (
            <PostCard key={x.id} p={x} v={v} back={"/feed/c/" + id} />
          ))}
        </>
      )}
      {!v && (
        <div className="x-pad">
          <Link className="x-btn gd w" href="/feed/join/crew">Join free to apply</Link>
        </div>
      )}
    </>
  );
}

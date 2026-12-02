import Link from "next/link";
import Av from "./avatar";
import EditPost from "./edit-post";
import MentionText from "./mention-text";
import type { FeedPost, Viewer } from "@/lib/feed/data";
import { ago, countryName, deptOf, flag, initials, rankLabel } from "@/lib/feed/constants";
import { deletePost } from "@/lib/actions/feed";
import { Ico } from "./icons";
import PostActions from "./post-actions";
import ClickCard from "./click-card";

function readyText(v?: string | null): string {
  const t = (v || "").trim();
  if (!t || /^(now|immediate(ly)?|asap)$/i.test(t)) return "now";
  if (/^later$/i.test(t)) return "in a few months";
  return t.replace(/^from\s+/i, "");
}

export default function PostCard({ p, v, full, back }: { p: FeedPost; v: Viewer; full?: boolean; back?: string }) {
  if (p.type === "repost") {
    if (!p.original) return null;
    const rprof = p.author.kind === "company" ? "/feed/c/" + p.author_id : "/feed/crew/" + p.author_id;
    return (
      <div className="x-rpw">
        <div className="x-rphead">
          {Ico.repost}
          <Link href={rprof}>{v && p.author_id === v.id ? "You" : p.author.name}</Link> reposted · {ago(p.created_at)}
        </div>
        <PostCard p={p.original} v={v} full={full} back={back} />
      </div>
    );
  }
  const mine = !!v && p.author_id === v.id;
  const isOfficial = p.author_kind === "official";
  const prof = p.author.kind === "company" ? "/feed/c/" + p.author_id : "/feed/crew/" + p.author_id;
  let primary: "apply" | "applicants" | "contact" | "offer" | null = null;
  if (p.type === "hiring") primary = mine ? "applicants" : v?.type === "company" ? null : "apply";
  if (p.type === "available" && !mine && p.author_id) primary = v?.type === "company" ? "offer" : null;

  const sub = isOfficial
    ? "@shipcrewfinder"
    : p.author.kind === "company"
      ? "Company"
      : [flag(p.author.nationality), countryName(p.author.nationality)].filter(Boolean).join(" ");
  const authorRank = !isOfficial && p.author.kind !== "company" ? rankLabel(p.author.rank) : "";

  return (
    <ClickCard className="x-post" href={full ? undefined : "/feed/post/" + p.id + "#reply"}>
      <div>
        {isOfficial ? (
          <div className="x-av g">{Ico.anchor}</div>
        ) : (
          <Link href={prof} aria-label={p.author.name}>
            <Av name={p.author.name} src={p.author.avatar} cls={p.author.kind === "company" ? "n" : "d-" + deptOf(p.author.rank)} />
          </Link>
        )}
      </div>
      <div className="bd">
        <div className="x-ph">
          {isOfficial ? <b>{p.author.name}</b> : <Link href={prof}><b>{p.author.name}</b></Link>}
          {isOfficial && Ico.tick}
          {authorRank && <span className="x-rk">{authorRank}</span>}
          <span>
            {sub ? "· " + sub + " " : ""}· {ago(p.created_at)}
            {p.edited_at ? " · edited" : ""}
          </span>
          {mine && (
            <form action={deletePost} style={{ marginLeft: "auto" }}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="back" value={back || ""} />
              <button className="x-ac" aria-label="Delete post" title="Delete post" style={{ minHeight: 30 }}>
                {Ico.trash}
              </button>
            </form>
          )}
        </div>
        {p.type === "hiring" && (
          <>
            {p.urgent && <div className="x-urgbar">🔴 URGENT HIRING</div>}
            <div style={{ marginTop: 4 }}>
              <span className="x-tag">Hiring</span>
              {p.vessel_type && <span className="x-tag bl">{p.vessel_type}</span>}
            </div>
            <Link className={"x-card x-hic" + (p.urgent ? " urg" : "")} href={"/feed/post/" + p.id}>
              <h4 className="x-gold">{rankLabel(p.rank)}</h4>
              <div className="x-meta">
                {p.location && <span>{p.location}</span>}
                {p.salary && <b>{p.salary}</b>}
                {p.join_text && <span>Joining {p.join_text}</span>}
              </div>
            </Link>
          </>
        )}
        {p.type === "available" && (
          <div className="x-card x-avc">
            <div className="x-avtop">
              <i className="x-gdot" aria-hidden />
              Looking for work
            </div>
            <h4 className="x-gold">{rankLabel(p.rank)}</h4>
            <div className="x-pills">
              <span className="ok">Ready to join {readyText(p.available_from)}</span>
              {p.vessel_type && <span>🚢 {p.vessel_type}</span>}
              {p.author.nationality && (
                <span>
                  {flag(p.author.nationality)} {countryName(p.author.nationality)}
                </span>
              )}
            </div>
          </div>
        )}
        {p.body &&
          (full ? (
            <p className="x-txt"><MentionText text={p.body} people={p.mentioned} /></p>
          ) : (
            <Link href={"/feed/post/" + p.id} style={{ display: "block" }}>
              <p className="x-txt"><MentionText text={p.body.length > 420 ? p.body.slice(0, 400) + "…" : p.body} people={p.mentioned} /></p>
            </Link>
          ))}
        {p.image_url && (
          <Link href={"/feed/post/" + p.id} className="x-pimg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image_url} alt="" loading="lazy" decoding="async" />
          </Link>
        )}
        {mine && p.author_kind !== "official" && <EditPost id={p.id} body={p.body} image={p.image_url} />}
        {isOfficial && p.category === "Welcome" && p.about_id && p.body.includes("crew pool") && (
          <Link className="x-btn sm ln" href={"/feed/crew/" + p.about_id} style={{ marginTop: 8, display: "inline-flex" }}>
            View profile
          </Link>
        )}
        <PostActions
          id={p.id}
          likes={p.like_count}
          comments={p.comment_count}
          liked={p.liked}
          saved={p.saved}
          applied={p.applied}
          logged={!!v}
          primary={primary}
          applyCount={p.apply_count}
          authorId={p.author_id}
          reposts={p.repost_count || 0}
          reposted={!!p.reposted}
          canRepost={!mine}
        />
      </div>
    </ClickCard>
  );
}

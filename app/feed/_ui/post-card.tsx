import Link from "next/link";
import type { FeedPost, Viewer } from "@/lib/feed/data";
import { ago, initials, rankLabel, countryName } from "@/lib/feed/constants";
import { deletePost } from "@/lib/actions/feed";
import { Ico } from "./icons";
import PostActions from "./post-actions";

function readyText(v?: string | null): string {
  const t = (v || "").trim();
  if (!t || /^(now|immediate(ly)?|asap)$/i.test(t)) return "now";
  if (/^later$/i.test(t)) return "in a few months";
  return t.replace(/^from\s+/i, "");
}

export default function PostCard({ p, v, full, back }: { p: FeedPost; v: Viewer; full?: boolean; back?: string }) {
  const mine = !!v && p.author_id === v.id;
  const isOfficial = p.author_kind === "official";
  let primary: "apply" | "applicants" | "contact" | "offer" | null = null;
  if (p.type === "hiring") primary = mine ? "applicants" : v?.type === "company" ? null : "apply";
  if (p.type === "available" && !mine && p.author_id) primary = v?.type === "company" ? "offer" : null;

  const sub = isOfficial
    ? p.category || "Update"
    : p.author.kind === "company"
      ? "Company"
      : [rankLabel(p.author.rank), countryName(p.author.nationality)].filter(Boolean).join(" · ") || "Seafarer";

  return (
    <article className="x-post">
      <div>
        {isOfficial ? (
          <div className="x-av g">{Ico.anchor}</div>
        ) : (
          <div className={"x-av" + (p.author.kind === "company" ? " n" : "")}>{initials(p.author.name)}</div>
        )}
      </div>
      <div className="bd">
        <div className="x-ph">
          <b>{p.author.name}</b>
          {isOfficial && Ico.tick}
          <span>
            · {sub} · {ago(p.created_at)}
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
            <div style={{ marginTop: 4 }}>
              {p.urgent && <span className="x-tag red">Urgent</span>}
              <span className="x-tag">Hiring</span>
              {p.vessel_type && <span className="x-tag bl">{p.vessel_type}</span>}
            </div>
            <Link className="x-card" href={"/feed/post/" + p.id}>
              <h4>{rankLabel(p.rank)}</h4>
              <div className="x-meta">
                {p.location && <span>{p.location}</span>}
                {p.salary && <b>{p.salary}</b>}
                {p.join_text && <span>Joining {p.join_text}</span>}
              </div>
            </Link>
          </>
        )}
        {p.type === "available" && (
          <>
            <div style={{ marginTop: 4 }}>
              <span className="x-tag ok">Available</span>
              {p.vessel_type && <span className="x-tag bl">{p.vessel_type}</span>}
            </div>
            <div className="x-card">
              <h4>{rankLabel(p.rank)}</h4>
              <div className="x-meta">
                <span>Looking for work</span>
                <span>
                  Ready to join <b>{readyText(p.available_from)}</b>
                </span>
              </div>
            </div>
          </>
        )}
        {p.body &&
          (full ? (
            <p className="x-txt">{p.body}</p>
          ) : (
            <Link href={"/feed/post/" + p.id} style={{ display: "block" }}>
              <p className="x-txt">{p.body.length > 420 ? p.body.slice(0, 400) + "…" : p.body}</p>
            </Link>
          ))}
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
        />
      </div>
    </article>
  );
}

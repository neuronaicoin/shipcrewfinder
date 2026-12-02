"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toggleLike, toggleSave, toggleRepost, applyToPost } from "@/lib/actions/feed";
import { Ico } from "./icons";

type Props = {
  id: string;
  likes: number;
  comments: number;
  liked: boolean;
  saved: boolean;
  applied: boolean;
  logged: boolean;
  primary: "apply" | "applicants" | "contact" | "offer" | null;
  applyCount: number;
  authorId: string | null;
  reposts?: number;
  reposted?: boolean;
  canRepost?: boolean;
};

export default function PostActions(p: Props) {
  const router = useRouter();
  const [liked, setLiked] = useState(p.liked);
  const [likes, setLikes] = useState(p.likes);
  const [saved, setSaved] = useState(p.saved);
  const [applied, setApplied] = useState(p.applied);
  const [rp, setRp] = useState(!!p.reposted);
  const [rps, setRps] = useState(p.reposts || 0);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  const needLogin = () => {
    router.push("/feed/join");
  };

  const like = () => {
    if (!p.logged) return needLogin();
    const was = liked;
    setLiked(!was);
    setLikes((n) => n + (was ? -1 : 1));
    start(async () => {
      const r = await toggleLike(p.id);
      if ("error" in r) {
        setLiked(was);
        setLikes(p.likes);
      } else {
        setLiked(r.liked);
        setLikes(r.count);
      }
    });
  };
  const save = () => {
    if (!p.logged) return needLogin();
    const was = saved;
    setSaved(!was);
    start(async () => {
      const r = await toggleSave(p.id);
      if ("error" in r) setSaved(was);
    });
  };
  const repost = () => {
    if (!p.logged) return needLogin();
    const was = rp;
    setRp(!was);
    setRps((n) => Math.max(0, n + (was ? -1 : 1)));
    start(async () => {
      const r = await toggleRepost(p.id);
      if ("error" in r) {
        setRp(was);
        setRps(p.reposts || 0);
        if (r.error !== "login") setMsg(r.error);
      } else {
        setRp(r.reposted);
        setRps(r.count);
        setMsg(r.reposted ? "Reposted to your followers" : "Repost removed");
        setTimeout(() => setMsg(""), 2000);
        router.refresh();
      }
    });
  };
  const share = async () => {
    const url = location.origin + "/feed/post/" + p.id;
    try {
      if (navigator.share) await navigator.share({ url, title: "ShipCrewFinder" });
      else {
        await navigator.clipboard.writeText(url);
        setMsg("Link copied");
        setTimeout(() => setMsg(""), 2000);
      }
    } catch {
      /* user cancelled */
    }
  };
  const apply = () => {
    if (!p.logged) {
      router.push("/feed/join/crew");
      return;
    }
    start(async () => {
      const r = await applyToPost(p.id);
      if ("error" in r) setMsg(r.error === "login" ? "Please log in" : r.error);
      else {
        setApplied(true);
        setMsg("Application sent. The company will contact you.");
        setTimeout(() => setMsg(""), 3500);
        router.refresh();
      }
    });
  };

  return (
    <>
      <div className="x-acts">
        <Link className="x-ac" href={"/feed/post/" + p.id + "#reply"} aria-label="Comments">
          {Ico.cmt}
          {p.comments > 0 ? p.comments : ""}
        </Link>
        {p.canRepost !== false && (
          <button className={"x-ac rp" + (rp ? " on" : "")} onClick={repost} aria-label={rp ? "Undo repost" : "Repost"} aria-pressed={rp} title="Repost">
            {Ico.repost}
            {rps > 0 ? rps : ""}
          </button>
        )}
        <button className={"x-ac sv" + (saved ? " on" : "")} onClick={save} aria-label={saved ? "Remove from saved" : "Save"} aria-pressed={saved}>
          {saved ? Ico.saveF : Ico.save}
        </button>
        <button className={"x-ac" + (liked ? " on" : "")} onClick={like} aria-label={liked ? "Unlike" : "Like"} aria-pressed={liked}>
          {liked ? Ico.heartF : Ico.heart}
          {likes > 0 ? likes : ""}
        </button>
        <button className="x-ac" onClick={share} aria-label="Share">
          {Ico.share}
        </button>
        {p.primary === "apply" &&
          (applied ? (
            <Link className="x-btn sm ok" href={"/feed/post/" + p.id}>Applied ✓</Link>
          ) : (
            <button className="x-btn sm gd" onClick={apply} disabled={pending}>
              {pending ? "Sending…" : "Apply now"}
            </button>
          ))}
        {p.primary === "applicants" && (
          <Link className="x-btn sm ln" href={"/feed/post/" + p.id + "#applicants"}>
            Applicants ({p.applyCount})
          </Link>
        )}
        {(p.primary === "offer" || p.primary === "contact") && p.authorId && (
          <Link className="x-btn sm gd" href={"/feed/crew/" + p.authorId}>
            {p.primary === "offer" ? "View profile" : "Contact"}
          </Link>
        )}
      </div>
      {msg && <div className="x-okm" style={{ marginTop: 6 }} role="status">{msg}</div>}
    </>
  );
}

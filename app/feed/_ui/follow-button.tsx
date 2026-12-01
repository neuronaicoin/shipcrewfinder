"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toggleFollow } from "@/lib/actions/feed-profile";

export default function FollowButton({ id, initial, followers, logged }: { id: string; initial: boolean; followers: number; logged: boolean }) {
  const [on, setOn] = useState(initial);
  const [n, setN] = useState(followers);
  const [pending, start] = useTransition();
  if (!logged)
    return (
      <Link className="x-btn sm" href="/feed/join">
        Follow
      </Link>
    );
  return (
    <button
      className={"x-btn sm " + (on ? "ln" : "")}
      disabled={pending}
      aria-pressed={on}
      onClick={() => {
        setOn(!on);
        setN(n + (on ? -1 : 1));
        start(async () => {
          const r = await toggleFollow(id);
          if (r.error) {
            setOn(on);
            setN(n);
          } else {
            setOn(!!r.following);
            setN(r.followers ?? n);
          }
        });
      }}
      data-followers={n}
    >
      {on ? "Following" : "Follow"}
    </button>
  );
}

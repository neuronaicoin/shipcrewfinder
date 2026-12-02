"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Post box for visitors: they can start writing, and when they press Post we ask them to join first.
export default function GuestComposer({ autoFocus }: { autoFocus?: boolean }) {
  const [len, setLen] = useState(0);
  const [ask, setAsk] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!autoFocus) return;
    ref.current?.focus();
    ref.current?.scrollIntoView({ block: "center" });
  }, [autoFocus]);
  return (
    <form
      className="x-comp"
      id="compose"
      onSubmit={(e) => {
        e.preventDefault();
        setAsk(true);
      }}
    >
      <div className="in">
        <div className="x-av g">+</div>
        <textarea ref={ref} name="body" rows={2} maxLength={150} placeholder="What’s happening at sea?" aria-label="Post text" onChange={(e) => setLen(e.target.value.length)} onFocus={() => setAsk(false)} />
      </div>
      {ask ? (
        <div className="x-gask" role="alert">
          <b>You’re not a member yet.</b>
          <span>Join free to post. It takes a minute.</span>
          <div className="x-gbtns">
            <Link className="x-btn" href="/signup/crew">Join as crew</Link>
            <Link className="x-btn o" href="/signup/company">Join as company</Link>
          </div>
          <Link className="x-glog" href="/feed/login?next=%2F%3Fcompose%3D1%23compose">Already a member? Log in</Link>
        </div>
      ) : (
        <div className="x-cbar">
          <span className="x-count">{len > 0 ? `${len}/150` : ""}</span>
          <button className="x-btn" type="submit" disabled={len === 0}>
            Post
          </button>
        </div>
      )}
    </form>
  );
}

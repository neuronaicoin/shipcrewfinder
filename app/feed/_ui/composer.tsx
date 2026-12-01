"use client";
import PhotoField from "./photo-field";
import MentionField from "./mention-field";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPost, type FormState } from "@/lib/actions/feed";
import { RANK_GROUPS, VESSEL_TYPES, COUNTRY_LIST, rankLabel } from "@/lib/feed/constants";

export function RankSelect({ name, value, any, required, only }: { name: string; value?: string; any?: string; required?: boolean; only?: "ship" | "yacht" }) {
  return (
    <select name={name} defaultValue={value || ""} className="x-fsel" aria-label="Rank" required={required}>
      <option value="">{any || "Choose rank"}</option>
      {RANK_GROUPS.filter((g) => !only || g.label.toLowerCase().startsWith(only)).map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.ranks.map((r) => (
            <option key={g.label + r} value={r}>
              {rankLabel(r)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export default function Composer({ kind, initials, rank, autoFocus, postsLeft, admin }: { kind: "crew" | "company"; initials: string; rank?: string | null; autoFocus?: boolean; postsLeft?: number; admin?: boolean }) {
  const types: [string, string][] = [
    ...((kind === "company" ? [["hiring", "Hiring"], ["update", "Update"]] : [["available", "I’m available"], ["update", "Update"]]) as [string, string][]),
    ...((admin ? [["official", "✓ As ShipCrewFinder"]] : []) as [string, string][]),
  ];
  const [type, setType] = useState(types[0][0]);
  const [len, setLen] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const MAX = type === "official" ? 1200 : 150;
  const [state, action, pending] = useActionState<FormState, FormData>(createPost, {});
  const formRef = useRef<HTMLFormElement>(null);
  const taRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setLen(0);
      setResetKey((k) => k + 1);
      router.refresh();
    }
  }, [state.ok, state.at, router]);
  useEffect(() => {
    if (autoFocus) {
      taRef.current?.focus();
      formRef.current?.scrollIntoView({ block: "center" });
    }
  }, [autoFocus]);

  const ph =
    type === "hiring" ? "Details: contract length, rotation, requirements" : type === "available" ? "Experience, certificates, what you are looking for" : "Share an update with the crew";

  return (
    <form ref={formRef} action={action} className="x-comp" id="compose">
      <input type="hidden" name="type" value={type} />
      <div className="in">
        <div className="x-av g">{initials}</div>
        {type === "official" && <input type="hidden" name="official" value="1" />}
        <MentionField ref={taRef} name="body" multiline rows={2} maxLength={MAX} placeholder={ph + " · type @ to tag someone"} ariaLabel="Post text" onLength={setLen} resetKey={resetKey} />
      </div>
      <div className="x-ptype" role="tablist">
        {types.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={type === k} className={"x-chip" + (type === k ? " on" : "")} onClick={() => setType(k)}>
            {l}
          </button>
        ))}
      </div>
      {type === "hiring" && (
        <div className="x-extra">
          <RankSelect name="rank" required />
          <select name="vessel" className="x-fsel" aria-label="Vessel type" defaultValue="">
            <option value="">Vessel type</option>
            {VESSEL_TYPES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select name="country" className="x-fsel" aria-label="Country" defaultValue="" required>
            <option value="">Country</option>
            {COUNTRY_LIST.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <input name="city" placeholder="Port / city (optional)" aria-label="Port or city" maxLength={80} />
          <input name="join" placeholder="Joining, e.g. Jan 2026" aria-label="Joining date" maxLength={40} required />
          <input name="salary" placeholder="Salary, e.g. $6,000–6,500/month" aria-label="Salary" maxLength={60} />
          <label className="x-chip urg" style={{ position: "relative", justifySelf: "start" }}>
            <input type="checkbox" name="urgent" />
            Urgent
          </label>
        </div>
      )}
      {type === "available" && (
        <div className="x-extra">
          <RankSelect name="rank" value={rank || ""} required />
          <select name="vessel" className="x-fsel" aria-label="Vessel type" defaultValue="">
            <option value="">Vessel type</option>
            {VESSEL_TYPES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <input name="from" placeholder="Ready to join: now, or e.g. March 2027" aria-label="Ready to join" maxLength={40} style={{ gridColumn: "1/-1" }} />
        </div>
      )}
      <div className="x-crow">
        <PhotoField resetKey={resetKey} />
        <span className={"x-count" + (len > MAX - 15 ? " warn" : "")}>{len}/{MAX}</span>
        {state.error === "PLAN" ? (
          <span className="x-err">
            Job posts are part of the Pro and Fleet plans. <Link href="/feed/me#plan" style={{ textDecoration: "underline" }}>Request a plan</Link>
          </span>
        ) : state.error ? (
          <span className="x-err" role="alert">{state.error}</span>
        ) : state.ok ? (
          <span className="x-okm" role="status">{type === "hiring" ? "Job posted. Matching seafarers are notified." : "Posted."}</span>
        ) : kind === "crew" && typeof postsLeft === "number" ? (
          <span style={{ flex: 1, color: "var(--mu)", fontSize: 13 }}>{postsLeft} of 5 posts left today</span>
        ) : null}
        <button className="x-btn gd sm" type="submit" disabled={pending}>
          {pending ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}

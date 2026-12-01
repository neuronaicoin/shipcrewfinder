"use client";
import Link from "next/link";
import { useState } from "react";

export type Item = { t: string; s: string; h: string; e: string; lock?: boolean };
export type Group = { title: string; open?: boolean; items: Item[] };

export default function ExploreList({ groups, logged }: { groups: Group[]; logged: boolean }) {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const Row = ({ it }: { it: Item }) => (
    <Link className="x-erow" href={it.lock && !logged ? "/feed/join" : it.h}>
      <span className="x-eic" aria-hidden>{it.e}</span>
      <span className="x-ebd">
        <b>{it.t}</b>
        <small>{it.lock && !logged ? "Free account needed · " + it.s : it.s}</small>
      </span>
      <span className="x-ech" aria-hidden>›</span>
    </Link>
  );
  const all = groups.flatMap((g) => g.items);
  const hits = term ? all.filter((i) => (i.t + " " + i.s).toLowerCase().includes(term)) : [];
  return (
    <>
      <div className="x-pad" style={{ paddingBottom: 4 }}>
        <input
          className="x-search"
          type="search"
          placeholder="Search tools, e.g. salary, draft, MLC"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search tools"
        />
      </div>
      {term ? (
        <div className="x-elist">
          {hits.length ? hits.map((it) => <Row key={it.h + it.t} it={it} />) : <div className="x-empty"><b>Nothing found</b>Try another word.</div>}
        </div>
      ) : (
        groups.map((g) =>
          g.open ? (
            <section key={g.title}>
              <div className="x-sec">{g.title}</div>
              <div className="x-elist">{g.items.map((it) => <Row key={it.h + it.t} it={it} />)}</div>
            </section>
          ) : (
            <details key={g.title} className="x-egrp">
              <summary>
                <span>{g.title}</span>
                <small>{g.items.length}</small>
              </summary>
              <div className="x-elist">{g.items.map((it) => <Row key={it.h + it.t} it={it} />)}</div>
            </details>
          ),
        )
      )}
    </>
  );
}

import Link from "next/link";
import { getViewer } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { ago, initials } from "@/lib/feed/constants";
import Head from "../_ui/head";

export const dynamic = "force-dynamic";

export default async function Messages() {
  const v = await getViewer();
  if (!v)
    return (
      <>
        <Head title="Messages" />
        <div className="x-empty">
          <b>Log in to see your messages</b>Companies and crew talk here directly.
          <br />
          <br />
          <Link className="x-btn gd" href="/feed/login">Log in</Link>
        </div>
      </>
    );
  const supabase = await createClient();
  const { data } = await supabase
    .from("conversations")
    .select("id, p1, p2, last_message_at, last_message_preview, created_at")
    .or(`p1.eq.${v.id},p2.eq.${v.id}`)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(80);
  const convs = (data || []) as { id: string; p1: string; p2: string; last_message_at: string | null; last_message_preview: string | null; created_at: string }[];
  const others = convs.map((c) => (c.p1 === v.id ? c.p2 : c.p1));
  const [{ data: au }, { data: unread }] = await Promise.all([
    others.length ? supabase.rpc("feed_authors", { ids: others }) : Promise.resolve({ data: [] }),
    convs.length
      ? supabase.from("messages").select("conversation_id").in("conversation_id", convs.map((c) => c.id)).neq("sender_id", v.id).is("read_at", null)
      : Promise.resolve({ data: [] }),
  ]);
  const amap = new Map(((au || []) as { id: string; name: string; kind: string }[]).map((a) => [a.id, a]));
  const ucount: Record<string, number> = {};
  for (const u of (unread || []) as { conversation_id: string }[]) ucount[u.conversation_id] = (ucount[u.conversation_id] || 0) + 1;

  return (
    <>
      <Head title="Messages" />
      {convs.length === 0 && (
        <div className="x-empty">
          <b>No messages yet</b>
          {v.type === "company" ? "Open a crew profile and tap Message to start." : "When a company contacts you, the chat appears here."}
        </div>
      )}
      <div className="x-list">
        {convs.map((c) => {
          const o = amap.get(c.p1 === v.id ? c.p2 : c.p1);
          return (
            <Link key={c.id} className="x-item" href={"/feed/messages/" + c.id}>
              <div className={"x-av" + (o?.kind === "company" ? " n" : "")}>{initials(o?.name)}</div>
              <div className="bd">
                <b>{o?.name || "Member"}</b>
                <small>{c.last_message_preview || "Start the conversation"}</small>
              </div>
              <div style={{ textAlign: "right", display: "grid", gap: 4, justifyItems: "end" }}>
                <small style={{ color: "var(--mu)" }}>{ago(c.last_message_at || c.created_at)}</small>
                {ucount[c.id] > 0 && <b className="x-dot">{ucount[c.id]}</b>}
              </div>
            </Link>
          );
        })}
      </div>
      <div className="x-note">For your safety, links and email addresses are blocked in messages, and messages are cleared after 24 hours.</div>
    </>
  );
}

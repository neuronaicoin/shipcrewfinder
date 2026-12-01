import { notFound } from "next/navigation";
import { getViewer } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import Head from "../../_ui/head";
import { ChatForm } from "../../_ui/comment-form";

export const dynamic = "force-dynamic";

export default async function Chat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const v = await getViewer();
  if (!v) notFound();
  const supabase = await createClient();
  const { data: c } = await supabase.from("conversations").select("id, p1, p2").eq("id", id).maybeSingle();
  if (!c || (c.p1 !== v.id && c.p2 !== v.id)) notFound();
  const other = (c.p1 === v.id ? c.p2 : c.p1) as string;
  const [{ data: au }, { data: msgs }] = await Promise.all([
    supabase.rpc("feed_authors", { ids: [other] }),
    supabase.from("messages").select("id, sender_id, body, created_at").eq("conversation_id", id).order("created_at", { ascending: true }).limit(300),
  ]);
  await supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("conversation_id", id).neq("sender_id", v.id).is("read_at", null);
  const o = ((au || []) as { name: string; kind: string }[])[0];
  const list = (msgs || []) as { id: string; sender_id: string; body: string; created_at: string }[];
  return (
    <>
      <Head title={o?.name || "Chat"} back="/feed/messages" />
      <div className="x-chat">
        {list.length === 0 && <p style={{ color: "var(--mu)", textAlign: "center" }}>Say hello. Keep it professional — links and emails are blocked.</p>}
        {list.map((m) => (
          <div key={m.id} className={"x-bub " + (m.sender_id === v.id ? "me" : "them")}>
            {m.body}
            <small>{new Date(m.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</small>
          </div>
        ))}
      </div>
      <ChatForm conv={id} />
    </>
  );
}

import Link from "next/link";
import { appPath } from "@/lib/feed/app-path";
import { getViewer } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import { ago } from "@/lib/feed/constants";
import { markAllRead } from "@/lib/actions/feed";
import Head from "../_ui/head";
import { Ico } from "../_ui/icons";
import MarkSeen from "../_ui/mark-seen";

export const dynamic = "force-dynamic";

// Old notification links pointed at pages that now live inside the app; map them so nothing opens an old screen.
function appLink(l?: string | null): string {
  if (!l) return "/feed";
  if (l.startsWith("/feed")) return l;
  if (l.startsWith("/messages/")) return "/feed" + l;
  if (l.startsWith("/messages")) return "/feed/messages";
  const [path, q] = l.split("?");
  const to = appPath(path);
  return to ? to + (q && !to.includes("?") ? "?" + q : "") : "/feed";
}

export default async function Notifications() {
  const v = await getViewer();
  if (!v)
    return (
      <>
        <Head title="Notifications" />
        <div className="x-empty">
          <b>Log in to see notifications</b>Likes, comments, applications and new jobs for your rank.
          <br />
          <br />
          <Link className="x-btn gd" href="/feed/login">Log in</Link>
        </div>
      </>
    );
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, type, title, message, link, read, created_at")
    .eq("user_id", v.id)
    .neq("type", "message")
    .order("created_at", { ascending: false })
    .limit(60);
  const list = (data || []) as { id: string; title: string; message: string; link: string; read: boolean; created_at: string }[];
  const unread = list.some((n) => !n.read);
  return (
    <>
      {unread && <MarkSeen />}
      <Head
        title="Notifications"
        extra={
          unread ? (
            <form action={markAllRead}>
              <button className="x-btn sm ln">Mark all read</button>
            </form>
          ) : null
        }
      />
      {list.length === 0 && (
        <div className="x-empty">
          <b>No notifications yet</b>When someone likes, comments or applies, you will see it here.
        </div>
      )}
      <div className="x-list">
        {list.map((n) => (
          <Link key={n.id} className="x-item" href={appLink(n.link)} style={n.read ? undefined : { background: "var(--gdb)" }}>
            <div className="x-av g">{Ico.bell}</div>
            <div className="bd">
              <b style={{ fontWeight: n.read ? 600 : 800 }}>{n.title}</b>
              <small>
                {n.message} · {ago(n.created_at)}
              </small>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

import { redirect } from "next/navigation";
import { getViewer } from "@/lib/feed/data";
import Head from "../_ui/head";
import { LoginForm } from "../_ui/auth-forms";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; verify?: string; reset?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/feed") ? sp.next : "/feed";
  if (await getViewer()) redirect(next);
  const notice = sp.verify ? "Check your email and confirm your address, then log in." : sp.reset ? "Password updated. Log in with your new password." : undefined;
  return (
    <>
      <Head title="Log in" back="/feed" />
      <LoginForm next={next} notice={notice} />
    </>
  );
}

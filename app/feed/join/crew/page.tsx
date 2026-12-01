import { redirect } from "next/navigation";
import { getViewer } from "@/lib/feed/data";
import Head from "../../_ui/head";
import { JoinForm } from "../../_ui/auth-forms";

export default async function JoinCrew({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  if (await getViewer()) redirect("/feed/me");
  const sp = await searchParams;
  return (
    <>
      <Head title="Seafarer sign up" back="/feed/join" />
      <JoinForm kind="crew" refCode={(sp.ref || "").slice(0, 20)} />
    </>
  );
}

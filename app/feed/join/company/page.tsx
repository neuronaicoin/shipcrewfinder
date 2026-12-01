import { redirect } from "next/navigation";
import { getViewer } from "@/lib/feed/data";
import Head from "../../_ui/head";
import { JoinForm } from "../../_ui/auth-forms";

export default async function JoinCompany() {
  if (await getViewer()) redirect("/feed/me");
  return (
    <>
      <Head title="Company sign up" back="/feed/join" />
      <JoinForm kind="company" />
    </>
  );
}

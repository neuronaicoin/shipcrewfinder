import { redirect } from "next/navigation";
import { getViewer } from "@/lib/feed/data";
import { createClient } from "@/lib/supabase/server";
import Head from "../_ui/head";
import { WelcomeCrew, WelcomeCompany } from "../_ui/auth-forms";

export const dynamic = "force-dynamic";

export default async function Welcome() {
  const v = await getViewer();
  if (!v) redirect("/feed/login?next=/feed/welcome");
  const supabase = await createClient();
  let name = v.name;
  if (v.type === "company") {
    const { data } = await supabase.from("company_details").select("company_name").eq("id", v.id).maybeSingle();
    name = (data?.company_name as string) || v.name;
  } else {
    const { data } = await supabase.from("profiles").select("full_name").eq("id", v.id).maybeSingle();
    name = (data?.full_name as string) || v.name;
  }
  return (
    <>
      <Head title="Complete your profile" />
      {v.type === "company" ? <WelcomeCompany name={name} /> : <WelcomeCrew yacht={v.userType === "yacht"} name={name} />}
    </>
  );
}

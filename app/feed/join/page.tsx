import { publicMeta } from "@/lib/feed/public-meta";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/feed/data";
import Head from "../_ui/head";
import { Ico } from "../_ui/icons";

export async function generateMetadata() {
  return publicMeta(() => import("@/app/signup/page"), "signup");
}

export default async function Join() {
  if (await getViewer()) redirect("/feed/me");
  return (
    <>
      <Head title="Join ShipCrewFinder" back="/feed" />
      <div className="x-pad">
        <h2 className="x-big">Free for seafarers. Simple for companies.</h2>
        <p style={{ color: "var(--mu)", margin: "8px 0 16px" }}>Choose your account type.</p>
        <div className="x-pick">
          <Link href="/feed/join/crew">
            {Ico.user}
            <b>I’m a seafarer</b>
            <small>Find contracts, 0% commission</small>
          </Link>
          <Link href="/feed/join/company">
            {Ico.ship}
            <b>I’m a company</b>
            <small>Post jobs, find verified crew</small>
          </Link>
        </div>
        <p style={{ marginTop: 20, textAlign: "center", color: "var(--mu)" }}>
          Already a member? <Link href="/feed/login" style={{ fontWeight: 700, color: "var(--ac)" }}>Log in</Link>
        </p>
      </div>
    </>
  );
}

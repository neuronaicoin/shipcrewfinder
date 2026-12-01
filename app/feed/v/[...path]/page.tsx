import { notFound } from "next/navigation";
import { headers } from "next/headers";
import type { Metadata } from "next";
import Head from "../../_ui/head";
import { matchKey } from "@/lib/feed/wrap-keys";
import FrameLinks from "../../_ui/frame-links";

export const dynamic = "force-dynamic";

// Existing ShipCrewFinder pages shown inside the app frame. Their own URLs stay exactly as they are
// for Google; inside the app they open here, with the app's menu and bottom bar around them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PAGES: Record<string, () => Promise<{ default: any }>> = {
  "about": () => import("@/app/about/page"),
  "jobs": () => import("@/app/jobs/page"),
  "tools": () => import("@/app/tools/page"),
  "blog": () => import("@/app/blog/page"),
  "blog/[slug]": () => import("@/app/blog/[slug]/page"),
  "career-path": () => import("@/app/career-path/page"),
  "careers": () => import("@/app/careers/page"),
  "careers/[slug]": () => import("@/app/careers/[slug]/page"),
  "companies": () => import("@/app/companies/page"),
  "company/[slug]": () => import("@/app/company/[slug]/page"),
  "contact": () => import("@/app/contact/page"),
  "cookies": () => import("@/app/cookies/page"),
  "crew": () => import("@/app/crew/page"),
  "crew/[slug]": () => import("@/app/crew/[slug]/page"),
  "crew/[slug]/[vessel]": () => import("@/app/crew/[slug]/[vessel]/page"),
  "cv": () => import("@/app/cv/page"),
  "fleet": () => import("@/app/fleet/page"),
  "fleet/[vesselId]": () => import("@/app/fleet/[vesselId]/page"),
  "fleet/[vesselId]/[crewId]": () => import("@/app/fleet/[vesselId]/[crewId]/page"),
  "gdpr": () => import("@/app/gdpr/page"),
  "jobs/[id]": () => import("@/app/jobs/[id]/page"),
  "ports/[port]/[rank]": () => import("@/app/ports/[port]/[rank]/page"),
  "privacy": () => import("@/app/privacy/page"),
  "radar": () => import("@/app/radar/page"),
  "requests": () => import("@/app/requests/page"),
  "salary": () => import("@/app/salary/page"),
  "salary-check": () => import("@/app/salary-check/page"),
  "salary/[slug]": () => import("@/app/salary/[slug]/page"),
  "salary/for/[slug]": () => import("@/app/salary/for/[slug]/page"),
  "salary/tools": () => import("@/app/salary/tools/page"),
  "seatime": () => import("@/app/seatime/page"),
  "terms": () => import("@/app/terms/page"),
  "tools/bmp5": () => import("@/app/tools/bmp5/page"),
  "tools/bwm": () => import("@/app/tools/bwm/page"),
  "tools/cargo": () => import("@/app/tools/cargo/page"),
  "tools/certificates": () => import("@/app/tools/certificates/page"),
  "tools/cii-calculator": () => import("@/app/tools/cii-calculator/page"),
  "tools/claims": () => import("@/app/tools/claims/page"),
  "tools/colregs": () => import("@/app/tools/colregs/page"),
  "tools/distance-eta": () => import("@/app/tools/distance-eta/page"),
  "tools/documents": () => import("@/app/tools/documents/page"),
  "tools/draft-survey": () => import("@/app/tools/draft-survey/page"),
  "tools/draft-survey-pro": () => import("@/app/tools/draft-survey-pro/page"),
  "tools/emergency": () => import("@/app/tools/emergency/page"),
  "tools/enclosed-space": () => import("@/app/tools/enclosed-space/page"),
  "tools/fatigue": () => import("@/app/tools/fatigue/page"),
  "tools/flags": () => import("@/app/tools/flags/page"),
  "tools/heavy-weather": () => import("@/app/tools/heavy-weather/page"),
  "tools/ice-navigation": () => import("@/app/tools/ice-navigation/page"),
  "tools/imdg": () => import("@/app/tools/imdg/page"),
  "tools/interpolation-table": () => import("@/app/tools/interpolation-table/page"),
  "tools/ism": () => import("@/app/tools/ism/page"),
  "tools/isps": () => import("@/app/tools/isps/page"),
  "tools/itf": () => import("@/app/tools/itf/page"),
  "tools/lashing": () => import("@/app/tools/lashing/page"),
  "tools/maintenance": () => import("@/app/tools/maintenance/page"),
  "tools/medical": () => import("@/app/tools/medical/page"),
  "tools/mlc": () => import("@/app/tools/mlc/page"),
  "tools/oil-record-book": () => import("@/app/tools/oil-record-book/page"),
  "tools/port-documentation": () => import("@/app/tools/port-documentation/page"),
  "tools/ports": () => import("@/app/tools/ports/page"),
  "tools/psc": () => import("@/app/tools/psc/page"),
  "tools/solas": () => import("@/app/tools/solas/page"),
  "tools/stability": () => import("@/app/tools/stability/page"),
  "tools/tide": () => import("@/app/tools/tide/page"),
  "tools/unit-converter": () => import("@/app/tools/unit-converter/page"),
  "tools/vetting": () => import("@/app/tools/vetting/page"),
  "tools/visa": () => import("@/app/tools/visa/page"),
  "upgrade": () => import("@/app/upgrade/page"),
  "vault": () => import("@/app/vault/page"),
  "vessel-tracker": () => import("@/app/vessel-tracker/page"),
  "vessel/[slug]": () => import("@/app/vessel/[slug]/page"),
  "vessels": () => import("@/app/vessels/page"),
};

// Folder layouts of those pages (tool pages keep their title and SEO text in a layout file)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LAYOUTS: Record<string, () => Promise<{ default: any; metadata?: Metadata; generateMetadata?: (a: unknown, b?: unknown) => Promise<Metadata> | Metadata }>> = {
  "salary/tools": () => import("@/app/salary/tools/layout"),
  "tools": () => import("@/app/tools/layout"),
  "tools/bmp5": () => import("@/app/tools/bmp5/layout"),
  "tools/bwm": () => import("@/app/tools/bwm/layout"),
  "tools/cargo": () => import("@/app/tools/cargo/layout"),
  "tools/certificates": () => import("@/app/tools/certificates/layout"),
  "tools/cii-calculator": () => import("@/app/tools/cii-calculator/layout"),
  "tools/claims": () => import("@/app/tools/claims/layout"),
  "tools/colregs": () => import("@/app/tools/colregs/layout"),
  "tools/distance-eta": () => import("@/app/tools/distance-eta/layout"),
  "tools/documents": () => import("@/app/tools/documents/layout"),
  "tools/draft-survey": () => import("@/app/tools/draft-survey/layout"),
  "tools/draft-survey-pro": () => import("@/app/tools/draft-survey-pro/layout"),
  "tools/emergency": () => import("@/app/tools/emergency/layout"),
  "tools/enclosed-space": () => import("@/app/tools/enclosed-space/layout"),
  "tools/fatigue": () => import("@/app/tools/fatigue/layout"),
  "tools/flags": () => import("@/app/tools/flags/layout"),
  "tools/heavy-weather": () => import("@/app/tools/heavy-weather/layout"),
  "tools/ice-navigation": () => import("@/app/tools/ice-navigation/layout"),
  "tools/imdg": () => import("@/app/tools/imdg/layout"),
  "tools/interpolation-table": () => import("@/app/tools/interpolation-table/layout"),
  "tools/ism": () => import("@/app/tools/ism/layout"),
  "tools/isps": () => import("@/app/tools/isps/layout"),
  "tools/itf": () => import("@/app/tools/itf/layout"),
  "tools/lashing": () => import("@/app/tools/lashing/layout"),
  "tools/maintenance": () => import("@/app/tools/maintenance/layout"),
  "tools/medical": () => import("@/app/tools/medical/layout"),
  "tools/mlc": () => import("@/app/tools/mlc/layout"),
  "tools/oil-record-book": () => import("@/app/tools/oil-record-book/layout"),
  "tools/port-documentation": () => import("@/app/tools/port-documentation/layout"),
  "tools/ports": () => import("@/app/tools/ports/layout"),
  "tools/psc": () => import("@/app/tools/psc/layout"),
  "tools/solas": () => import("@/app/tools/solas/layout"),
  "tools/stability": () => import("@/app/tools/stability/layout"),
  "tools/tide": () => import("@/app/tools/tide/layout"),
  "tools/unit-converter": () => import("@/app/tools/unit-converter/layout"),
  "tools/vetting": () => import("@/app/tools/vetting/layout"),
  "tools/visa": () => import("@/app/tools/visa/layout"),
};
const layoutKeys = (key: string) => {
  const parts = key.split("/");
  const out: string[] = [];
  for (let i = 1; i <= parts.length; i++) {
    const d = parts.slice(0, i).join("/");
    if (LAYOUTS[d]) out.push(d);
  }
  return out;
};

const TITLES: Record<string, string> = {
  "vessel-tracker": "Voyage Planner & Vessel Tracker", "salary-check": "Check my salary", "career-path": "Career paths", cv: "My CV", vault: "Document Vault",
  seatime: "Sea Time", radar: "Rotation Radar", fleet: "My Fleet", upgrade: "Plans", requests: "Requests",
};
const title = (key: string, segs: string[]) =>
  TITLES[key] || segs[segs.length - 1].replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40);

const match = matchKey;

// Each page keeps its own title, description, canonical and robots exactly as before.
// Reached through its normal address (e.g. /salary) it is indexable as always; opened directly under
// /feed/v/... it is marked noindex and points Google to the normal address.
export async function generateMetadata({ params, searchParams }: { params: Promise<{ path: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const { path } = await params;
  const m = match(path || []);
  if (!m) return {};
  const mod = (await PAGES[m.key]()) as { metadata?: Metadata; generateMetadata?: (a: unknown, b?: unknown) => Promise<Metadata> | Metadata };
  let meta: Metadata = {};
  for (const lk of layoutKeys(m.key)) {
    const lm = await LAYOUTS[lk]();
    try {
      const x = lm.generateMetadata ? await lm.generateMetadata({ params: Promise.resolve(m.params) }, Promise.resolve({})) : lm.metadata || {};
      meta = { ...meta, ...x };
    } catch {
      /* keep what we have */
    }
  }
  try {
    const x = mod.generateMetadata
      ? await mod.generateMetadata({ params: Promise.resolve(m.params), searchParams }, Promise.resolve({}))
      : mod.metadata || {};
    meta = { ...meta, ...x };
  } catch {
    meta = { ...meta, ...(mod.metadata || {}) };
  }
  const pub = (await headers()).get("x-scf-public") === "1";
  const url = "/" + (path || []).map(encodeURIComponent).join("/");
  if (!pub) return { ...meta, robots: { index: false, follow: true }, alternates: { ...(meta.alternates || {}), canonical: meta.alternates?.canonical || url } };
  return { ...meta, robots: meta.robots ?? { index: true, follow: true } };
}

async function nest(key: string, node: React.ReactNode, params: Record<string, string>): Promise<React.ReactNode> {
  let out = node;
  for (const lk of layoutKeys(key).reverse()) {
    const L = (await LAYOUTS[lk]()).default;
    out = <L params={Promise.resolve(params)}>{out}</L>;
  }
  return out;
}

// Work tools with wide tables and forms: use the full screen width like the old site.
const WIDE = new Set(["fleet", "fleet/[vesselId]", "fleet/[vesselId]/[crewId]", "cv", "vault", "seatime", "radar", "vessel-tracker", "requests", "tools/draft-survey-pro", "tools/maintenance", "tools/oil-record-book", "tools/interpolation-table"]);

export default async function Wrapped({ params, searchParams }: { params: Promise<{ path: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { path } = await params;
  const sp = await searchParams;
  const m = match(path || []);
  if (!m) notFound();
  const Page = (await PAGES[m.key]()).default;
  const back = m.key.startsWith("tools/") || ["vessel-tracker", "vessels", "salary", "salary-check", "career-path", "companies", "vault", "seatime", "radar", "cv", "blog", "about"].includes(m.key) ? "/feed/explore" : "/feed";
  return (
    <>
      <Head title={title(m.key, path)} back={back} />
      <div className={"x-frame" + (WIDE.has(m.key) ? " x-wide" : "")}>
        {await nest(m.key, <Page params={Promise.resolve(m.params)} searchParams={Promise.resolve(sp)} />, m.params)}
      </div>
      <FrameLinks />
    </>
  );
}

import { notFound } from "next/navigation";
import Head from "../../_ui/head";
import FrameLinks from "../../_ui/frame-links";

export const dynamic = "force-dynamic";

// Existing ShipCrewFinder pages shown inside the app frame. Their own URLs stay exactly as they are
// for Google; inside the app they open here, with the app's menu and bottom bar around them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PAGES: Record<string, () => Promise<{ default: any }>> = {
  "about": () => import("@/app/about/page"),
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

const TITLES: Record<string, string> = {
  "vessel-tracker": "Voyage Planner & Vessel Tracker", "salary-check": "Check my salary", "career-path": "Career paths", cv: "My CV", vault: "Document Vault",
  seatime: "Sea Time", radar: "Rotation Radar", fleet: "My Fleet", upgrade: "Plans", requests: "Requests",
};
const title = (key: string, segs: string[]) =>
  TITLES[key] || segs[segs.length - 1].replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40);

function match(segs: string[]): { key: string; params: Record<string, string> } | null {
  const exact = segs.join("/");
  if (PAGES[exact]) return { key: exact, params: {} };
  for (const key of Object.keys(PAGES)) {
    const parts = key.split("/");
    if (parts.length !== segs.length) continue;
    const params: Record<string, string> = {};
    let ok = true;
    for (let i = 0; i < parts.length; i++) {
      const m = parts[i].match(/^\[(.+)\]$/);
      if (m) params[m[1]] = decodeURIComponent(segs[i]);
      else if (parts[i] !== segs[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { key, params };
  }
  return null;
}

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
      <div className="x-frame">
        <Page params={Promise.resolve(m.params)} searchParams={Promise.resolve(sp)} />
      </div>
      <FrameLinks />
    </>
  );
}

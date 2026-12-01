import Link from "next/link";
import { getViewer } from "@/lib/feed/data";
import Head from "../_ui/head";
import { Ico } from "../_ui/icons";

const TOOLS: [string, string][] = [
  ["Draft Survey Pro", "/tools/draft-survey-pro"], ["Draft Survey", "/tools/draft-survey"], ["Oil Record Book", "/tools/oil-record-book"],
  ["Stability", "/tools/stability"], ["CII Calculator", "/tools/cii-calculator"], ["Distance & ETA", "/tools/distance-eta"],
  ["Cargo", "/tools/cargo"], ["Lashing", "/tools/lashing"], ["Interpolation Table", "/tools/interpolation-table"], ["Tide", "/tools/tide"],
  ["Unit Converter", "/tools/unit-converter"], ["COLREGs", "/tools/colregs"], ["SOLAS", "/tools/solas"], ["Ballast Water (BWM)", "/tools/bwm"],
  ["BMP5 Piracy", "/tools/bmp5"], ["ISM Code", "/tools/ism"], ["ISPS Code", "/tools/isps"], ["IMDG", "/tools/imdg"], ["MLC 2006", "/tools/mlc"],
  ["ITF", "/tools/itf"], ["PSC Checklist", "/tools/psc"], ["Vetting", "/tools/vetting"], ["Certificates", "/tools/certificates"],
  ["Port Documentation", "/tools/port-documentation"], ["Documents Generator", "/tools/documents"], ["Flags", "/tools/flags"], ["Visa Guide", "/tools/visa"],
  ["Ports", "/tools/ports"], ["Medical Guide", "/tools/medical"], ["Emergency", "/tools/emergency"], ["Enclosed Space", "/tools/enclosed-space"],
  ["Fatigue", "/tools/fatigue"], ["Heavy Weather", "/tools/heavy-weather"], ["Ice Navigation", "/tools/ice-navigation"], ["Maintenance", "/tools/maintenance"], ["Claims", "/tools/claims"],
];

export default async function Explore() {
  const v = await getViewer();
  const Tile = ({ t, s, href, lock }: { t: string; s?: string; href: string; lock?: boolean }) => (
    <Link className="x-gi" href={lock && !v ? "/signup" : href}>
      {lock && !v && <span className="lk">{Ico.lock}</span>}
      {t}
      {s && <small>{s}</small>}
    </Link>
  );
  return (
    <>
      <Head title="Explore" />
      <p className="x-pad" style={{ margin: 0, color: "var(--mu)" }}>Free tools for seafarers and companies. Open to everyone unless it shows a lock.</p>
      <div className="x-sec">Voyage & vessels</div>
      <div className="x-grid">
        <Tile t="Voyage Planner" s="Sea route, ETA and fuel" href="/vessel-tracker" />
        <Tile t="Vessel Tracker" s="Live AIS map" href="/vessel-tracker" />
        <Tile t="Vessels" s="Ship directory" href="/vessels" />
      </div>
      <div className="x-sec">Pay & careers</div>
      <div className="x-grid">
        <Tile t="Salary Index" s="Wages by rank" href="/salary" />
        <Tile t="Check my salary" s="Compare your offer" href="/salary-check" />
        <Tile t="Career paths" s="From cadet to master" href="/career-path" />
        <Tile t="Companies" s="Who hires on ShipCrewFinder" href="/companies" />
      </div>
      <div className="x-sec">
        For members <small>Free account</small>
      </div>
      <div className="x-grid">
        <Tile t="Document Vault" s="Certificates and expiry reminders" href="/vault" lock />
        <Tile t="Sea Time" s="Your sea service log" href="/seatime" lock />
        <Tile t="Rotation Radar" s="Who is signing off soon" href="/radar" lock />
        <Tile t="My CV" s="Build and share your CV" href="/cv" lock />
      </div>
      {v?.type === "company" && (
        <>
          <div className="x-sec">For companies</div>
          <div className="x-grid">
            <Tile t="My Fleet" s="Crew per vessel" href="/fleet" />
          </div>
        </>
      )}
      <div className="x-sec">
        Crew Toolkit <small>{TOOLS.length} tools</small>
      </div>
      <div className="x-grid">
        {TOOLS.map(([t, h]) => (
          <Tile key={h} t={t} href={h} />
        ))}
      </div>
      <div className="x-sec">Read</div>
      <div className="x-grid" style={{ paddingBottom: 24 }}>
        <Tile t="Blog" s="Guides for seafarers" href="/blog" />
        <Tile t="FAQ & About" s="How ShipCrewFinder works" href="/about" />
      </div>
    </>
  );
}

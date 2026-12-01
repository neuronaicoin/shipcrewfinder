import Link from "next/link";
import { getViewer } from "@/lib/feed/data";
import Head from "../_ui/head";
import { Ico } from "../_ui/icons";

const TOOLS: [string, string][] = [
  ["Draft Survey Pro", "/feed/v/tools/draft-survey-pro"], ["Draft Survey", "/feed/v/tools/draft-survey"], ["Oil Record Book", "/feed/v/tools/oil-record-book"],
  ["Stability", "/feed/v/tools/stability"], ["CII Calculator", "/feed/v/tools/cii-calculator"], ["Distance & ETA", "/feed/v/tools/distance-eta"],
  ["Cargo", "/feed/v/tools/cargo"], ["Lashing", "/feed/v/tools/lashing"], ["Interpolation Table", "/feed/v/tools/interpolation-table"], ["Tide", "/feed/v/tools/tide"],
  ["Unit Converter", "/feed/v/tools/unit-converter"], ["COLREGs", "/feed/v/tools/colregs"], ["SOLAS", "/feed/v/tools/solas"], ["Ballast Water (BWM)", "/feed/v/tools/bwm"],
  ["BMP5 Piracy", "/feed/v/tools/bmp5"], ["ISM Code", "/feed/v/tools/ism"], ["ISPS Code", "/feed/v/tools/isps"], ["IMDG", "/feed/v/tools/imdg"], ["MLC 2006", "/feed/v/tools/mlc"],
  ["ITF", "/feed/v/tools/itf"], ["PSC Checklist", "/feed/v/tools/psc"], ["Vetting", "/feed/v/tools/vetting"], ["Certificates", "/feed/v/tools/certificates"],
  ["Port Documentation", "/feed/v/tools/port-documentation"], ["Documents Generator", "/feed/v/tools/documents"], ["Flags", "/feed/v/tools/flags"], ["Visa Guide", "/feed/v/tools/visa"],
  ["Ports", "/feed/v/tools/ports"], ["Medical Guide", "/feed/v/tools/medical"], ["Emergency", "/feed/v/tools/emergency"], ["Enclosed Space", "/feed/v/tools/enclosed-space"],
  ["Fatigue", "/feed/v/tools/fatigue"], ["Heavy Weather", "/feed/v/tools/heavy-weather"], ["Ice Navigation", "/feed/v/tools/ice-navigation"], ["Maintenance", "/feed/v/tools/maintenance"], ["Claims", "/feed/v/tools/claims"],
];

export default async function Explore() {
  const v = await getViewer();
  const Tile = ({ t, s, href, lock }: { t: string; s?: string; href: string; lock?: boolean }) => (
    <Link className="x-gi" href={lock && !v ? "/feed/join" : href}>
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
        <Tile t="Voyage Planner" s="Sea route, ETA and fuel" href="/feed/v/vessel-tracker" />
        <Tile t="Vessel Tracker" s="Live AIS map" href="/feed/v/vessel-tracker" />
        <Tile t="Vessels" s="Ship directory" href="/feed/v/vessels" />
      </div>
      <div className="x-sec">Pay & careers</div>
      <div className="x-grid">
        <Tile t="Salary Index" s="Wages by rank" href="/feed/v/salary" />
        <Tile t="Check my salary" s="Compare your offer" href="/feed/v/salary-check" />
        <Tile t="Career paths" s="From cadet to master" href="/feed/v/career-path" />
        <Tile t="Companies" s="Who hires on ShipCrewFinder" href="/feed/v/companies" />
      </div>
      <div className="x-sec">
        For members <small>Free account</small>
      </div>
      <div className="x-grid">
        <Tile t="Document Vault" s="Certificates and expiry reminders" href="/feed/v/vault" lock />
        <Tile t="Sea Time" s="Your sea service log" href="/feed/v/seatime" lock />
        <Tile t="Rotation Radar" s="Who is signing off soon" href="/feed/v/radar" lock />
        <Tile t="My CV" s="Build and share your CV" href="/feed/v/cv" lock />
      </div>
      {v?.type === "company" && (
        <>
          <div className="x-sec">For companies</div>
          <div className="x-grid">
            <Tile t="My Fleet" s="Crew per vessel" href="/feed/v/fleet" />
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
        <Tile t="Blog" s="Guides for seafarers" href="/feed/v/blog" />
        <Tile t="FAQ & About" s="How ShipCrewFinder works" href="/feed/v/about" />
      </div>
    </>
  );
}

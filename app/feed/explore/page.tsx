import { getViewer } from "@/lib/feed/data";
import Head from "../_ui/head";
import ExploreList, { type Group } from "./explore-list";

const T = (t: string, s: string, slug: string, e: string) => ({ t, s, h: "/feed/v/tools/" + slug, e });

export default async function Explore() {
  const v = await getViewer();
  const groups: Group[] = [
    {
      title: "Most used",
      open: true,
      items: [
        { t: "Salary Index", s: "What every rank earns", h: "/feed/v/salary", e: "💵" },
        { t: "Check my salary", s: "Is your offer fair?", h: "/feed/v/salary-check", e: "⚖️" },
        { t: "Voyage Planner & Vessel Tracker", s: "Sea route, ETA, live ships", h: "/feed/v/vessel-tracker", e: "🧭" },
        { t: "Career paths", s: "From cadet to master", h: "/feed/v/career-path", e: "📈" },
      ],
    },
    {
      title: v?.type === "company" ? "Company tools" : "My seafarer tools",
      open: true,
      items:
        v?.type === "company"
          ? [
              { t: "My Fleet", s: "Crew per vessel", h: "/feed/v/fleet", e: "🚢" },
              { t: "Find crew", s: "Search by rank and nationality", h: "/feed/crew", e: "🔎" },
            ]
          : [
              { t: "My CV", s: "Build and share your CV", h: "/feed/v/cv", e: "📄", lock: true },
              { t: "Document Vault", s: "Certificates with expiry reminders", h: "/feed/v/vault", e: "🗂️", lock: true },
              { t: "Sea Time", s: "Your sea service log", h: "/feed/v/seatime", e: "⏱️", lock: true },
              { t: "Rotation Radar", s: "Who is signing off soon", h: "/feed/v/radar", e: "📡", lock: true },
            ],
    },
    {
      title: "Calculators",
      items: [
        T("Draft Survey Pro", "Full draft survey", "draft-survey-pro", "📏"), T("Draft Survey", "Quick draft survey", "draft-survey", "📐"),
        T("Stability", "GM and stability check", "stability", "⚓"), T("CII Calculator", "Carbon intensity rating", "cii-calculator", "🌿"),
        T("Distance & ETA", "Distance, speed, arrival", "distance-eta", "🗺️"), T("Cargo", "Cargo calculations", "cargo", "📦"),
        T("Lashing", "Lashing checks", "lashing", "🔗"), T("Interpolation Table", "Interpolate tables", "interpolation-table", "🔢"),
        T("Tide", "Tide calculator", "tide", "🌊"), T("Unit Converter", "Maritime units", "unit-converter", "🔄"),
      ],
    },
    {
      title: "Rules & conventions",
      items: [
        T("COLREGs", "Rules of the road", "colregs", "🚦"), T("SOLAS", "Safety of life at sea", "solas", "🛟"), T("MLC 2006", "Seafarer rights", "mlc", "📜"),
        T("ISM Code", "Safety management", "ism", "📋"), T("ISPS Code", "Ship and port security", "isps", "🛡️"), T("IMDG", "Dangerous goods", "imdg", "☢️"),
        T("Ballast Water (BWM)", "Ballast water rules", "bwm", "💧"), T("BMP5 Piracy", "Piracy best practice", "bmp5", "🏴"), T("ITF", "ITF agreements", "itf", "🤝"),
        T("PSC Checklist", "Port state control", "psc", "✅"), T("Vetting", "Tanker vetting", "vetting", "🔍"),
      ],
    },
    {
      title: "Safety & health",
      items: [
        T("Medical Guide", "First aid on board", "medical", "🩺"), T("Emergency", "Emergency procedures", "emergency", "🚨"),
        T("Enclosed Space", "Entry checklist", "enclosed-space", "🧯"), T("Fatigue", "Rest hours", "fatigue", "😴"),
        T("Heavy Weather", "Heavy weather checklist", "heavy-weather", "⛈️"), T("Ice Navigation", "Ice operations", "ice-navigation", "🧊"),
      ],
    },
    {
      title: "Papers, ports & visas",
      items: [
        T("Certificates", "STCW certificates", "certificates", "🎓"), T("Documents Generator", "Ship documents", "documents", "🖨️"),
        T("Port Documentation", "Papers for port calls", "port-documentation", "🗃️"), T("Oil Record Book", "ORB entries", "oil-record-book", "🛢️"),
        T("Maintenance", "Planned maintenance", "maintenance", "🔧"), T("Claims", "Claims guide", "claims", "🧾"), T("Flags", "Flag states", "flags", "🏳️"),
        T("Visa Guide", "Crew visas", "visa", "🛂"), T("Ports", "Port information", "ports", "🏗️"),
      ],
    },
    {
      title: "Directory & reading",
      items: [
        { t: "Vessels", s: "Ship directory", h: "/feed/v/vessels", e: "🛳️" },
        { t: "Companies", s: "Who hires on ShipCrewFinder", h: "/feed/v/companies", e: "🏢" },
        { t: "Blog", s: "Guides for seafarers", h: "/feed/v/blog", e: "📰" },
        { t: "About & FAQ", s: "How ShipCrewFinder works", h: "/feed/v/about", e: "ℹ️" },
      ],
    },
  ];
  return (
    <>
      <Head title="Explore" />
      <ExploreList groups={groups} logged={!!v} />
      <div style={{ height: 24 }} />
    </>
  );
}

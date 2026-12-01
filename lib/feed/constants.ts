import { SHIP_RANKS, YACHT_POSITIONS } from "@/lib/constants/ranks";
import { COUNTRIES } from "@/lib/constants/countries";

// Rank values are stored exactly as the rest of the site stores them (uppercase crew-list style).
export const RANK_GROUPS: { label: string; ranks: string[] }[] = [
  ...Object.entries(SHIP_RANKS).map(([g, r]) => ({ label: "Ship · " + g.replace(" Department", ""), ranks: r })),
  ...Object.entries(YACHT_POSITIONS).map(([g, r]) => ({ label: "Yacht · " + g, ranks: r })),
];
export const ALL_RANKS = Array.from(new Set(RANK_GROUPS.flatMap((g) => g.ranks)));

const KEEP = new Set(["A/B", "O/S", "ETO", "AV/IT"]);
const MAP: Record<string, string> = { "DK.": "Deck", "ENG.": "Engine", "2ND": "2nd", "3RD": "3rd", "4TH": "4th" };
export function rankLabel(r?: string | null): string {
  if (!r) return "";
  return r
    .split(" ")
    .map((w) => (KEEP.has(w) ? w : MAP[w] || w.charAt(0) + w.slice(1).toLowerCase()))
    .join(" ");
}

export const VESSEL_TYPES = [
  "Container Ships", "Bulk Carriers", "Oil Tankers", "Chemical Tankers", "Gas Carriers (LNG/LPG)", "General Cargo",
  "Ro-Ro", "Reefer", "Passenger Ships", "Cruise Ships", "Yachts / Superyachts", "Offshore Vessels", "Tugboats",
  "Fishing Vessels", "Specialized / Other",
];

export const COUNTRY_LIST = COUNTRIES.map((c) => ({ code: c.code, name: c.name }));
export function countryName(code?: string | null): string {
  if (!code) return "";
  return COUNTRIES.find((c) => c.code === code)?.name || code;
}

export const LINK_RE = /(https?:\/\/|www\.|t\.me|wa\.me|bit\.ly|tinyurl|goo\.gl|discord\.gg|linktr\.ee)/i;
export const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
export const hasContactLeak = (t: string) => LINK_RE.test(t) || EMAIL_RE.test(t);

export const CREW_DAILY_POST_LIMIT = 5;

export function ago(iso: string): string {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "now";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h";
  const d = Math.floor(h / 24);
  if (d < 30) return d + "d";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function availabilityLabel(v?: string | null): string {
  if (v === "immediate") return "Available now";
  if (v === "1-3_months") return "In 1–3 months";
  if (v === "3+_months") return "In 3+ months";
  return "Not set";
}

export function initials(n?: string | null): string {
  return (n || "?").split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

// Department of a rank, used to colour avatars (deck blue, engine orange, catering purple).
export function deptOf(rank?: string | null): "deck" | "engine" | "catering" | "other" {
  if (!rank) return "other";
  const r = rank.toUpperCase();
  if (SHIP_RANKS["Engine Department"].includes(r) || /ENGINE|ENG\.|ETO|ELECTRIC|MOTORMAN|OILER|WIPER/.test(r)) return "engine";
  if (SHIP_RANKS["Catering Department"].includes(r) || /COOK|CHEF|STEW|MESS|GALLEY|INTERIOR|PURSER/.test(r)) return "catering";
  if (SHIP_RANKS["Deck Department"].includes(r) || /CAPTAIN|MATE|OFFICER|DECK|BOSUN|MASTER/.test(r)) return "deck";
  return "other";
}

// 🇹🇷 style flag from a two-letter country code
export function flag(code?: string | null): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...code.toUpperCase().split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

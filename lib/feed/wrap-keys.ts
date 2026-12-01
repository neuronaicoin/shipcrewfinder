// Old ShipCrewFinder pages that now open inside the new app design, at their own address.
export const WRAP_KEYS: string[] = ["about", "jobs", "tools", "blog", "blog/[slug]", "career-path", "careers", "careers/[slug]", "companies", "company/[slug]", "contact", "cookies", "crew", "crew/[slug]", "crew/[slug]/[vessel]", "cv", "fleet", "fleet/[vesselId]", "fleet/[vesselId]/[crewId]", "gdpr", "jobs/[id]", "ports/[port]/[rank]", "privacy", "radar", "requests", "salary", "salary-check", "salary/[slug]", "salary/for/[slug]", "salary/tools", "seatime", "terms", "tools/bmp5", "tools/bwm", "tools/cargo", "tools/certificates", "tools/cii-calculator", "tools/claims", "tools/colregs", "tools/distance-eta", "tools/documents", "tools/draft-survey", "tools/draft-survey-pro", "tools/emergency", "tools/enclosed-space", "tools/fatigue", "tools/flags", "tools/heavy-weather", "tools/ice-navigation", "tools/imdg", "tools/interpolation-table", "tools/ism", "tools/isps", "tools/itf", "tools/lashing", "tools/maintenance", "tools/medical", "tools/mlc", "tools/oil-record-book", "tools/port-documentation", "tools/ports", "tools/psc", "tools/solas", "tools/stability", "tools/tide", "tools/unit-converter", "tools/vetting", "tools/visa", "upgrade", "vault", "vessel-tracker", "vessel/[slug]", "vessels"];

export function matchKey(segs: string[]): { key: string; params: Record<string, string> } | null {
  const exact = segs.join("/");
  if (WRAP_KEYS.includes(exact)) return { key: exact, params: {} };
  for (const key of WRAP_KEYS) {
    const parts = key.split("/");
    if (parts.length !== segs.length) continue;
    const params: Record<string, string> = {};
    let ok = true;
    for (let i = 0; i < parts.length; i++) {
      const m = parts[i].match(/^\[(.+)\]$/);
      if (m) {
        try {
          params[m[1]] = decodeURIComponent(segs[i]);
        } catch {
          ok = false;
          break;
        }
      } else if (parts[i] !== segs[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { key, params };
  }
  return null;
}

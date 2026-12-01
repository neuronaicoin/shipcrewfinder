// Maps an old ShipCrewFinder address to the same screen inside the app (/feed). null = no app version.
// People who use the new app (/feed) never land on an old screen again: old addresses send them to
// the same thing inside the app. Search engines never carry this cookie, so every indexed page stays as it is.
export const WRAPPED = /^\/(about|blog|career-path|careers|companies|company|contact|cookies|crew|cv|fleet|gdpr|ports|privacy|radar|requests|salary|salary-check|seatime|terms|tools\/[a-z0-9-]+|upgrade|vault|vessel-tracker|vessel|vessels)(\/|$)/;
export function appPath(p: string): string | null {
  if (p === "/") return "/feed";
  if (p === "/signup") return "/feed/join";
  if (p === "/signup/crew") return "/feed/join/crew";
  if (p === "/signup/company") return "/feed/join/company";
  if (p === "/login") return "/feed/login";
  if (p === "/forgot-password") return "/feed/forgot";
  if (p.startsWith("/onboarding")) return "/feed/welcome";
  if (p === "/dashboard" || p.startsWith("/profile") || p === "/jobs/mine" || /^\/jobs\/[^/]+\/(applications|edit)$/.test(p)) return "/feed/me";
  if (p === "/jobs/new") return "/feed?compose=1";
  if (p === "/jobs") return "/feed/jobs";
  if (p === "/messages" || p.startsWith("/messages/")) return "/feed" + p;
  if (p === "/messroom" || p === "/deck") return "/feed";
  if (p === "/browse") return "/feed/crew";
  if (p.startsWith("/candidate/")) return "/feed/crew/" + p.slice(11);
  if (p === "/tools") return "/feed/explore";
  if (/^\/jobs\/[^/]+$/.test(p)) return "/feed/v" + p;
  if (WRAPPED.test(p)) return "/feed/v" + p;
  return null;
}


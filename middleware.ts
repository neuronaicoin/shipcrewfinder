import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Paths that already refreshed the Supabase session before (unchanged), plus the new app.
const SESSION_PATHS = ["/dashboard", "/onboarding", "/profile", "/jobs/mine", "/jobs/new", "/browse", "/candidate", "/panel", "/feed"];

async function withSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
      },
    },
  });
  // getSession: çerezden okur, ağ isteği yapmaz (token süresi dolmuşsa otomatik tazeler)
  await supabase.auth.getSession();
  return supabaseResponse;
}

// People who use the new app (/feed) never land on an old screen again: old addresses send them to
// the same thing inside the app. Search engines never carry this cookie, so every indexed page stays as it is.
const WRAPPED = /^\/(about|blog|career-path|careers|companies|company|contact|cookies|crew|cv|fleet|gdpr|ports|privacy|radar|requests|salary|salary-check|seatime|terms|tools\/[a-z0-9-]+|upgrade|vault|vessel-tracker|vessel|vessels)(\/|$)/;
function appPath(p: string): string | null {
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

export async function middleware(request: NextRequest) {
  const p = request.nextUrl.pathname;
  if (p === "/feed" || p.startsWith("/feed/")) {
    const res = await withSession(request);
    if (request.cookies.get("scf_app")?.value !== "1") {
      res.cookies.set("scf_app", "1", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    }
    return res;
  }
  if (request.method === "GET" && request.cookies.get("scf_app")?.value === "1") {
    const to = appPath(p);
    if (to) {
      const url = request.nextUrl.clone();
      const [path, q] = to.split("?");
      url.pathname = path;
      if (q) new URLSearchParams(q).forEach((v, k) => url.searchParams.set(k, v));
      const next = url.searchParams.get("next");
      if (next) {
        const mapped = next.startsWith("/feed") ? next : appPath(next.split("?")[0]);
        if (mapped) url.searchParams.set("next", mapped);
        else url.searchParams.delete("next");
      }
      return NextResponse.redirect(url);
    }
  }
  if (SESSION_PATHS.some((s) => p === s || p.startsWith(s + "/"))) return withSession(request);
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|api/|auth/|.*\\.[a-zA-Z0-9]+$).*)"],
};

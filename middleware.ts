import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { appPath } from "@/lib/feed/app-path";
import { matchKey } from "@/lib/feed/wrap-keys";

// Keeps the Supabase session fresh, and returns either "continue" or a rewrite to another route,
// optionally adding internal request headers (used to tell a page it is being served at its public address).
async function withSession(request: NextRequest, target?: URL, extra?: Record<string, string>) {
  const make = () => {
    const h = new Headers(request.headers);
    h.delete("x-scf-public");
    h.delete("x-scf-home");
    h.delete("x-scf-meta");
    for (const [k, v] of Object.entries(extra || {})) h.set(k, v);
    return target ? NextResponse.rewrite(target, { request: { headers: h } }) : NextResponse.next({ request: { headers: h } });
  };
  let res = make();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        res = make();
        cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // getSession: reads the cookie, no network call (refreshes an expired token automatically)
  await supabase.auth.getSession();
  return res;
}

// Paths that refreshed the session before (unchanged)
const SESSION_PATHS = ["/dashboard", "/onboarding", "/profile", "/jobs/mine", "/jobs/new", "/browse", "/candidate", "/panel"];

export async function middleware(request: NextRequest) {
  const p = request.nextUrl.pathname;

  // The app itself
  if (p === "/feed" || p.startsWith("/feed/")) return withSession(request);

  // Homepage: the new app home, at shipcrewfinder.com/ with the same title, description and FAQ as before.
  if (p === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/feed";
    return withSession(request, url, { "x-scf-home": "1" });
  }

  // Old public addresses that are now app screens: same address, same title, new design.
  const ALIAS: Record<string, [string, string]> = {
    "/signup": ["/feed/join", "signup"],
    "/signup/crew": ["/feed/join/crew", "signup-crew"],
    "/signup/company": ["/feed/join/company", "signup-company"],
    "/deck": ["/feed", "deck"],
    "/messroom": ["/feed", "messroom"],
  };
  if (ALIAS[p]) {
    const url = request.nextUrl.clone();
    url.pathname = ALIAS[p][0];
    return withSession(request, url, { "x-scf-meta": ALIAS[p][1] });
  }

  // Every content page (salary, tools, blog, vessels…) keeps its address, title and text, shown in the new design.
  const segs = p.split("/").filter(Boolean);
  if (segs.length && matchKey(segs.map((s) => { try { return decodeURIComponent(s); } catch { return s; } }).map(encodeURIComponent))) {
    const url = request.nextUrl.clone();
    url.pathname = "/feed/v" + p;
    return withSession(request, url, { "x-scf-public": "1" });
  }

  // Account screens moved into the app (sign up, log in, dashboard, messages…)
  if (request.method === "GET") {
    const to = appPath(p);
    if (to && to !== p && to.startsWith("/feed")) {
      const url = request.nextUrl.clone();
      const [path, q] = to.split("?");
      url.pathname = path;
      if (q) new URLSearchParams(q).forEach((v, k) => url.searchParams.set(k, v));
      const next = url.searchParams.get("next");
      if (next) {
        const mapped = appPath(next.split("?")[0]);
        if (mapped) url.searchParams.set("next", mapped.startsWith("/feed") ? mapped : next);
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

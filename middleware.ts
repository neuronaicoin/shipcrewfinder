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

import { appPath } from "@/lib/feed/app-path";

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

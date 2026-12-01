"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { appPath } from "@/lib/feed/app-path";

// Keeps every link inside an embedded page within the app.
function mapHref(h: string | null): string | null {
  if (!h || /^(mailto:|tel:|#|javascript:)/.test(h)) return null;
  let u: URL;
  try {
    u = new URL(h, location.origin);
  } catch {
    return null;
  }
  if (u.origin !== location.origin || u.pathname.startsWith("/feed") || u.pathname.startsWith("/api/")) return null;
  const to = appPath(u.pathname);
  if (!to) return null;
  const [p, q] = to.split("?");
  const sp = new URLSearchParams(u.search);
  if (q) new URLSearchParams(q).forEach((v, k) => sp.set(k, v));
  const s = sp.toString();
  return p + (s ? "?" + s : "") + u.hash;
}

export default function FrameLinks() {
  const router = useRouter();
  useEffect(() => {
    const root = document.querySelector(".x-frame");
    if (!root) return;
    const fix = () =>
      root.querySelectorAll("a[href]").forEach((a) => {
        const to = mapHref(a.getAttribute("href"));
        if (to) a.setAttribute("href", to);
      });
    fix();
    const mo = new MutationObserver(fix);
    mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });
    const onClick = (e: Event) => {
      const me = e as MouseEvent;
      if (me.defaultPrevented || me.button !== 0 || me.metaKey || me.ctrlKey || me.shiftKey) return;
      const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const href = a.getAttribute("href") || "";
      const to = href.startsWith("/feed") ? href : mapHref(href);
      if (!to) return;
      e.preventDefault();
      e.stopPropagation();
      router.push(to);
    };
    root.addEventListener("click", onClick, true);
    return () => {
      mo.disconnect();
      root.removeEventListener("click", onClick, true);
    };
  }, [router]);
  return null;
}

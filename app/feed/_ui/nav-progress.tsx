"use client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// The moment a link is tapped, show a moving bar and fade the old content, so the app never looks frozen.
export default function NavProgress() {
  const path = usePathname();
  const sp = useSearchParams();
  useEffect(() => {
    document.documentElement.classList.remove("x-busy");
  }, [path, sp]);
  useEffect(() => {
    const on = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !u.pathname.startsWith("/feed")) return;
      if (u.pathname === location.pathname && u.search === location.search) return;
      document.documentElement.classList.add("x-busy");
      setTimeout(() => document.documentElement.classList.remove("x-busy"), 12000);
    };
    document.addEventListener("click", on);
    return () => document.removeEventListener("click", on);
  }, []);
  return <div className="x-prog" aria-hidden />;
}

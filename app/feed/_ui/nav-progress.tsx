"use client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { haptic } from "@/lib/feed/haptic";

// The moment a link is tapped, show a moving bar and fade the old content, so the app never looks frozen.
export default function NavProgress() {
  const path = usePathname();
  const sp = useSearchParams();
  useEffect(() => {
    document.documentElement.classList.remove("x-busy");
  }, [path, sp]);
  // light haptic tick on every tap (Android vibrates; iPhone iOS 18+ plays the system tick)
  useEffect(() => {
    const f = (e: Event) => {
      const t = e.target as HTMLElement;
      if (t.closest(".scf button, .scf a, .scf label, .scf [role=button], .scf summary, .scf select")) haptic();
    };
    document.addEventListener("click", f, true);
    return () => document.removeEventListener("click", f, true);
  }, []);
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

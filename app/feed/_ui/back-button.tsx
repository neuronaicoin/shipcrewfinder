"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Ico } from "./icons";

const ROOTS = new Set(["/", "/feed", "/feed/jobs", "/feed/explore", "/feed/messages", "/feed/me", "/feed/notifications"]);

// Back arrow on every inner page: goes to the previous page, or home if the page was opened directly.
// Counts pages opened inside the app in this tab, so Back returns to the previous page instead of Home.
export function NavDepth() {
  const path = usePathname() + "?" + (useSearchParams()?.toString() || "");
  const [prev, setPrev] = useState<string | null>(null);
  useEffect(() => {
    const onPop = () => {
      try {
        sessionStorage.setItem("scf-back", "1");
        const d = Number(sessionStorage.getItem("scf-depth") || "0");
        if (d > 0) sessionStorage.setItem("scf-depth", String(d - 1));
      } catch {}
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (prev === null) {
      setPrev(path);
      return;
    }
    if (prev === path) return;
    setPrev(path);
    try {
      if (sessionStorage.getItem("scf-back") === "1") sessionStorage.removeItem("scf-back");
      else sessionStorage.setItem("scf-depth", String(Number(sessionStorage.getItem("scf-depth") || "0") + 1));
    } catch {}
  }, [path, prev]);
  return null;
}

export default function BackButton({ fallback }: { fallback?: string }) {
  const path = usePathname() || "/";
  const router = useRouter();
  if (ROOTS.has(path.replace(/\/$/, "") || "/")) return null;
  return (
    <button
      type="button"
      className="x-ib"
      aria-label="Back"
      onClick={() => {
        let depth = 0;
        try {
          depth = Number(sessionStorage.getItem("scf-depth") || "0");
        } catch {}
        if (depth > 0) router.back();
        else router.push(fallback || "/");
      }}
    >
      {Ico.back}
    </button>
  );
}

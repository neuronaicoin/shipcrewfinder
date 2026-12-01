"use client";
import { usePathname, useRouter } from "next/navigation";
import { Ico } from "./icons";

const ROOTS = new Set(["/", "/feed", "/feed/jobs", "/feed/explore", "/feed/messages", "/feed/me", "/feed/notifications"]);

// Back arrow on every inner page: goes to the previous page, or home if the page was opened directly.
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
        const internal = typeof document !== "undefined" && document.referrer.startsWith(location.origin);
        if (internal && window.history.length > 1) router.back();
        else router.push(fallback || "/");
      }}
    >
      {Ico.back}
    </button>
  );
}

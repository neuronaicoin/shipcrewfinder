"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { matchKey } from "@/lib/feed/wrap-keys";

// Pages shown in the new app design have their own navigation; hide the old global widgets there.
export default function HideInApp({ children }: { children: ReactNode }) {
  const p = usePathname() || "/";
  if (p === "/" || p === "/feed" || p.startsWith("/feed/")) return null;
  const segs = p.split("/").filter(Boolean);
  if (segs.length && matchKey(segs)) return null;
  return <>{children}</>;
}

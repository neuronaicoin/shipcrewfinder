"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

// The new app area (/app) has its own navigation; hide the old global widgets there.
export default function HideInApp({ children }: { children: ReactNode }) {
  const p = usePathname() || "/";
  if (p === "/app" || p.startsWith("/app/")) return null;
  return <>{children}</>;
}

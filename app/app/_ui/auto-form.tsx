"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

// A GET filter form that applies itself as soon as a select changes (no "Search" button needed).
export default function AutoForm({ action, children, className }: { action: string; children: ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <form
      action={action}
      className={className}
      onChange={(e) => {
        const f = e.currentTarget;
        const q = new URLSearchParams();
        new FormData(f).forEach((val, k) => {
          if (typeof val === "string" && val) q.set(k, val);
        });
        router.push(action + (q.toString() ? "?" + q.toString() : ""));
      }}
    >
      {children}
    </form>
  );
}

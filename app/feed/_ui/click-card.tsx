"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

// Tapping anywhere on a post opens it with the comment box ready (links and buttons inside keep working).
export default function ClickCard({ href, className, children }: { href?: string; className: string; children: ReactNode }) {
  const router = useRouter();
  if (!href) return <article className={className}>{children}</article>;
  return (
    <article
      className={className + " x-tap"}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest("a,button,input,textarea,select,label,form,details,summary,[role=listbox]")) return;
        if (window.getSelection()?.toString()) return;
        router.push(href);
      }}
    >
      {children}
    </article>
  );
}

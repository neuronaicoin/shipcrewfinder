"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { haptic } from "@/lib/feed/haptic";

// Pull down at the top of any app page to refresh it (works the same on iPhone and Android).
export default function PullRefresh() {
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);
  const cur = useRef(0);
  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      if (window.scrollY > 0 || busy || e.touches.length !== 1) return;
      const t = e.target as HTMLElement;
      if (t.closest("input,textarea,select,[contenteditable],.x-nopull")) return;
      start.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (start.current == null) return;
      const dy = e.touches[0].clientY - start.current;
      if (dy <= 0 || window.scrollY > 0) {
        cur.current = 0;
        setPull(0);
        return;
      }
      cur.current = Math.min(110, dy * 0.5);
      setPull(cur.current);
    };
    const onEnd = () => {
      if (start.current == null) return;
      start.current = null;
      if (cur.current >= 64) {
        setBusy(true);
        setPull(56);
        haptic(10);
        router.refresh();
        setTimeout(() => {
          setBusy(false);
          setPull(0);
        }, 1200);
      } else setPull(0);
      cur.current = 0;
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [router, busy]);
  return (
    <div
      className={"x-ptr" + (busy ? " spin" : "")}
      aria-hidden
      style={{ opacity: pull > 6 ? 1 : 0, transform: `translateY(${pull}px) rotate(${busy ? 0 : pull * 4}deg)` }}
    >
      <i />
    </div>
  );
}

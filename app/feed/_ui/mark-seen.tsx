"use client";
import { useEffect } from "react";
import { markAllRead } from "@/lib/actions/feed";

// Opening the notifications page counts as reading them: the badge goes away.
export default function MarkSeen() {
  useEffect(() => {
    const t = setTimeout(() => void markAllRead(), 600);
    return () => clearTimeout(t);
  }, []);
  return null;
}

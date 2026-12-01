"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { appPath } from "@/lib/feed/app-path";

// Keeps every link inside an embedded page within the app.
function mapHref(h: string | null): string | null {
  if (!h || /^(mailto:|tel:|#|javascript:)/.test(h)) return null;
  let u: URL;
  try {
    u = new URL(h, location.origin);
  } catch {
    return null;
  }
  if (u.origin !== location.origin || u.pathname.startsWith("/feed") || u.pathname.startsWith("/api/")) return null;
  const to = appPath(u.pathname);
  if (!to) return null;
  const [p, q] = to.split("?");
  const sp = new URLSearchParams(u.search);
  if (q) new URLSearchParams(q).forEach((v, k) => sp.set(k, v));
  const s = sp.toString();
  return p + (s ? "?" + s : "") + u.hash;
}

const lum = (c: string) => {
  const m = c.match(/[\d.]+/g);
  if (!m) return null;
  const v = m.slice(0, 3).map((x) => {
    const n = +x / 255;
    return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const solid = (c: string) => c && c !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(c);

// Old pages were drawn for a dark background; any text that ends up too faint on the app's colours is made readable.
function fixContrast(root: Element) {
  const dark = document.documentElement.getAttribute("data-scfx") === "dark";
  root.querySelectorAll<HTMLElement>("[data-cfix]").forEach((el) => {
    el.style.color = "";
    el.removeAttribute("data-cfix");
  });
  root.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent || "").trim().length > 0)) return;
    if (!el.getClientRects().length) return;
    const cs = getComputedStyle(el);
    let b: HTMLElement | null = el;
    let bg = "";
    while (b) {
      const bcs = getComputedStyle(b);
      if (bcs.backgroundImage !== "none" && b !== root) return;
      if (solid(bcs.backgroundColor)) {
        const c = bcs.backgroundColor;
        // a light tint sits on whatever is behind it: keep looking up for the real background
        if (!(/rgba/.test(c) && +(c.match(/[\d.]+/g) || [])[3] < 0.5)) {
          bg = c;
          break;
        }
      }
      b = b.parentElement;
    }
    if (!bg) bg = dark ? "rgb(0,0,0)" : "rgb(255,255,255)";
    const l1 = lum(cs.color), l2 = lum(bg);
    if (l1 == null || l2 == null) return;
    if ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) >= 3.2) return;
    const bgDark = l2 < 0.25;
    el.style.color = bgDark ? "#e7e9ea" : "#0f1419";
    el.setAttribute("data-cfix", "1");
  });
}

export default function FrameLinks() {
  const router = useRouter();
  useEffect(() => {
    const root = document.querySelector(".x-frame");
    if (!root) return;
    const fix = () =>
      root.querySelectorAll("a[href]").forEach((a) => {
        const to = mapHref(a.getAttribute("href"));
        if (to) a.setAttribute("href", to);
      });
    fix();
    let t: ReturnType<typeof setTimeout> | undefined;
    const recheck = () => {
      clearTimeout(t);
      t = setTimeout(() => fixContrast(root), 120);
    };
    recheck();
    const mt = new MutationObserver(recheck);
    mt.observe(document.documentElement, { attributes: true, attributeFilter: ["data-scfx"] });
    mt.observe(root, { subtree: true, childList: true });
    const mo = new MutationObserver(fix);
    mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });
    const onClick = (e: Event) => {
      const me = e as MouseEvent;
      if (me.defaultPrevented || me.button !== 0 || me.metaKey || me.ctrlKey || me.shiftKey) return;
      const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const href = a.getAttribute("href") || "";
      const to = href.startsWith("/feed") ? href : mapHref(href);
      if (!to) return;
      e.preventDefault();
      e.stopPropagation();
      router.push(to);
    };
    root.addEventListener("click", onClick, true);
    return () => {
      mo.disconnect();
      mt.disconnect();
      clearTimeout(t);
      root.removeEventListener("click", onClick, true);
    };
  }, [router]);
  return null;
}

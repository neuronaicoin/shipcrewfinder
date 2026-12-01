import "server-only";
import { headers } from "next/headers";
import type { Metadata } from "next";

// Pages of the app that also answer at an old public address (/signup, /deck…): when reached that way they
// carry exactly the old page's title, description and canonical and stay indexable; under /feed they are noindex.
export async function publicMeta(load: () => Promise<{ metadata?: Metadata }>, key: string): Promise<Metadata> {
  const h = await headers();
  const meta = (await load()).metadata || {};
  if (h.get("x-scf-meta") === key) return { ...meta, robots: meta.robots ?? { index: true, follow: true } };
  return { ...meta, robots: { index: false, follow: true } };
}

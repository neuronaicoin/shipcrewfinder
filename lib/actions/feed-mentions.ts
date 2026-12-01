"use server";
import { createClient } from "@/lib/supabase/server";

export type Person = { id: string; kind: string; name: string; rank: string | null; nationality: string | null; avatar: string | null };

// People you can tag with @ (public seafarers and companies; never yourself).
export async function searchPeople(q: string): Promise<Person[]> {
  const t = (q || "").trim().slice(0, 40);
  if (t.length < 2) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("feed_people_search", { q: t });
  return (data || []) as Person[];
}

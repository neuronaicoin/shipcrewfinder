"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { syncFeed } from "@/lib/feed/sync";
import { revalidatePath } from "next/cache";
import {
  updateCrewRank, updateCrewExperience, updateCrewNationality, uploadCrewCV, completeCrewOnboarding,
  updateCompanyInfo, updateCompanyHiring, completeCompanyOnboarding,
} from "@/lib/actions/profile";

export type AuthState = { error?: string; verify?: boolean; sent?: boolean };
const g = (f: FormData, k: string) => ((f.get(k) as string) || "").trim();
const safeNext = (n: string) => (/^\/(?![\/\\])/.test(n) && !/^\/(login|signup)/.test(n) ? n : "/");

// The existing onboarding actions end with a redirect to the old screens; run them for their logic
// (profile, referral rewards, welcome email, Crew Board post) and keep the user inside the app.
async function run(fn: (f: FormData) => Promise<void>, f: FormData): Promise<string | null> {
  try {
    await fn(f);
    return null;
  } catch (e) {
    const digest = (e as { digest?: unknown })?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) {
      const url = digest.split(";").slice(2, -2).join(";");
      return /error=/.test(url) ? url : null;
    }
    throw e;
  }
}

export async function feedLogin(_: AuthState, f: FormData): Promise<AuthState> {
  const email = g(f, "email");
  const password = (f.get("password") as string) || "";
  if (!email || !password) return { error: "Enter your email and password." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: /confirm/i.test(error.message) ? "Please confirm your email first. Check your inbox." : "Wrong email or password." };
  revalidatePath("/", "layout");
  redirect(safeNext(g(f, "next")));
}

export async function feedJoin(_: AuthState, f: FormData): Promise<AuthState> {
  const kind = g(f, "kind") === "company" ? "company" : "crew";
  const email = g(f, "email");
  const password = (f.get("password") as string) || "";
  const name = g(f, "name");
  const companyName = g(f, "companyName");
  const crewType = g(f, "crewType") === "yacht" ? "yacht" : "seafarer";
  if (!email || !password || !name || (kind === "company" && !companyName)) return { error: "Please fill in all fields." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  const supabase = await createClient();

  let referredBy: string | null = null;
  const ref = g(f, "ref").toUpperCase();
  if (kind === "crew" && ref) {
    const { data: o } = await supabase.from("profiles").select("id, user_type").eq("referral_code", ref).maybeSingle();
    if (o && ["seafarer", "yacht"].includes(o.user_type as string)) referredBy = o.id as string;
  }
  const userType = kind === "company" ? "company" : crewType;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name, user_type: userType, ...(kind === "company" ? { company_name: companyName } : {}) } },
  });
  if (error) return { error: /registered|exists/i.test(error.message) ? "This email already has an account. Log in instead." : error.message };
  if (!data.user) return { error: "Could not create the account. Please try again." };
  await supabase.from("profiles").insert({
    id: data.user.id, user_type: userType, full_name: name, email, visibility: "hidden",
    ...(kind === "crew" && referredBy && referredBy !== data.user.id ? { referred_by: referredBy } : {}),
  });
  if (kind === "company") await supabase.from("company_details").insert({ id: data.user.id, company_name: companyName });
  if (!data.session) return { verify: true };
  await supabase.auth.signInWithPassword({ email, password });
  revalidatePath("/", "layout");
  redirect("/feed/welcome");
}

export async function feedForgot(_: AuthState, f: FormData): Promise<AuthState> {
  const email = g(f, "email");
  if (!email) return { error: "Enter your email." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: "https://shipcrewfinder.com/update-password" });
  return { sent: true };
}

export async function feedFinishCrew(_: AuthState, f: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/feed/login");
  if (!g(f, "rank")) return { error: "Choose your rank." };
  if (!g(f, "experience")) return { error: "Choose your experience." };
  if (!g(f, "availability")) return { error: "Choose when you are available." };
  for (const step of [updateCrewRank, updateCrewExperience, updateCrewNationality] as const) {
    const bad = await run(step, f);
    if (bad) return { error: "Please check the form and try again." };
  }
  const cv = f.get("cv") as File | null;
  if (cv && cv.size > 0) {
    if (cv.type !== "application/pdf") return { error: "CV must be a PDF file." };
    if (cv.size > 5 * 1024 * 1024) return { error: "CV is larger than 5 MB." };
    const bad = await run(uploadCrewCV, f);
    if (bad) return { error: "CV upload failed. You can add it later from your profile." };
  }
  const bad = await run(completeCrewOnboarding, f);
  if (bad) return { error: "Please check the form and try again." };
  revalidatePath("/", "layout");
  try {
    await syncFeed(true);
  } catch {
    /* the welcome post also goes out on the next Home visit */
  }
  redirect("/feed?welcome=1");
}

export async function feedFinishCompany(_: AuthState, f: FormData): Promise<AuthState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/feed/login");
  if (!g(f, "country") || !g(f, "companyType") || !g(f, "companySize")) return { error: "Please fill in country, company type and size." };
  for (const step of [updateCompanyInfo, updateCompanyHiring, completeCompanyOnboarding] as const) {
    const bad = await run(step, f);
    if (bad) return { error: "Please check the form and try again." };
  }
  revalidatePath("/", "layout");
  try {
    await syncFeed(true);
  } catch {
    /* the welcome post also goes out on the next Home visit */
  }
  redirect("/feed?welcome=1");
}

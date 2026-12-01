"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { feedLogin, feedJoin, feedForgot, feedFinishCrew, feedFinishCompany, type AuthState } from "@/lib/actions/feed-auth";
import { RankSelect } from "./composer";
import { COUNTRY_LIST, VESSEL_TYPES, RANK_GROUPS, rankLabel } from "@/lib/feed/constants";

function next(e: React.MouseEvent<HTMLButtonElement>, set: (n: number) => void) {
  const box = e.currentTarget.parentElement;
  const bad = box ? Array.from(box.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select")).find((el) => !el.checkValidity()) : null;
  if (bad) {
    bad.reportValidity();
    return;
  }
  set(1);
  window.scrollTo({ top: 0 });
}

const Err = ({ s }: { s: AuthState }) => (s.error ? <p className="x-err" role="alert" style={{ margin: 0 }}>{s.error}</p> : null);

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [s, act, pending] = useActionState<AuthState, FormData>(feedLogin, {});
  return (
    <form action={act} className="x-form">
      <h2 className="x-big">Log in to ShipCrewFinder</h2>
      {notice && <p className="x-note gd" style={{ margin: 0 }}>{notice}</p>}
      <input type="hidden" name="next" value={next} />
      <label>Email<input type="email" name="email" autoComplete="email" required /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
      <Err s={s} />
      <button className="x-btn w" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
      <p style={{ textAlign: "center", margin: 0 }}>
        <Link href="/feed/forgot" style={{ color: "var(--ac)", fontWeight: 700 }}>Forgot password?</Link>
      </p>
      <p style={{ textAlign: "center", margin: 0, color: "var(--mu)" }}>
        New here? <Link href="/feed/join" style={{ color: "var(--ac)", fontWeight: 700 }}>Join free</Link>
      </p>
    </form>
  );
}

export function JoinForm({ kind, refCode }: { kind: "crew" | "company"; refCode?: string }) {
  const [s, act, pending] = useActionState<AuthState, FormData>(feedJoin, {});
  if (s.verify)
    return (
      <div className="x-empty">
        <b>Check your email</b>
        We sent you a confirmation link. Open it, then log in to finish your profile.
        <br />
        <br />
        <Link className="x-btn" href="/feed/login">Go to log in</Link>
      </div>
    );
  return (
    <form action={act} className="x-form">
      <h2 className="x-big">{kind === "company" ? "Create your company account" : "Create your free seafarer profile"}</h2>
      <p style={{ color: "var(--mu)", margin: 0 }}>{kind === "company" ? "Post jobs and find verified crew. Takes 1 minute." : "Free forever. Companies contact you directly, 0% commission."}</p>
      <input type="hidden" name="kind" value={kind} />
      {refCode && <input type="hidden" name="ref" value={refCode} />}
      {kind === "crew" && (
        <div className="x-chips" role="radiogroup" aria-label="Crew type">
          <label className="x-chip" style={{ flex: 1, justifyContent: "center" }}>
            <input type="radio" name="crewType" value="seafarer" defaultChecked /> Ship crew
          </label>
          <label className="x-chip" style={{ flex: 1, justifyContent: "center" }}>
            <input type="radio" name="crewType" value="yacht" /> Yacht crew
          </label>
        </div>
      )}
      {kind === "company" && <label>Company name<input name="companyName" required maxLength={120} autoComplete="organization" /></label>}
      <label>{kind === "company" ? "Your name" : "Full name"}<input name="name" required maxLength={80} autoComplete="name" /></label>
      <label>Email<input type="email" name="email" required autoComplete="email" /></label>
      <label>Password<input type="password" name="password" required minLength={8} autoComplete="new-password" /><small>At least 8 characters</small></label>
      <Err s={s} />
      <button className="x-btn gd w" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
      <p style={{ textAlign: "center", margin: 0, color: "var(--mu)", fontSize: 13 }}>
        By joining you accept the <Link href="/feed/v/terms" style={{ textDecoration: "underline" }}>Terms</Link> and <Link href="/feed/v/privacy" style={{ textDecoration: "underline" }}>Privacy Policy</Link>.
      </p>
      <p style={{ textAlign: "center", margin: 0, color: "var(--mu)" }}>
        Already a member? <Link href="/feed/login" style={{ color: "var(--ac)", fontWeight: 700 }}>Log in</Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [s, act, pending] = useActionState<AuthState, FormData>(feedForgot, {});
  if (s.sent)
    return (
      <div className="x-empty">
        <b>Check your email</b>If an account exists, we sent a link to set a new password.
        <br />
        <br />
        <Link className="x-btn" href="/feed/login">Back to log in</Link>
      </div>
    );
  return (
    <form action={act} className="x-form">
      <h2 className="x-big">Reset your password</h2>
      <label>Email<input type="email" name="email" required autoComplete="email" /></label>
      <Err s={s} />
      <button className="x-btn w" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}

const EXP = [["0-1", "Just starting (0–1 year)"], ["1-3", "1–3 years"], ["3+", "3–5 years"], ["5+", "5–10 years"], ["10+", "10–20 years"], ["20+", "20+ years"]];
const ENG = [["basic", "Basic"], ["intermediate", "Intermediate"], ["advanced", "Advanced"], ["fluent", "Fluent"], ["native", "Native"]];

export function WelcomeCrew({ yacht, name }: { yacht: boolean; name: string }) {
  const [s, act, pending] = useActionState<AuthState, FormData>(feedFinishCrew, {});
  const [step, setStep] = useState(0);
  return (
    <form action={act} className="x-form">
      <div className="x-steps" style={{ padding: 0 }}>{[0, 1].map((i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <h2 className="x-big">Welcome aboard, {name.split(" ")[0]}</h2>
      <p style={{ color: "var(--mu)", margin: 0 }}>Two quick steps and companies can find you.</p>
      <div style={{ display: step === 0 ? "contents" : "none" }}>
        <label>{yacht ? "Position" : "Rank"}<RankSelect name="rank" only={yacht ? "yacht" : "ship"} required /></label>
        <label>Experience
          <select name="experience" required defaultValue="">
            <option value="" disabled>Choose</option>
            {EXP.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <div className="x-two">
          <label>Nationality
            <select name="nationality" required defaultValue="">
              <option value="" disabled>Choose</option>
              {COUNTRY_LIST.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          </label>
          <label>English level
            <select name="englishLevel" defaultValue="intermediate">
              {ENG.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        <button type="button" className="x-btn w" onClick={(e) => next(e, setStep)}>Next</button>
      </div>
      <div style={{ display: step === 1 ? "contents" : "none" }}>
        <label>When are you available?
          <select name="availability" required defaultValue="">
            <option value="" disabled>Choose</option>
            <option value="0-1">Now or within 1 month</option>
            <option value="1-3">In 1–3 months</option>
            <option value="3+">In 3+ months</option>
          </select>
        </label>
        <label>Phone / WhatsApp<input name="phone" inputMode="tel" maxLength={40} placeholder="+90 555 123 4567" /><small>Only companies you allow can see it.</small></label>
        <label>CV (PDF, optional)<input type="file" name="cv" accept="application/pdf" /></label>
        <Err s={s} />
        <div className="x-two">
          <button type="button" className="x-btn ln" onClick={() => setStep(0)}>Back</button>
          <button className="x-btn gd" disabled={pending}>{pending ? "Saving…" : "Finish"}</button>
        </div>
      </div>
    </form>
  );
}

const TYPES = [["shipowner", "Shipowner / Operator"], ["ship_management", "Ship Management Company"], ["crewing_agency", "Crewing Agency"], ["shipyard", "Shipyard / Repair Facility"], ["offshore", "Offshore / Oil & Gas"], ["cruise", "Cruise Line"], ["yacht", "Yacht / Superyacht Operator"], ["service_provider", "Maritime Service Provider"], ["other", "Other"]];
const SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"];

export function WelcomeCompany({ name }: { name: string }) {
  const [s, act, pending] = useActionState<AuthState, FormData>(feedFinishCompany, {});
  const [step, setStep] = useState(0);
  return (
    <form action={act} className="x-form">
      <div className="x-steps" style={{ padding: 0 }}>{[0, 1].map((i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <h2 className="x-big">Welcome, {name}</h2>
      <p style={{ color: "var(--mu)", margin: 0 }}>Tell seafarers who you are. Two quick steps.</p>
      <div style={{ display: step === 0 ? "contents" : "none" }}>
        <div className="x-two">
          <label>Company type
            <select name="companyType" required defaultValue="">
              <option value="" disabled>Choose</option>
              {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>Company size
            <select name="companySize" required defaultValue="">
              <option value="" disabled>Choose</option>
              {SIZES.map((v) => <option key={v} value={v}>{v} employees</option>)}
            </select>
          </label>
        </div>
        <label>Headquarters country
          <select name="country" required defaultValue="">
            <option value="" disabled>Choose</option>
            {COUNTRY_LIST.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </label>
        <label>Website (optional)<input name="website" inputMode="url" placeholder="https://yourcompany.com" maxLength={200} /></label>
        <button type="button" className="x-btn w" onClick={(e) => next(e, setStep)}>Next</button>
      </div>
      <div style={{ display: step === 1 ? "contents" : "none" }}>
        <b style={{ fontSize: 14 }}>Vessel types you operate</b>
        <div className="x-chips">
          {VESSEL_TYPES.map((v) => (
            <label key={v} className="x-chip x-chk"><input type="checkbox" name="fleetTypes" value={v} /> {v}</label>
          ))}
        </div>
        <b style={{ fontSize: 14 }}>Ranks you usually hire</b>
        <div className="x-chips">
          {RANK_GROUPS.filter((g) => g.label.startsWith("Ship")).flatMap((g) => g.ranks).slice(0, 25).map((r) => (
            <label key={r} className="x-chip x-chk"><input type="checkbox" name="hiringRanks" value={r} /> {rankLabel(r)}</label>
          ))}
        </div>
        <label>About your company (optional)<textarea name="description" maxLength={1500} placeholder="Fleet, trading areas, why crew like working with you" /></label>
        <label>Contact phone (optional)<input name="contactPhone" inputMode="tel" maxLength={40} /></label>
        <Err s={s} />
        <div className="x-two">
          <button type="button" className="x-btn ln" onClick={() => setStep(0)}>Back</button>
          <button className="x-btn gd" disabled={pending}>{pending ? "Saving…" : "Finish"}</button>
        </div>
      </div>
    </form>
  );
}

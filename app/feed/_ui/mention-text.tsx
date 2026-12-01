import Link from "next/link";
import type { Author } from "@/lib/feed/data";

// Shows text with @tagged people as links to their profiles.
export default function MentionText({ text, people }: { text: string; people?: Author[] }) {
  const ps = (people || []).filter((p) => p.name).sort((a, b) => b.name.length - a.name.length);
  if (!ps.length || !text.includes("@")) return <>{text}</>;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("@(" + ps.map((p) => esc(p.name)).join("|") + ")", "g");
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const who = ps.find((p) => p.name === m![1])!;
    out.push(text.slice(last, m.index));
    out.push(
      <Link key={m.index} className="x-mention" href={(who.kind === "company" ? "/feed/c/" : "/feed/crew/") + who.id}>
        @{who.name}
      </Link>,
    );
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}

import type { Profile } from "@/lib/feed/data";
import { countryName, rankLabel } from "@/lib/feed/constants";
import Av from "./avatar";
import ImagePick from "./image-pick";

// Profile top: banner, picture, name, short bio, followers. On your own profile you can change the pictures.
export default function ProfileHead({ p, name, sub, mine, children }: { p: Profile; name?: string; sub?: string; mine?: boolean; children?: React.ReactNode }) {
  const line = sub ?? (p.kind === "company" ? ["Company", p.country ? countryName(p.country) : ""].filter(Boolean).join(" · ") : [rankLabel(p.rank) || "Seafarer", p.nationality ? countryName(p.nationality) : ""].filter(Boolean).join(" · "));
  return (
    <div className="x-prof">
      <div className="x-banner" style={p.banner ? { backgroundImage: `url("${p.banner}")` } : undefined}>
        {mine && <ImagePick kind="banner" label={p.banner ? "Change cover" : "Add cover photo"} className="x-pick-btn bn" />}
      </div>
      <div className="x-prow">
        <div className="x-pav">
          <Av name={name || p.name} src={p.avatar} cls={"xxl" + (p.kind === "company" ? " n" : "")} />
          {mine && <ImagePick kind="avatar" label={p.avatar ? "Change photo" : p.kind === "company" ? "Add logo" : "Add photo"} className="x-pick-btn av" />}
        </div>
        <div className="x-pact">{children}</div>
      </div>
      <div className="x-pinfo">
        <h2>{name || p.name}</h2>
        <span className="x-psub">{line}</span>
        {p.bio && <p className="x-pbio">{p.bio}</p>}
        <div className="x-pcount">
          <span>
            <b>{p.followers}</b> follower{p.followers === 1 ? "" : "s"}
          </span>
          <span>
            <b>{p.following}</b> following
          </span>
        </div>
      </div>
    </div>
  );
}

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HomeContent from "@/app/components/home-content";
import DeckRail from "@/app/components/deck-rail";
import MessRoomBox from "@/app/components/mess-room-box";
import PopularSearches from "@/app/components/popular-searches";
import LiveActivityStrip from "@/app/components/live-activity-strip";
import AiProfilePromo from "@/app/components/ai-profile-promo";
import VesselTrackerPromo from "@/app/components/vessel-tracker-promo";
import { pageMeta, jsonLd } from "@/lib/seo";

export const metadata = pageMeta({
  title: "ShipCrewFinder — Global Maritime Career Platform",
  description:
    "Verified seafarers and shipping companies, connected directly. Jobs, CV builder, sea time tracker, live crew chat — 0% commission, ever.",
  path: "/",
});

import { homeFaqSchema } from "@/lib/home-faqs";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(homeFaqSchema) }} />
    <HomeContent
      topSlot={<VesselTrackerPromo />}
      deckSlot={
        <>
          <DeckRail />
          <AiProfilePromo />
          <LiveActivityStrip />
          <MessRoomBox messStatus={sp.mess} />
          <PopularSearches />
        </>
      }
    />
    </>
  );
}

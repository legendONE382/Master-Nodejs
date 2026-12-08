import { redirect } from "next/navigation";
import { GameClient } from "@/components/game/GameClient";
import { getSessionUser } from "@/lib/auth";
import { ensureGameProfile } from "@/lib/progress";
import { getGameState } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function GamePage({
  searchParams,
}: {
  searchParams: Promise<{ quest?: string; region?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/game");
  await ensureGameProfile(user.id, user.avatar);
  const state = await getGameState(user.id);
  const params = await searchParams;
  return (
    <GameClient
      initialState={state}
      user={{ name: user.name, role: user.role }}
      initialSettings={user.settings}
      initialQuestSlug={params.quest ?? null}
      initialRegionSlug={params.region ?? null}
    />
  );
}

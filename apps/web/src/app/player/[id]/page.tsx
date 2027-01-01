"use client";

import { useParams } from "next/navigation";
import { AuthGuard } from "@/components/auth-guard";
import { PlayerProfile } from "@/components/player-profile";
import { useI18n } from "@/providers/i18n-provider";
import { PageHeader, StickyHeader } from "@/components/ui/page-header";

function PlayerContent() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();

  return (
    <div className="mx-auto w-full max-w-lg px-6 pb-6 pt-14">
      <StickyHeader className="-mx-6 px-6">
        <PageHeader back title={t("nav.profile")} />
      </StickyHeader>
      <PlayerProfile playerId={id} />
    </div>
  );
}

export default function PlayerPage() {
  return (
    <AuthGuard>
      <PlayerContent />
    </AuthGuard>
  );
}

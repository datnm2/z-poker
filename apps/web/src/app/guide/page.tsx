"use client";

import { useI18n } from "@/providers/i18n-provider";
import { useAuth } from "@/providers/auth-provider";
import { BottomNav } from "@/components/bottom-nav";
import { PageHeader } from "@/components/ui/page-header";
import { QuickStart } from "./quick-start";
import { GuideTabs } from "./guide-tabs";

export default function GuidePage() {
  const { t } = useI18n();
  const { isLoggedIn, signInWithGoogle } = useAuth();

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-safe-nav pt-16">
      <PageHeader backHref="/" title={t("guide.title")} />

      {!isLoggedIn && (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-card px-4 py-3">
          <p className="text-sm text-muted">{t("guide.signInPrompt")}</p>
          <button
            onClick={signInWithGoogle}
            className="ml-4 min-h-11 shrink-0 rounded-full bg-accent px-4 text-xs font-bold text-accent-contrast transition hover:brightness-110 active:scale-95"
          >
            {t("guide.signInBtn")}
          </button>
        </div>
      )}

      <QuickStart />
      <GuideTabs />

      <BottomNav />
    </div>
  );
}

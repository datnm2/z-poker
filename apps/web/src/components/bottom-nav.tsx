"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/providers/i18n-provider";
import { useAuth } from "@/providers/auth-provider";
import type { TranslationKey } from "@/i18n/translations";

/** Icon exported from Figma, tinted with the current text colour. */
function MaskIcon({ src }: { src: string }) {
  const mask = `url(${src}) center / contain no-repeat`;
  return <span aria-hidden className="h-6 w-6 bg-current" style={{ mask, WebkitMask: mask }} />;
}

// Figma order: Play match, Leaderboard, [Guide], Profile.
const tabs: {
  href: string;
  labelKey: TranslationKey;
  icon: React.ReactNode;
  requiresAuth?: boolean;
}[] = [
  {
    href: "/play",
    labelKey: "nav.play",
    requiresAuth: true,
    icon: <MaskIcon src="/figma/nav-play.png" />,
  },
  {
    href: "/",
    labelKey: "nav.leaderboard",
    requiresAuth: true,
    icon: <MaskIcon src="/figma/nav-leaderboard.png" />,
  },
  {
    href: "/guide",
    labelKey: "nav.guide",
    icon: (
      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M11 6.6C9.6 5.2 7.7 4.5 5.5 4.5c-1.2 0-2.3.2-3.2.7a.9.9 0 0 0-.5.8v12.3c0 .7.7 1.1 1.3.8.7-.3 1.5-.5 2.4-.5 2 0 3.8.6 5.5 2V6.6Zm2 14c1.7-1.4 3.5-2 5.5-2 .9 0 1.7.2 2.4.5.6.3 1.3-.1 1.3-.8V6a.9.9 0 0 0-.5-.8c-.9-.5-2-.7-3.2-.7-2.2 0-4.1.7-5.5 2.1v14Z" />
      </svg>
    ),
  },
  {
    href: "/profile",
    labelKey: "nav.profile",
    requiresAuth: true,
    icon: <MaskIcon src="/figma/nav-profile.png" />,
  },
];

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { isLoggedIn } = useAuth();

  const visibleTabs = tabs.filter((tab) => !tab.requiresAuth || isLoggedIn);

  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
      <div className="pointer-events-auto mx-auto flex max-w-md rounded-full bg-card px-3 py-2 shadow-[0_8px_30px_-8px_rgba(0,0,0,0.55)]">
        {visibleTabs.map((tab) => {
          const isActive =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-full text-xs transition active:scale-95 ${
                isActive ? "font-semibold text-foreground" : "text-nav-idle hover:text-foreground"
              }`}
            >
              {tab.icon}
              <span className="max-w-full truncate">{t(tab.labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

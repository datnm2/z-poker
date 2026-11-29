"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/providers/i18n-provider";

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Show the round back button, returning through history. */
  back?: boolean;
  /** Show the back button as a link to a fixed destination instead. */
  backHref?: string;
  /** Right-aligned controls, e.g. a share button. */
  actions?: ReactNode;
  className?: string;
}

const BACK =
  "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-tile text-foreground backdrop-blur transition active:scale-95";

const Chevron = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

export function PageHeader({ title, subtitle, back = false, backHref, actions, className = "" }: Props) {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <header className={`flex items-center gap-3 ${className}`}>
      {backHref ? (
        <Link href={backHref} aria-label={t("back")} className={BACK}>
          <Chevron />
        </Link>
      ) : (
        back && (
          <button
            type="button"
            // Opened directly (no history to return to): go home instead.
            onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
            aria-label={t("back")}
            className={BACK}
          >
            <Chevron />
          </button>
        )
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-bold">{title}</h1>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/**
 * Pins a header while the page scrolls, so the way back stays in reach. Sits
 * above the app top bar. Pass the page's side padding as `-mx-N px-N`.
 */
export function StickyHeader({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div
      className={`sticky top-0 z-50 mb-3 bg-background pb-3 pt-[max(0.5rem,env(safe-area-inset-top,0px))] ${className}`}
    >
      {children}
    </div>
  );
}

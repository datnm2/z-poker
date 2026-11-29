"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type ErrorStateProps = {
  message?: string | null;
  status?: number;
  onRetry?: () => void;
  fullscreen?: boolean;
};

export function ErrorState({ message, status, onRetry, fullscreen }: ErrorStateProps) {
  const { t } = useI18n();
  const { signOut } = useAuth();
  const router = useRouter();
  const isUnauthorized = status === 401;

  const handleLogin = async () => {
    await signOut();
    router.push("/login");
  };

  const content = (
    <Card className="flex w-full max-w-sm flex-col items-center gap-4 px-6 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-surface text-2xl">
        {isUnauthorized ? "🔒" : "⚠️"}
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">
          {isUnauthorized ? t("error.unauthorized") : t("error.loadFailed")}
        </p>
        <p className="text-xs text-muted">
          {message ?? (isUnauthorized ? t("error.unauthorizedHint") : t("error.loadFailedHint"))}
        </p>
      </div>
      {isUnauthorized ? (
        <Button onClick={handleLogin} className="w-full">
          {t("error.goToLogin")}
        </Button>
      ) : (
        onRetry && (
          <Button onClick={onRetry} className="w-full">
            {t("error.retry")}
          </Button>
        )
      )}
    </Card>
  );

  if (fullscreen) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        {content}
      </div>
    );
  }

  return <div className="flex justify-center px-4 py-8">{content}</div>;
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { Spinner } from "@/components/ui/feedback";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, error } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10">
          <Spinner />
        </div>
        <p className="text-sm text-muted-foreground">Restoring your session…</p>
      </div>
    );
  }

  if (!user) {
    const message =
      error instanceof Error && error.message.includes("API")
        ? error.message
        : "Your session has expired. Redirecting to sign in…";
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <Spinner className="border-destructive" />
        </div>
        <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      </div>
    );
  }

  return <>{children}</>;
}

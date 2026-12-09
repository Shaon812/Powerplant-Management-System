"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, LogOut, MonitorSmartphone, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiDelete, apiGet, apiPost } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { formatDate, fromNow, initials } from "@/lib/format";
import { asArray, text } from "@/lib/rows";

export default function ProfilePage() {
  const { user, logoutAll, reload } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const payload = await apiGet<{ data: unknown }>("/auth/sessions");
      return asArray(payload.data);
    },
  });

  const checks = [
    { label: "At least 12 characters", ok: newPassword.length >= 12 },
    { label: "Upper and lower case", ok: /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword) },
    { label: "At least one number", ok: /[0-9]/.test(newPassword) },
    { label: "At least one symbol", ok: /[^A-Za-z0-9]/.test(newPassword) },
  ];

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match");
      return;
    }
    if (!checks.every((check) => check.ok)) {
      toast.error("The new password does not meet the policy");
      return;
    }
    setBusy(true);
    try {
      await apiPost("/auth/change-password", { currentPassword, newPassword });
      toast.success("Password changed — please sign in again");
      queryClient.clear();
      router.replace("/login");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not change the password");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id: string) => {
    try {
      await apiDelete(`/auth/sessions/${id}`);
      toast.success("Session revoked");
      await queryClient.invalidateQueries({ queryKey: ["sessions"] });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not revoke the session");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Profile & sessions" description="Account identity, active sessions and password policy." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/15 text-base font-semibold text-primary">
                {initials(user?.firstName, user?.lastName)}
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <div className="space-y-1 border-t border-border pt-3 text-xs">
              <p className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge tone="green">{user?.status}</Badge>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-muted-foreground">Roles</span>
                <span className="max-w-[60%] truncate text-right">{user?.roles.join(", ")}</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-muted-foreground">Plant scope</span>
                <span>{user?.isSuperAdmin ? "All plants" : `${user?.plantIds.length ?? 0} plants`}</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-muted-foreground">Permissions</span>
                <span>{user?.permissions.length ?? 0}</span>
              </p>
            </div>
            <Button variant="outline" size="sm" className="w-full" onClick={() => void reload()}>
              <ShieldCheck className="size-3.5" /> Refresh access
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Active sessions</CardTitle>
            <CardDescription>Refresh-token sessions for this account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {sessionsQuery.isLoading ? <Skeleton className="h-20" /> : null}
            {sessionsQuery.data?.length === 0 ? (
              <p className="text-xs text-muted-foreground">No active sessions.</p>
            ) : null}
            {sessionsQuery.data?.map((session) => (
              <div key={session.id} className="flex flex-wrap items-center gap-2 rounded-md border border-border/70 px-3 py-2">
                <MonitorSmartphone className="size-4 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs">{text(session, "userAgent", "Unknown client")}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {text(session, "ip", "no IP")} · last used {fromNow(session.lastUsedAt)} · expires{" "}
                    {formatDate(session.expiresAt, "dd MMM yyyy")}
                  </p>
                </div>
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => void revoke(session.id)}>
                  Revoke
                </Button>
              </div>
            ))}
            <div className="flex justify-end border-t border-border pt-3">
              <Button variant="outline" size="sm" onClick={() => void logoutAll()}>
                <LogOut className="size-3.5" /> Sign out everywhere
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1.5">
            <KeyRound className="size-4" /> Change password
          </CardTitle>
          <CardDescription>All sessions are revoked after a password change.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <div className="grid gap-1 sm:grid-cols-2">
                {checks.map((check) => (
                  <p key={check.label} className={check.ok ? "text-[11px] text-emerald-600" : "text-[11px] text-muted-foreground"}>
                    {check.ok ? "✓" : "○"} {check.label}
                  </p>
                ))}
              </div>
            </div>
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" size="sm" loading={busy}>
                Change password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

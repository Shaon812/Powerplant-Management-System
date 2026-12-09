"use client";

import * as React from "react";
import Link from "next/link";
import { LogOut, ShieldOff, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/auth-provider";
import { initials } from "@/lib/format";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/menu";

export function UserMenu() {
  const { user, logout, logoutAll } = useAuth();

  if (!user) return null;

  return (
    <Menu
      trigger={
        <button
          type="button"
          className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2.5 text-left text-xs shadow-sm transition-colors hover:bg-accent"
          aria-label="User menu"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
            {initials(user.firstName, user.lastName)}
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block max-w-32 truncate font-medium">
              {user.firstName} {user.lastName}
            </span>
            <span className="block max-w-32 truncate text-[10px] text-muted-foreground">
              {user.roles[0] ?? user.email}
            </span>
          </span>
        </button>
      }
    >
      <MenuLabel>{user.email}</MenuLabel>
      <MenuSeparator />
      <Link href="/profile" className="block">
        <MenuItem>
          <UserRound className="size-3.5" /> Profile & sessions
        </MenuItem>
      </Link>
      <MenuSeparator />
      <MenuItem
        destructive
        onClick={async () => {
          try {
            await logout();
            toast.success("Signed out");
          } catch {
            toast.error("Sign out failed");
          }
        }}
      >
        <LogOut className="size-3.5" /> Sign out
      </MenuItem>
      <MenuItem
        destructive
        onClick={async () => {
          try {
            await logoutAll();
            toast.success("All sessions revoked");
          } catch {
            toast.error("Could not revoke all sessions");
          }
        }}
      >
        <ShieldOff className="size-3.5" /> Sign out everywhere
      </MenuItem>
    </Menu>
  );
}

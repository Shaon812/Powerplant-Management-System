"use client";

import * as React from "react";
import { Menu as MenuIcon, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlantSwitcher } from "./plant-switcher";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

export function Topbar({
  onMenuOpen,
  onSearchOpen,
}: {
  onMenuOpen: () => void;
  onSearchOpen: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/85 px-3 backdrop-blur sm:px-4">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuOpen} aria-label="Open navigation">
        <MenuIcon className="size-5" />
      </Button>

      <button
        type="button"
        onClick={onSearchOpen}
        className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-xs text-muted-foreground shadow-sm transition-colors hover:bg-accent sm:max-w-xs"
      >
        <Search className="size-3.5" />
        <span className="flex-1 truncate">Search everything…</span>
        <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        <div className="hidden md:block">
          <PlantSwitcher />
        </div>
        <ThemeToggle />
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}

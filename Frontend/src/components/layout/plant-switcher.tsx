"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Factory } from "lucide-react";
import { usePlant } from "@/providers/plant-provider";
import { Menu, MenuItem, MenuLabel, MenuSeparator } from "@/components/ui/menu";
import { cn } from "@/lib/cn";

export function PlantSwitcher() {
  const { plants, plant, plantId, setPlantId, canSeeAllPlants, loading } = usePlant();

  return (
    <Menu
      align="left"
      className="w-72"
      trigger={
        <button
          type="button"
          className="flex h-9 max-w-[260px] items-center gap-2 rounded-md border border-input bg-card px-2.5 text-left text-xs shadow-sm transition-colors hover:bg-accent"
          aria-label="Switch plant"
        >
          <Factory className="size-4 text-primary" />
          <span className="min-w-0 flex-1 truncate">
            <span className="block truncate font-medium">
              {plant ? plant.name : canSeeAllPlants ? "All plants" : "Select plant"}
            </span>
            <span className="block truncate text-[10px] text-muted-foreground">
              {loading ? "Loading scope…" : plant ? `${plant.code} · ${plant.timezone}` : "Portfolio view"}
            </span>
          </span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      }
    >
      <MenuLabel>Plant scope</MenuLabel>
      {canSeeAllPlants ? (
        <MenuItem onClick={() => setPlantId(null)}>
          <span className="flex-1">All plants</span>
          {plantId === null ? <Check className="size-3.5 text-primary" /> : null}
        </MenuItem>
      ) : null}
      <MenuSeparator />
      {plants.length === 0 ? (
        <p className="px-2.5 py-2 text-xs text-muted-foreground">No plants assigned.</p>
      ) : null}
      {plants.map((item) => (
        <MenuItem key={item.id} onClick={() => setPlantId(item.id)}>
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded text-[9px] font-semibold",
              item.id === plantId ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
            )}
          >
            {item.code.slice(0, 2)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate">{item.name}</span>
            <span className="block truncate text-[10px] text-muted-foreground">
              {item.code} · {item.status}
            </span>
          </span>
          {item.id === plantId ? <Check className="size-3.5 text-primary" /> : null}
        </MenuItem>
      ))}
    </Menu>
  );
}

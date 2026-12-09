"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiList } from "@/lib/api";
import type { Plant } from "@/lib/types";
import { useAuth } from "./auth-provider";

const PLANT_COOKIE = "pp360_plant";

interface PlantContextValue {
  plants: Plant[];
  plant: Plant | null;
  plantId: string | null;
  setPlantId: (id: string | null) => void;
  loading: boolean;
  canSeeAllPlants: boolean;
}

const PlantContext = React.createContext<PlantContextValue | null>(null);

function readPlantCookie(): string | null {
  if (typeof document === "undefined") return null;
  const entry = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${PLANT_COOKIE}=`));
  return entry ? decodeURIComponent(entry.slice(PLANT_COOKIE.length + 1)) : null;
}

function writePlantCookie(value: string | null) {
  if (typeof document === "undefined") return;
  if (!value) {
    document.cookie = `${PLANT_COOKIE}=; path=/; max-age=0; samesite=lax`;
    return;
  }
  document.cookie = `${PLANT_COOKIE}=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
}

export function PlantProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = React.useState<string | null>(() => readPlantCookie());

  const plantsQuery = useQuery({
    queryKey: ["plants-all"],
    queryFn: async () => {
      const result = await apiList<Plant>("/plants", { limit: 100, sort: "name" });
      return result.items;
    },
    enabled: Boolean(user),
    staleTime: 5 * 60_000,
  });

  const canSeeAllPlants = Boolean(user?.isSuperAdmin);

  const plants = React.useMemo(() => {
    const all = plantsQuery.data ?? [];
    if (!user) return [];
    if (user.isSuperAdmin) return all;
    return all.filter((plant) => user.plantIds.includes(plant.id));
  }, [plantsQuery.data, user]);

  const plantId = React.useMemo(() => {
    if (!user) return null;
    if (user.isSuperAdmin) {
      return selectedId && plants.some((plant) => plant.id === selectedId) ? selectedId : null;
    }
    if (selectedId && user.plantIds.includes(selectedId)) return selectedId;
    return user.plantIds[0] ?? null;
  }, [user, selectedId, plants]);

  const setPlantId = React.useCallback(
    (id: string | null) => {
      setSelectedId(id);
      writePlantCookie(id);
      void queryClient.invalidateQueries({
        predicate: (query) => !["me", "plants-all"].includes(String(query.queryKey[0])),
      });
    },
    [queryClient],
  );

  const plant = React.useMemo(
    () => plants.find((item) => item.id === plantId) ?? null,
    [plants, plantId],
  );

  const value = React.useMemo<PlantContextValue>(
    () => ({
      plants,
      plant,
      plantId,
      setPlantId,
      loading: !user || plantsQuery.isLoading,
      canSeeAllPlants,
    }),
    [plants, plant, plantId, setPlantId, user, plantsQuery.isLoading, canSeeAllPlants],
  );

  return <PlantContext.Provider value={value}>{children}</PlantContext.Provider>;
}

export function usePlant(): PlantContextValue {
  const context = React.useContext(PlantContext);
  if (!context) throw new Error("usePlant must be used inside PlantProvider");
  return context;
}

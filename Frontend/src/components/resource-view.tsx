"use client";

import { ResourcePage } from "@/components/resource-page";
import { getResourceConfig } from "@/features/registry";

export function ResourceView({ configId }: { configId: string }) {
  return <ResourcePage config={getResourceConfig(configId)} />;
}

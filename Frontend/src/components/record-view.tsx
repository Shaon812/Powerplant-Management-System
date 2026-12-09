"use client";

import { RecordPage } from "@/components/record-page";
import { getDetailConfig } from "@/features/registry";

export function RecordView({ configId, recordId }: { configId: string; recordId: string }) {
  return <RecordPage config={getDetailConfig(configId)} recordId={recordId} />;
}

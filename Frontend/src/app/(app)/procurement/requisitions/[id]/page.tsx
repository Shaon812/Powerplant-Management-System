// Client-rendered console behind a session gate.
export const instant = false;

import { RecordView } from "@/components/record-view";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RecordView configId="purchase-requisitions" recordId={id} />;
}

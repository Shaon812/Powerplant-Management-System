// Client-rendered console behind a session gate.
export const instant = false;

import { ResourceView } from "@/components/resource-view";

export default function Page() {
  return <ResourceView configId="purchase-requisitions" />;
}

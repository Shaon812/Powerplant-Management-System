import { Badge } from "@/components/ui/badge";
import { labelFor, toneFor } from "@/config/enums";
import { cn } from "@/lib/cn";

export function StatusBadge({ value, className }: { value?: string | null; className?: string }) {
  return (
    <Badge tone={toneFor(value)} className={cn("capitalize", className)}>
      {labelFor(value)}
    </Badge>
  );
}

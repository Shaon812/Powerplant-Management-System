import * as React from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "green" | "amber" | "red" | "blue" | "slate" | "violet" | "default";

const TONE_CLASSES: Record<BadgeTone, string> = {
  default: "bg-primary/10 text-primary ring-primary/20",
  green: "bg-emerald-500/12 text-emerald-700 ring-emerald-600/20 dark:text-emerald-300",
  amber: "bg-amber-500/12 text-amber-700 ring-amber-600/25 dark:text-amber-300",
  red: "bg-red-500/12 text-red-700 ring-red-600/25 dark:text-red-300",
  blue: "bg-sky-500/12 text-sky-700 ring-sky-600/25 dark:text-sky-300",
  slate: "bg-slate-500/12 text-slate-600 ring-slate-500/20 dark:text-slate-300",
  violet: "bg-violet-500/12 text-violet-700 ring-violet-600/25 dark:text-violet-300",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ className, tone = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    />
  );
}

"use client";

import * as React from "react";
import { CheckCircle2, Circle, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiPatch, apiPost } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import type { Row } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/status-badge";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { asArray, text } from "@/lib/rows";
import { cn } from "@/lib/cn";

type TabKey = "tasks" | "checklist" | "comments" | "history" | "parts";

const TABS: { key: TabKey; label: string }[] = [
  { key: "tasks", label: "Tasks" },
  { key: "checklist", label: "Checklist" },
  { key: "comments", label: "Comments" },
  { key: "history", label: "Status history" },
  { key: "parts", label: "Parts & labour" },
];

export function WorkOrderDetail({ record, refresh }: { record: Row; refresh: () => void }) {
  const { can } = useAuth();
  const [tab, setTab] = React.useState<TabKey>("tasks");
  const [comment, setComment] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const tasks = asArray<Row>(record.tasks);
  const checklist = asArray<Row>(record.checklist);
  const comments = asArray<Row>(record.comments);
  const history = asArray<Row>(record.statusHistory);
  const parts = asArray<Row>(record.parts);
  const labor = asArray<Row>(record.labor);

  const toggleTask = async (task: Row) => {
    setBusy(true);
    try {
      await apiPatch(`/work-orders/${record.id}/tasks/${task.id}`, { isCompleted: !task.isCompleted });
      refresh();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not update the task.");
    } finally {
      setBusy(false);
    }
  };

  const addComment = async () => {
    if (!comment.trim()) return;
    setBusy(true);
    try {
      await apiPost(`/work-orders/${record.id}/comments`, { body: comment.trim() });
      setComment("");
      toast.success("Comment added");
      refresh();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not add the comment.");
    } finally {
      setBusy(false);
    }
  };

  const completed = tasks.filter((task) => task.isCompleted).length;

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Work execution</CardTitle>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {tasks.length > 0 ? `${completed}/${tasks.length} tasks complete` : "No tasks defined"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                tab === item.key
                  ? "bg-primary/12 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {item.label}
              {item.key === "tasks" && tasks.length > 0 ? (
                <span className="ml-1 text-[10px] text-muted-foreground">{tasks.length}</span>
              ) : null}
              {item.key === "checklist" && checklist.length > 0 ? (
                <span className="ml-1 text-[10px] text-muted-foreground">{checklist.length}</span>
              ) : null}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-1">
        {tab === "tasks" ? (
          <div className="space-y-1.5">
            {tasks.length === 0 ? <p className="text-xs text-muted-foreground">No tasks were attached.</p> : null}
            {tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                disabled={busy || !can("work_order:execute")}
                onClick={() => void toggleTask(task)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md border border-border/70 px-3 py-2 text-left transition-colors hover:bg-muted/40 disabled:cursor-default",
                  task.isCompleted && "opacity-70",
                )}
              >
                {task.isCompleted ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                ) : (
                  <Circle className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span className={cn("min-w-0 flex-1 text-xs", task.isCompleted && "line-through")}>
                  {text(task, "description")}
                </span>
                {task.completedAt ? (
                  <span className="text-[10px] text-muted-foreground">{formatDate(task.completedAt, "dd MMM HH:mm")}</span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}

        {tab === "checklist" ? (
          <div className="space-y-1.5">
            {checklist.length === 0 ? <p className="text-xs text-muted-foreground">No checklist items.</p> : null}
            {checklist.map((item) => (
              <div key={item.id} className="flex items-start gap-2 rounded-md border border-border/70 px-3 py-2">
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border",
                    item.isChecked ? "border-emerald-500 bg-emerald-500 text-white" : "border-input",
                  )}
                >
                  {item.isChecked ? <CheckCircle2 className="size-3" /> : null}
                </span>
                <div className="min-w-0">
                  <p className="text-xs">{text(item, "label")}</p>
                  {item.notes ? <p className="text-[10px] text-muted-foreground">{text(item, "notes")}</p> : null}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {tab === "comments" ? (
          <div className="space-y-3">
            {can("work_order:update") ? (
              <div className="space-y-2">
                <Textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Add a comment for the maintenance team…"
                  rows={2}
                />
                <div className="flex justify-end">
                  <Button size="sm" onClick={() => void addComment()} loading={busy} disabled={!comment.trim()}>
                    <MessageSquarePlus className="size-3.5" /> Add comment
                  </Button>
                </div>
              </div>
            ) : null}
            {comments.length === 0 ? <p className="text-xs text-muted-foreground">No comments yet.</p> : null}
            {comments.map((item) => (
              <div key={item.id} className="rounded-md border border-border/70 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {text(item, "userId").slice(0, 8)}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{formatDate(item.createdAt, "dd MMM yyyy HH:mm")}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-xs">{text(item, "body")}</p>
              </div>
            ))}
          </div>
        ) : null}

        {tab === "history" ? (
          <div className="space-y-2">
            {history.length === 0 ? <p className="text-xs text-muted-foreground">No transitions recorded.</p> : null}
            {history.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center gap-2 rounded-md border border-border/70 px-3 py-2">
                <StatusBadge value={entry.fromStatus} />
                <span className="text-[10px] text-muted-foreground">→</span>
                <StatusBadge value={entry.toStatus} />
                <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
                  {text(entry, "comment")}
                </span>
                <span className="text-[10px] text-muted-foreground">{formatDate(entry.createdAt, "dd MMM yyyy HH:mm")}</span>
              </div>
            ))}
          </div>
        ) : null}

        {tab === "parts" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Parts</p>
              {parts.length === 0 ? <p className="text-xs text-muted-foreground">No parts reserved.</p> : null}
              <div className="space-y-1">
                {parts.map((part) => (
                  <div key={part.id} className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2">
                    <span className="font-mono text-[10px] text-muted-foreground">{text(part, "itemId").slice(0, 8)}</span>
                    <span className="text-xs">{formatNumber(part.quantity, 2)}</span>
                    <span className="text-xs">{formatMoney(part.unitCost)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Labour</p>
              {labor.length === 0 ? <p className="text-xs text-muted-foreground">No labour booked.</p> : null}
              <div className="space-y-1">
                {labor.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2">
                    <span className="text-[11px]">{formatDate(entry.workDate, "dd MMM yyyy")}</span>
                    <span className="text-xs">{formatNumber(entry.hours, 2)} h</span>
                    <Badge tone="slate">{text(entry, "description")}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiGet, apiList, apiPost } from "@/lib/api";
import type { Row } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Checkbox } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { RowActions } from "@/components/record-actions";
import { formatDate } from "@/lib/format";
import { asArray, text } from "@/lib/rows";
import type { ActionDef } from "@/features/types";
import { WORKFLOW_STATUSES } from "@/config/options";
import { cn } from "@/lib/cn";

const instanceActions: ActionDef[] = [
  {
    label: "Decision",
    path: (row) => `/workflows/${row.id}/decision`,
    permission: "workflow:approve",
    when: (row) => ["PENDING", "IN_PROGRESS"].includes(row.status),
    bodyFields: [
      {
        name: "decision",
        label: "Decision",
        type: "select",
        options: [
          { value: "APPROVED", label: "Approve step" },
          { value: "REJECTED", label: "Reject" },
        ],
        required: true,
      },
      { name: "comment", label: "Comment", type: "textarea", span: 2 },
    ],
    successMessage: "Workflow step recorded",
  },
  {
    label: "Cancel workflow",
    path: (row) => `/workflows/${row.id}/cancel`,
    permission: "workflow:approve",
    when: (row) => ["PENDING", "IN_PROGRESS"].includes(row.status),
    variant: "destructive",
    confirm: "Cancel this approval workflow?",
  },
];

type WorkflowStepDraft = { name: string; requiredPermission: string; isFinal: boolean };

const newStep = (isFinal = false): WorkflowStepDraft => ({
  name: "",
  requiredPermission: "",
  isFinal,
});

export default function WorkflowsPage() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<"instances" | "definitions">("instances");
  const [status, setStatus] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [entityType, setEntityType] = React.useState("WorkOrder");
  const [isActive, setIsActive] = React.useState(true);
  const [steps, setSteps] = React.useState<WorkflowStepDraft[]>([newStep(true)]);

  const instancesQuery = useQuery({
    queryKey: ["workflows", { page, limit, status }],
    queryFn: () => apiList<Row>("/workflows", { page, limit, ...(status ? { status } : {}) }),
    enabled: tab === "instances",
  });

  const definitionsQuery = useQuery({
    queryKey: ["workflow-definitions"],
    queryFn: async () => {
      const payload = await apiGet<{ data: Row[] }>("/workflow-definitions");
      return payload.data;
    },
    enabled: tab === "definitions",
  });

  const createDefinition = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedSteps = steps.map((step, index) => ({
      order: index + 1,
      name: step.name.trim(),
      ...(step.requiredPermission.trim()
        ? { requiredPermission: step.requiredPermission.trim() }
        : {}),
      isFinal: step.isFinal,
    }));

    if (cleanedSteps.length === 0 || cleanedSteps.some((step) => !step.name)) {
      toast.error("Every approval step needs a name");
      return;
    }

    setSaving(true);
    try {
      await apiPost("/workflow-definitions", {
        code: code.trim(),
        name: name.trim(),
        entityType,
        isActive,
        steps: cleanedSteps,
      });
      toast.success("Workflow definition created");
      setOpen(false);
      setCode("");
      setName("");
      setSteps([newStep(true)]);
      await queryClient.invalidateQueries({ queryKey: ["workflow-definitions"] });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not create the definition");
    } finally {
      setSaving(false);
    }
  };

  const updateStep = (index: number, patch: Partial<WorkflowStepDraft>) =>
    setSteps((current) =>
      current.map((step, stepIndex) => (stepIndex === index ? { ...step, ...patch } : step)),
    );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Approval workflows"
        description="Generic multi-step approvals for work orders, documents, requisitions and permits."
        actions={
          can("settings:update") ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="size-3.5" /> New definition
            </Button>
          ) : null
        }
      />

      <div className="flex gap-1">
        {(["instances", "definitions"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              tab === item ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent",
            )}
          >
            {item === "instances" ? "Instances" : "Definitions"}
          </button>
        ))}
      </div>

      {tab === "instances" ? (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border p-3">
            <Select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="w-48 text-xs"
            >
              <option value="">Status: all</option>
              {WORKFLOW_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <span className="text-[11px] text-muted-foreground sm:ml-auto">
              {instancesQuery.data?.meta?.total ?? 0} instances
            </span>
          </div>

          {instancesQuery.isLoading ? <Skeleton className="m-4 h-40" /> : null}
          {instancesQuery.error ? <ErrorState onRetry={() => void instancesQuery.refetch()} /> : null}
          {instancesQuery.data?.items.length === 0 ? <EmptyState title="No workflow instances" /> : null}

          {instancesQuery.data && instancesQuery.data.items.length > 0 ? (
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Workflow</TH>
                  <TH>Entity</TH>
                  <TH>Step</TH>
                  <TH>Status</TH>
                  <TH>Requested</TH>
                  <TH className="text-right"> </TH>
                </TR>
              </THead>
              <TBody>
                {instancesQuery.data.items.map((row) => (
                  <TR key={row.id}>
                    <TD className="font-medium">{text(row, "definition.name")}</TD>
                    <TD className="text-xs">
                      <Badge tone="blue">{text(row, "entityType")}</Badge>{" "}
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {text(row, "entityId").slice(0, 8)}
                      </span>
                    </TD>
                    <TD className="text-xs">
                      {row.currentStep}
                      <span className="text-muted-foreground">
                        {" "}
                        / {asArray<Row>(row.stepInstances).length}
                      </span>
                    </TD>
                    <TD>
                      <StatusBadge value={row.status} />
                    </TD>
                    <TD className="text-xs">{formatDate(row.createdAt, "dd MMM yyyy HH:mm")}</TD>
                    <TD className="text-right">
                      <RowActions actions={instanceActions} row={row} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          ) : null}

          <Pagination
            meta={instancesQuery.data?.meta}
            page={page}
            limit={limit}
            busy={instancesQuery.isFetching}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {definitionsQuery.isLoading ? <Skeleton className="m-4 h-40" /> : null}
          {definitionsQuery.error ? <ErrorState onRetry={() => void definitionsQuery.refetch()} /> : null}
          {definitionsQuery.data?.length === 0 ? <EmptyState title="No definitions" /> : null}
          {definitionsQuery.data && definitionsQuery.data.length > 0 ? (
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Code</TH>
                  <TH>Name</TH>
                  <TH>Entity</TH>
                  <TH>Steps</TH>
                  <TH>State</TH>
                </TR>
              </THead>
              <TBody>
                {definitionsQuery.data.map((row) => (
                  <TR key={row.id}>
                    <TD className="font-mono text-xs">{text(row, "code")}</TD>
                    <TD className="font-medium">{text(row, "name")}</TD>
                    <TD>
                      <Badge tone="blue">{text(row, "entityType")}</Badge>
                    </TD>
                    <TD className="text-xs">{asArray<Row>(row.steps).length}</TD>
                    <TD>
                      {row.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="slate">Inactive</Badge>}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          ) : null}
        </Card>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="New workflow definition"
        description="Steps are evaluated in order; the final step closes the instance."
        size="lg"
      >
        <form onSubmit={createDefinition} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="wf-code">Code</Label>
              <Input id="wf-code" value={code} onChange={(event) => setCode(event.target.value)} required placeholder="WO_APPROVAL" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wf-name">Name</Label>
              <Input id="wf-name" value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wf-entity">Entity type</Label>
              <Select id="wf-entity" value={entityType} onChange={(event) => setEntityType(event.target.value)}>
                <option value="WorkOrder">Work order</option>
                <option value="Document">Document</option>
                <option value="PermitToWork">Permit to work</option>
                <option value="PurchaseRequisition">Purchase requisition</option>
                <option value="PurchaseOrder">Purchase order</option>
              </Select>
            </div>
            <label className="flex items-end gap-2 pb-1 text-xs">
              <Checkbox checked={isActive} onChange={(event) => setIsActive(event.target.checked)} /> Active
            </label>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <Label>Approval steps</Label>
              <span className="text-[10px] text-muted-foreground">
                Steps run in order. The final step closes the workflow.
              </span>
            </div>
            {steps.map((step, index) => (
              <div
                key={index}
                className="space-y-2 rounded-lg border border-border bg-background/40 p-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-muted-foreground">Step {index + 1}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove step ${index + 1}`}
                    disabled={steps.length === 1}
                    onClick={() => setSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor={`wf-step-name-${index}`}>Step name</Label>
                    <Input
                      id={`wf-step-name-${index}`}
                      value={step.name}
                      placeholder="Supervisor review"
                      onChange={(event) => updateStep(index, { name: event.target.value })}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor={`wf-step-permission-${index}`}>Required permission (optional)</Label>
                    <Input
                      id={`wf-step-permission-${index}`}
                      value={step.requiredPermission}
                      placeholder="work_order:approve"
                      onChange={(event) => updateStep(index, { requiredPermission: event.target.value })}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs sm:col-span-2">
                    <Checkbox
                      checked={step.isFinal}
                      onChange={(event) => updateStep(index, { isFinal: event.target.checked })}
                    />
                    Final step (closes the workflow)
                  </label>
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSteps((current) => [...current, newStep()])}
            >
              <Plus className="size-3.5" />
              Add step
            </Button>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving}>
              Create
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

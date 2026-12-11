"use client";

import * as React from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, Input, Label, Select, Textarea } from "@/components/ui/field";
import { usePlant } from "@/providers/plant-provider";
import { useLookupOptions } from "@/features/lookups";
import { cn } from "@/lib/cn";
import type { FieldDef } from "@/features/types";
import type { Row } from "@/lib/types";

function numberSchema(field: FieldDef) {
  const numeric = z.number({ error: `${field.label} must be a number` });
  const bounded =
    field.min !== undefined || field.max !== undefined
      ? numeric
          .refine((value) => (field.min === undefined ? true : value >= field.min), {
            message: `${field.label} must be at least ${field.min}`,
          })
          .refine((value) => (field.max === undefined ? true : value <= field.max), {
            message: `${field.label} must be at most ${field.max}`,
          })
      : numeric;
  return z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
    field.required ? bounded : bounded.optional(),
  );
}

function buildItemSchema(itemFields: FieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of itemFields) {
    const requiredMessage = `${field.label} is required`;

    if (field.type === "number") {
      shape[field.name] = numberSchema(field);
      continue;
    }
    if (field.type === "checkbox") {
      shape[field.name] = z.boolean().optional();
      continue;
    }

    const base = z.string({ error: requiredMessage });
    shape[field.name] = field.required
      ? base.trim().min(1, requiredMessage)
      : base.optional().or(z.literal(""));
  }

  return z.object(shape);
}

function buildSchema(fields: FieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    const requiredMessage = `${field.label} is required`;

    if (field.type === "number") {
      shape[field.name] = numberSchema(field);
      continue;
    }

    if (field.type === "checkbox") {
      shape[field.name] = z.boolean().optional();
      continue;
    }

    if (field.type === "json") {
      shape[field.name] = z
        .string()
        .optional()
        .refine((value) => {
          if (!value || !value.trim()) return true;
          try {
            JSON.parse(value);
            return true;
          } catch {
            return false;
          }
        }, `${field.label} must be valid JSON`);
      continue;
    }

    if (field.type === "multiselect") {
      shape[field.name] = z
        .array(z.string())
        .refine(
          (value) => !field.required || value.length > 0,
          `${field.label}: choose at least one option`,
        );
      continue;
    }

    if (field.type === "stringlist") {
      const label = field.itemLabel ?? "item";
      shape[field.name] = z
        .array(z.string().trim().min(1, `${label} cannot be empty`))
        .refine(
          (value) => !field.required || value.length > 0,
          `${field.label}: add at least one ${label.toLowerCase()}`,
        );
      continue;
    }

    if (field.type === "repeater") {
      const label = field.itemLabel ?? "item";
      shape[field.name] = z
        .array(buildItemSchema(field.itemFields ?? []))
        .refine(
          (value) => !field.required || value.length > 0,
          `${field.label}: add at least one ${label.toLowerCase()}`,
        );
      continue;
    }

    const base = z.string({ error: requiredMessage });
    shape[field.name] = field.required
      ? base.trim().min(1, requiredMessage)
      : base.optional().or(z.literal(""));
  }

  const anyGroups = fields.filter((field) => field.requiredAny?.length);
  if (anyGroups.length > 0) {
    return z.object(shape).superRefine((values, ctx) => {
      for (const field of anyGroups) {
        const group = field.requiredAny ?? [];
        const filled = group.some((name) => {
          const value = (values as Row)[name];
          return typeof value === "string" ? value.trim().length > 0 : value !== undefined && value !== null;
        });
        if (!filled) {
          ctx.addIssue({
            code: "custom",
            path: [field.name],
            message: field.requiredAnyMessage ?? field.help ?? `Select at least one of: ${group.join(", ")}`,
          });
        }
      }
    });
  }

  return z.object(shape);
}

function toDefaults(fields: FieldDef[], values?: Row): Row {
  const defaults: Row = {};
  for (const field of fields) {
    const value = values?.[field.name] ?? field.defaultValue;
    if (field.type === "checkbox") {
      defaults[field.name] = Boolean(value);
    } else if (field.type === "multiselect" || field.type === "stringlist") {
      defaults[field.name] = Array.isArray(value) ? value.map((item) => String(item)) : [];
    } else if (field.type === "repeater") {
      defaults[field.name] = Array.isArray(value)
        ? value.map((item) =>
            item && typeof item === "object" ? { ...(item as Row) } : {},
          )
        : [];
    } else if (value === undefined || value === null) {
      defaults[field.name] = "";
    } else {
      defaults[field.name] = value;
    }
  }
  return defaults;
}

function itemDefaults(fields: FieldDef[]): Row {
  const row: Row = {};
  for (const field of fields) {
    row[field.name] = field.type === "checkbox" ? Boolean(field.defaultValue) : field.defaultValue ?? "";
  }
  return row;
}

function isBlank(value: unknown): boolean {
  return value === "" || value === undefined || value === null;
}

function normalizeValues(fields: FieldDef[], values: Row): Row {
  const normalized: Row = { ...values };

  for (const field of fields) {
    const value = normalized[field.name];

    if (field.type === "stringlist") {
      normalized[field.name] = (Array.isArray(value) ? value : [])
        .map((item) => String(item ?? "").trim())
        .filter(Boolean);
    } else if (field.type === "repeater") {
      normalized[field.name] = (Array.isArray(value) ? value : [])
        .filter((item) => item && typeof item === "object")
        .map((item) => ({ ...(item as Row) }))
        .filter((item) => Object.values(item).some((entry) => !isBlank(entry)));
    }
  }

  return normalized;
}

function cleanItem(item: Row): Row {
  const cleaned: Row = {};
  for (const [key, value] of Object.entries(item)) {
    if (isBlank(value)) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

function cleanPayload(fields: FieldDef[], values: Row): Row {
  const payload: Row = {};
  for (const field of fields) {
    const value = values[field.name];
    if (value === "" || value === undefined || value === null) continue;

    if (field.type === "number") {
      payload[field.name] = Number(value);
    } else if (field.type === "json") {
      if (typeof value === "string" && value.trim()) payload[field.name] = JSON.parse(value);
    } else if (field.type === "checkbox") {
      payload[field.name] = Boolean(value);
    } else if (field.type === "multiselect") {
      payload[field.name] = Array.isArray(value) ? value : [];
    } else if (field.type === "stringlist") {
      payload[field.name] = Array.isArray(value) ? value : [];
    } else if (field.type === "repeater") {
      payload[field.name] = (Array.isArray(value) ? value : []).map((item) =>
        cleanItem(item as Row),
      );
    } else {
      payload[field.name] = value;
    }
  }
  return payload;
}

function MultiSelectControl({
  field,
  form,
  options,
  loading,
}: {
  field: FieldDef;
  form: UseFormReturn<Row>;
  options: { value: string; label: string }[];
  loading: boolean;
}) {
  const raw = form.watch(field.name);
  const selected = React.useMemo(
    () => (Array.isArray(raw) ? raw.map((value) => String(value)) : []),
    [raw],
  );

  const setSelected = (next: string[]) =>
    form.setValue(field.name, next, { shouldDirty: true, shouldValidate: true });

  const toggle = (value: string, checked: boolean) => {
    setSelected(checked ? Array.from(new Set([...selected, value])) : selected.filter((item) => item !== value));
  };

  return (
    <div className="space-y-1.5">
      <div
        className={cn(
          "max-h-44 overflow-y-auto rounded-md border border-input bg-card p-1.5 scrollbar-thin",
          field.disabled && "opacity-60",
        )}
      >
        {loading ? (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">Loading options…</p>
        ) : null}
        {!loading && options.length === 0 ? (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">No options available.</p>
        ) : null}
        {!loading && options.length > 0 ? (
          <div className="grid gap-0.5 sm:grid-cols-2">
            {options.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-accent"
              >
                <Checkbox
                  checked={selected.includes(option.value)}
                  disabled={field.disabled}
                  onChange={(event) => toggle(option.value, event.target.checked)}
                />
                <span className="min-w-0 truncate">{option.label}</span>
              </label>
            ))}
          </div>
        ) : null}
      </div>
      <p className="text-[10px] text-muted-foreground">
        {selected.length} selected
      </p>
    </div>
  );
}

function StringListControl({ field, form }: { field: FieldDef; form: UseFormReturn<Row> }) {
  const raw = form.watch(field.name);
  const items = Array.isArray(raw) ? raw.map((item) => String(item ?? "")) : [];
  const label = field.itemLabel ?? "Item";

  const setItems = (next: string[]) =>
    form.setValue(field.name, next, { shouldDirty: true, shouldValidate: false });

  return (
    <div className="space-y-2">
      {items.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">
          No {label.toLowerCase()} added yet.
        </p>
      ) : null}
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={item}
            disabled={field.disabled}
            placeholder={`${label} ${index + 1}`}
            onChange={(event) =>
              setItems(items.map((entry, entryIndex) => (entryIndex === index ? event.target.value : entry)))
            }
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={field.disabled}
            aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
            onClick={() => setItems(items.filter((_, entryIndex) => entryIndex !== index))}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={field.disabled}
        onClick={() => setItems([...items, ""])}
      >
        <Plus className="size-3.5" />
        {field.addLabel ?? `Add ${label.toLowerCase()}`}
      </Button>
    </div>
  );
}

function RepeaterSubField({
  field,
  plantId,
  value,
  error,
  onChange,
}: {
  field: FieldDef;
  plantId: string | null;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
}) {
  const id = React.useId();
  const lookup = useLookupOptions(field.lookup, plantId, field.type === "lookup");

  const control = (() => {
    switch (field.type) {
      case "number":
        return (
          <Input
            id={id}
            type="number"
            step={field.step ?? "any"}
            min={field.min}
            max={field.max}
            value={value === undefined || value === null ? "" : String(value)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            onChange={(event) => onChange(event.target.value)}
          />
        );
      case "date":
        return (
          <Input
            id={id}
            type="date"
            value={String(value ?? "").slice(0, 10)}
            disabled={field.disabled}
            onChange={(event) => onChange(event.target.value)}
          />
        );
      case "select":
        return (
          <Select
            id={id}
            value={String(value ?? "")}
            disabled={field.disabled}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="">Select…</option>
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        );
      case "lookup":
        return (
          <Select
            id={id}
            value={String(value ?? "")}
            disabled={field.disabled || lookup.loading}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="">{lookup.loading ? "Loading…" : "Select…"}</option>
            {lookup.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        );
      case "checkbox":
        return (
          <label className="flex items-center gap-2 rounded-md border border-input bg-card px-3 py-2 text-xs">
            <Checkbox
              checked={Boolean(value)}
              disabled={field.disabled}
              onChange={(event) => onChange(event.target.checked)}
            />
            <span>{field.placeholder ?? field.label}</span>
          </label>
        );
      default:
        return (
          <Input
            id={id}
            value={String(value ?? "")}
            placeholder={field.placeholder}
            disabled={field.disabled}
            onChange={(event) => onChange(event.target.value)}
          />
        );
    }
  })();

  return (
    <div className={cn("space-y-1", field.span === 2 && "sm:col-span-2")}>
      {field.type !== "checkbox" ? (
        <Label htmlFor={id}>
          {field.label}
          {field.required ? <span className="ml-0.5 text-destructive">*</span> : null}
        </Label>
      ) : null}
      {control}
      <FieldError message={error} />
    </div>
  );
}

function RepeaterControl({
  field,
  form,
  plantId,
}: {
  field: FieldDef;
  form: UseFormReturn<Row>;
  plantId: string | null;
}) {
  const raw = form.watch(field.name);
  const items = Array.isArray(raw) ? (raw as Row[]) : [];
  const errors = form.formState.errors[field.name] as Row[] | undefined;
  const subFields = field.itemFields ?? [];
  const label = field.itemLabel ?? "Item";

  const setItems = (next: Row[]) =>
    form.setValue(field.name, next, { shouldDirty: true, shouldValidate: false });

  const update = (index: number, name: string, value: unknown) =>
    setItems(items.map((item, itemIndex) => (itemIndex === index ? { ...item, [name]: value } : item)));

  return (
    <div className="space-y-2">
      {items.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">
          No {label.toLowerCase()} rows added yet.
        </p>
      ) : null}
      {items.map((item, index) => (
        <div key={index} className="rounded-lg border border-border bg-background/40 p-2.5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-medium text-muted-foreground">
              {label} {index + 1}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={field.disabled}
              aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              onClick={() => setItems(items.filter((_, itemIndex) => itemIndex !== index))}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {subFields.map((subField) => (
              <RepeaterSubField
                key={subField.name}
                field={subField}
                plantId={plantId}
                value={item?.[subField.name]}
                error={
                  (errors?.[index]?.[subField.name] as { message?: string } | undefined)?.message
                }
                onChange={(value) => update(index, subField.name, value)}
              />
            ))}
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={field.disabled}
        onClick={() => setItems([...items, itemDefaults(subFields)])}
      >
        <Plus className="size-3.5" />
        {field.addLabel ?? `Add ${label.toLowerCase()}`}
      </Button>
    </div>
  );
}

function FieldControl({ field, form }: { field: FieldDef; form: UseFormReturn<Row> }) {
  const { plantId } = usePlant();
  const { register, formState } = form;
  const error = formState.errors[field.name]?.message as string | undefined;
  // Forms that let the user pick a plant (for example a work order) must scope
  // equipment/unit/plan lookups to that plant, not to the active plant in the
  // top bar. Otherwise a cross-plant selection is rejected by the API.
  const watchedPlantId = form.watch("plantId");
  const selectedPlantId =
    typeof watchedPlantId === "string" && watchedPlantId ? watchedPlantId : plantId;
  const lookup = useLookupOptions(
    field.lookup,
    selectedPlantId,
    field.type === "lookup" || field.type === "multiselect",
  );

  const control = (() => {
    switch (field.type) {
      case "textarea":
        return (
          <Textarea
            {...register(field.name)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            rows={3}
          />
        );
      case "json":
        return (
          <Textarea
            {...register(field.name)}
            placeholder={field.placeholder ?? '{ "key": "value" }'}
            disabled={field.disabled}
            rows={3}
            className="font-mono text-xs"
          />
        );
      case "multiselect":
        return (
          <MultiSelectControl
            field={field}
            form={form}
            options={field.options ?? lookup.options}
            loading={!field.options && lookup.loading}
          />
        );
      case "stringlist":
        return <StringListControl field={field} form={form} />;
      case "repeater":
        return <RepeaterControl field={field} form={form} plantId={plantId} />;
      case "number":
        return (
          <Input
            type="number"
            step={field.step ?? "any"}
            min={field.min}
            max={field.max}
            {...register(field.name)}
            placeholder={field.placeholder}
            disabled={field.disabled}
          />
        );
      case "date":
        return <Input type="date" {...register(field.name)} disabled={field.disabled} />;
      case "datetime":
        return <Input type="datetime-local" {...register(field.name)} disabled={field.disabled} />;
      case "time":
        return <Input type="time" {...register(field.name)} disabled={field.disabled} />;
      case "select":
        return (
          <Select {...register(field.name)} disabled={field.disabled}>
            <option value="">Select…</option>
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        );
      case "lookup": {
        const registration = register(field.name);
        return (
          <Select
            {...registration}
            disabled={field.disabled || lookup.loading}
            onChange={(event) => {
              registration.onChange(event);
              if (field.name === "plantId") {
                for (const dependent of ["unitId", "equipmentId", "maintenancePlanId"]) {
                  if (form.getValues(dependent) !== undefined) {
                    form.setValue(dependent, "", { shouldDirty: true, shouldValidate: false });
                  }
                }
              }
            }}
          >
            <option value="">{lookup.loading ? "Loading…" : "Select…"}</option>
            {lookup.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        );
      }
      case "checkbox":
        return (
          <label className="flex items-center gap-2 rounded-md border border-input bg-card px-3 py-2 text-xs">
            <Checkbox {...register(field.name)} disabled={field.disabled} />
            <span>{field.placeholder ?? field.label}</span>
          </label>
        );
      default:
        return (
          <Input
            type={field.type === "email" ? "email" : field.type === "password" ? "password" : "text"}
            {...register(field.name)}
            placeholder={field.placeholder}
            disabled={field.disabled}
          />
        );
    }
  })();

  const wide =
    field.span === 2 ||
    field.type === "textarea" ||
    field.type === "json" ||
    field.type === "multiselect" ||
    field.type === "stringlist" ||
    field.type === "repeater";

  return (
    <div className={wide ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
      {field.type !== "checkbox" ? (
        <Label htmlFor={field.name}>
          {field.label}
          {field.required ? <span className="ml-0.5 text-destructive">*</span> : null}
        </Label>
      ) : null}
      {control}
      {field.help ? <p className="text-[10px] text-muted-foreground">{field.help}</p> : null}
      <FieldError message={error} />
    </div>
  );
}

export function DynamicForm({
  fields,
  defaultValues,
  onSubmit,
  submitLabel = "Save",
  onCancel,
  footerAlign = "right",
}: {
  fields: FieldDef[];
  defaultValues?: Row;
  onSubmit: (values: Row) => Promise<void> | void;
  submitLabel?: string;
  onCancel?: () => void;
  footerAlign?: "left" | "right";
}) {
  const [submitting, setSubmitting] = React.useState(false);
  const schema = React.useMemo(() => buildSchema(fields), [fields]);
  const form = useForm<Row>({ defaultValues: toDefaults(fields, defaultValues) });

  const submit = async (values: Row) => {
    form.clearErrors();
    const parsed = schema.safeParse(normalizeValues(fields, values));
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".");
        if (path) form.setError(path, { message: issue.message });
      }
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(cleanPayload(fields, parsed.data));
    } finally {
      setSubmitting(false);
    }
  };

  const formId = React.useId();

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      className="space-y-4"
      noValidate
      id={formId}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <FieldControl key={field.name} field={field} form={form} />
        ))}
      </div>

      <div className={`flex items-center gap-2 pt-1 ${footerAlign === "right" ? "justify-end" : "justify-start"}`}>
        {onCancel ? (
          <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" size="sm" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

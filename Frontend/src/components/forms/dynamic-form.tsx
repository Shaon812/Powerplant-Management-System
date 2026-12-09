"use client";

import * as React from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldError, Input, Label, Select, Textarea } from "@/components/ui/field";
import { usePlant } from "@/providers/plant-provider";
import { useLookupOptions } from "@/features/lookups";
import type { FieldDef } from "@/features/types";
import type { Row } from "@/lib/types";

function buildSchema(fields: FieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    const requiredMessage = `${field.label} is required`;

    if (field.type === "number") {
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
      shape[field.name] = z.preprocess(
        (value) => (value === "" || value === null || value === undefined ? undefined : Number(value)),
        field.required ? bounded : bounded.optional(),
      );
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

    const base = z.string({ error: requiredMessage });
    shape[field.name] = field.required
      ? base.trim().min(1, requiredMessage)
      : base.optional().or(z.literal(""));
  }

  return z.object(shape);
}

function toDefaults(fields: FieldDef[], values?: Row): Row {
  const defaults: Row = {};
  for (const field of fields) {
    const value = values?.[field.name] ?? field.defaultValue;
    if (field.type === "checkbox") {
      defaults[field.name] = Boolean(value);
    } else if (value === undefined || value === null) {
      defaults[field.name] = field.type === "number" ? "" : "";
    } else {
      defaults[field.name] = value;
    }
  }
  return defaults;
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
    } else {
      payload[field.name] = value;
    }
  }
  return payload;
}

function FieldControl({ field, form }: { field: FieldDef; form: UseFormReturn<Row> }) {
  const { plantId } = usePlant();
  const { register, formState } = form;
  const error = formState.errors[field.name]?.message as string | undefined;
  const lookup = useLookupOptions(field.lookup, plantId, field.type === "lookup");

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
      case "lookup":
        return (
          <Select {...register(field.name)} disabled={field.disabled || lookup.loading}>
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

  const wide = field.span === 2 || field.type === "textarea" || field.type === "json";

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
    const parsed = schema.safeParse(values);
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

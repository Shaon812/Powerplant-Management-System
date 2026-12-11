import type * as React from "react";
import type { Row } from "@/lib/types";
import type { LookupKey } from "./lookups";

export type FieldType =
  | "text"
  | "email"
  | "password"
  | "textarea"
  | "number"
  | "date"
  | "datetime"
  | "time"
  | "select"
  | "lookup"
  | "checkbox"
  | "json"
  | "multiselect"
  | "stringlist"
  | "repeater";

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: SelectOption[];
  lookup?: LookupKey;
  defaultValue?: unknown;
  span?: 1 | 2;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** For `repeater`: the fields rendered for each row. */
  itemFields?: FieldDef[];
  /** For `repeater`, `stringlist`: singular noun used in labels, e.g. "Task". */
  itemLabel?: string;
  /** For `repeater`, `stringlist`: label of the add button, e.g. "Add task". */
  addLabel?: string;
  /** Validate that at least one of these field names is filled (e.g. incident OR hazard). */
  requiredAny?: string[];
  /** Validation message used with `requiredAny`. */
  requiredAnyMessage?: string;
}

export interface ColumnDef {
  key: string;
  header: string;
  render?: (row: Row) => React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}

export interface FilterDef {
  name: string;
  label: string;
  options: SelectOption[];
  width?: string;
}

export type ActionMethod = "POST" | "PATCH" | "PUT" | "DELETE";

export interface ActionDef {
  label: string;
  permission?: string;
  method?: ActionMethod;
  path: string | ((row: Row) => string);
  body?: Record<string, unknown> | ((row: Row) => Record<string, unknown> | undefined);
  bodyFields?: FieldDef[];
  bodyDefaults?: Record<string, unknown> | ((row: Row) => Record<string, unknown> | undefined);
  confirm?: string;
  variant?: "default" | "outline" | "destructive" | "secondary" | "ghost";
  when?: (row: Row) => boolean;
  successMessage?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface ResourceConfig {
  id: string;
  title: string;
  description?: string;
  endpoint: string;
  permission: string;
  createPermission?: string;
  createTitle?: string;
  createFields?: FieldDef[];
  createTransform?: (values: Row) => unknown;
  columns: ColumnDef[];
  filters?: FilterDef[];
  searchParam?: string | false;
  searchPlaceholder?: string;
  plantScoped?: boolean;
  paginated?: boolean;
  defaultLimit?: number;
  defaultSort?: string;
  rowHref?: (row: Row) => string;
  rowActions?: ActionDef[];
  emptyTitle?: string;
  emptyDescription?: string;
  queryDefaults?: Record<string, string | number | boolean>;
  headerActions?: React.ReactNode;
}

export interface DetailField {
  label: string;
  value: (row: Row) => React.ReactNode;
  span?: 1 | 2;
}

export interface DetailSection {
  title: string;
  fields: DetailField[];
}

export interface DetailConfig {
  id: string;
  endpoint: string;
  permission: string;
  backHref: string;
  backLabel?: string;
  title: (row: Row) => React.ReactNode;
  subtitle?: (row: Row) => React.ReactNode;
  badge?: (row: Row) => string | undefined;
  actions?: ActionDef[];
  sections: DetailSection[];
  editPermission?: string;
  editFields?: FieldDef[];
  render?: React.ComponentType<{ record: Row; refresh: () => void }>;
}

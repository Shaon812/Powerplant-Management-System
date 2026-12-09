/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Row } from "./types";

export function pick(row: Row | null | undefined, path: string): any {
  if (!row) return undefined;
  return path.split(".").reduce<any>((acc, key) => (acc == null ? undefined : acc[key]), row);
}

export function asText(value: unknown, fallback = "—"): string {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "object") return fallback;
  return String(value);
}

export function text(row: Row | null | undefined, path: string, fallback = "—"): string {
  return asText(pick(row, path), fallback);
}

export function toNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function asArray<T = any>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

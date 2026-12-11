import type { PaginationMeta } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1";

const ACCESS_COOKIE = "pp360_at";
const CSRF_COOKIE = "pp360_csrf";

export type QueryValue = string | number | boolean | null | undefined;

export interface ListResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface ApiProblem {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  errors?: unknown;
  requestId?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly fieldErrors: Record<string, string[]>;
  readonly requestId?: string;

  constructor(problem: ApiProblem, fallbackStatus = 500) {
    super(problem.detail ?? problem.title ?? "Request failed");
    this.name = "ApiError";
    this.status = problem.status ?? fallbackStatus;
    this.code = problem.code ?? "REQUEST_FAILED";
    this.details = problem.errors;
    this.requestId = problem.requestId;
    this.fieldErrors = extractFieldErrors(problem.errors);
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }
}

function extractFieldErrors(errors: unknown): Record<string, string[]> {
  if (!errors || typeof errors !== "object") return {};
  const fieldErrors = (errors as { fieldErrors?: unknown }).fieldErrors;
  if (!fieldErrors || typeof fieldErrors !== "object") return {};
  return fieldErrors as Record<string, string[]>;
}

/** Formats an API error with field-level validation details when present. */
export function formatApiError(error: unknown, fallback = "The request could not be completed."): string {
  if (!(error instanceof ApiError)) return fallback;
  const details = Object.entries(error.fieldErrors).flatMap(([field, messages]) =>
    messages.map((message) => `${field}: ${message}`),
  );
  if (details.length > 0) return `${error.message} — ${details.slice(0, 4).join("; ")}`;
  return error.message;
}

export function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const value = part.trim();
    if (value.startsWith(prefix)) return decodeURIComponent(value.slice(prefix.length));
  }
  return undefined;
}

export function hasSessionCookie(): boolean {
  return Boolean(readCookie(ACCESS_COOKIE));
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const base = `${API_BASE}${normalized}`;
  if (!query) return base;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

function isAuthEndpoint(path: string): boolean {
  return (
    path.startsWith("/auth/login") ||
    path.startsWith("/auth/firebase") ||
    path.startsWith("/auth/refresh") ||
    path.startsWith("/auth/logout")
  );
}

let refreshPromise: Promise<boolean> | null = null;

/** Rotates the refresh cookie once even when many requests fail together. */
export function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" },
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, QueryValue>;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Skip the automatic 401 → refresh → retry cycle. */
  skipRefresh?: boolean;
  /** Send the body as-is (used for raw document content). */
  rawBody?: boolean;
}

async function parseProblem(response: Response): Promise<ApiError> {
  try {
    const data = (await response.json()) as ApiProblem;
    return new ApiError(data, response.status);
  } catch {
    return new ApiError(
      { status: response.status, detail: response.statusText || "Request failed" },
      response.status,
    );
  }
}

async function execute<T>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.body !== undefined && !options.rawBody) {
    headers["Content-Type"] = "application/json";
  }

  if (method !== "GET") {
    const csrf = readCookie(CSRF_COOKIE);
    if (csrf) headers["X-CSRF-Token"] = csrf;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      credentials: "include",
      signal: options.signal,
      body:
        options.body === undefined
          ? undefined
          : options.rawBody
            ? (options.body as BodyInit)
            : JSON.stringify(options.body),
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      detail: "Cannot reach the API. Check that the backend is running on port 4000.",
    });
  }

  if (response.status === 401 && !retried && !options.skipRefresh && !isAuthEndpoint(path)) {
    const refreshed = await refreshSession();
    if (refreshed) return execute<T>(path, options, true);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    throw await parseProblem(response);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return (await response.text()) as unknown as T;
  }

  return (await response.json()) as T;
}

export async function apiGet<T>(
  path: string,
  query?: Record<string, QueryValue>,
  options?: Omit<RequestOptions, "method" | "query">,
): Promise<T> {
  return execute<T>(path, { ...options, method: "GET", query });
}

/** Paginated list helper that unwraps `{ data, meta }`. */
export async function apiList<T>(
  path: string,
  query?: Record<string, QueryValue>,
  options?: Omit<RequestOptions, "method" | "query">,
): Promise<ListResult<T>> {
  const payload = await execute<{ data: T[]; meta?: PaginationMeta }>(path, {
    ...options,
    method: "GET",
    query,
  });
  return {
    items: payload.data ?? [],
    meta:
      payload.meta ??
      ({
        page: 1,
        limit: payload.data?.length ?? 0,
        total: payload.data?.length ?? 0,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
      } satisfies PaginationMeta),
  };
}

export async function apiPost<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) {
  return execute<T>(path, { ...options, method: "POST", body });
}

export async function apiPatch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) {
  return execute<T>(path, { ...options, method: "PATCH", body });
}

export async function apiPut<T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) {
  return execute<T>(path, { ...options, method: "PUT", body });
}

export async function apiDelete<T>(path: string, options?: Omit<RequestOptions, "method">) {
  return execute<T>(path, { ...options, method: "DELETE" });
}

async function fetchWithRefresh(url: string, init: RequestInit, retried = false): Promise<Response> {
  const response = await fetch(url, init);
  if (response.status === 401 && !retried) {
    const refreshed = await refreshSession();
    if (refreshed) return fetchWithRefresh(url, init, true);
  }
  return response;
}

export async function apiBlob(path: string, query?: Record<string, QueryValue>): Promise<Blob> {
  const response = await fetchWithRefresh(buildUrl(path, query), { credentials: "include" });
  if (!response.ok) throw await parseProblem(response);
  return response.blob();
}

export async function apiUpload(path: string, file: File, method: "PUT" | "POST" = "PUT"): Promise<void> {
  const csrf = readCookie(CSRF_COOKIE);
  const response = await fetchWithRefresh(buildUrl(path), {
    method,
    credentials: "include",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
    },
    body: file,
  });
  if (!response.ok) throw await parseProblem(response);
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export { API_BASE };

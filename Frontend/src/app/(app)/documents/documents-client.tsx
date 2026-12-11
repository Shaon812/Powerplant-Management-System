"use client";

import * as React from "react";
import { Download, Plus, Search, Upload } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, apiBlob, apiDelete, apiList, apiPost, apiUpload, downloadBlob } from "@/lib/api";
import type { Row } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLookupOptions } from "@/features/lookups";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Select, Textarea, Checkbox } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { DataTable } from "@/components/data-table";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/status-badge";
import { formatBytes, formatDate } from "@/lib/format";
import { text } from "@/lib/rows";
import { DOCUMENT_STATUSES } from "@/config/options";

export default function DocumentsPage() {
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const categories = useLookupOptions("documentCategories");

  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState("");
  const [submit, setSubmit] = React.useState(false);
  const [file, setFile] = React.useState<File | null>(null);
  const debounced = useDebouncedValue(search.trim(), 300);

  const query = {
    page,
    limit,
    ...(debounced ? { search: debounced } : {}),
    ...(status ? { status } : {}),
    ...(categoryId ? { categoryId } : {}),
  };

  const listQuery = useQuery({
    queryKey: ["documents", query],
    queryFn: () => apiList<Row>("/documents", query),
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setExpiresAt("");
    setSubmit(false);
    setFile(null);
  };

  const upload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !file) {
      toast.error("A title and a file are required");
      return;
    }
    setBusy(true);
    let createdId: string | undefined;
    try {
      const key = `uploads/${crypto.randomUUID()}/${file.name}`;
      const created = await apiPost<{ data: { id: string } }>("/documents", {
        title: title.trim(),
        description: description.trim() || undefined,
        categoryId: categoryId || undefined,
        expiresAt: expiresAt || undefined,
        storageKey: key,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        submit,
      });
      createdId = created.data.id;
      await apiUpload(`/documents/${created.data.id}/content`, file, "PUT");
      toast.success("Document uploaded");
      setOpen(false);
      resetForm();
      setPage(1);
      await queryClient.invalidateQueries({ queryKey: ["documents"] });
    } catch (error) {
      // Metadata was created but the binary upload failed: archive the empty
      // record instead of leaving a document that points at missing content.
      if (createdId) {
        await apiDelete(`/documents/${createdId}`).catch(() => undefined);
        await queryClient.invalidateQueries({ queryKey: ["documents"] });
      }
      toast.error(error instanceof ApiError ? error.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const download = async (row: Row) => {
    try {
      const blob = await apiBlob(`/documents/${row.id}/content`);
      downloadBlob(blob, text(row, "fileName", "document"));
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Download failed");
    }
  };

  const rows = listQuery.data?.items ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Documents"
        description="Controlled documents with revisions, approvals and binary content."
        actions={
          can("document:create") ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="size-3.5" /> Upload document
            </Button>
          ) : null
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by code, title or description…"
              className="pl-8"
            />
          </div>
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="w-full text-xs sm:w-40"
          >
            <option value="">Status: all</option>
            {DOCUMENT_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
            className="w-full text-xs sm:w-56"
          >
            <option value="">Category: all</option>
            {categories.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <span className="text-[11px] text-muted-foreground sm:ml-auto">
            {listQuery.data?.meta?.total ?? 0} documents
          </span>
        </div>

        <DataTable
          columns={[
            {
              key: "code",
              header: "Document",
              render: (row) => (
                <div>
                  <p className="font-mono text-[10px] text-muted-foreground">{text(row, "code")}</p>
                  <p className="max-w-[300px] truncate font-medium">{text(row, "title")}</p>
                  <p className="text-[10px] text-muted-foreground">{text(row, "category.name")}</p>
                </div>
              ),
            },
            { key: "version", header: "Version", align: "center", render: (row) => `v${row.version}` },
            { key: "sizeBytes", header: "Size", align: "right", render: (row) => formatBytes(row.sizeBytes) },
            { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
            { key: "expiresAt", header: "Expires", render: (row) => formatDate(row.expiresAt) },
            { key: "updatedAt", header: "Updated", render: (row) => formatDate(row.updatedAt, "dd MMM yyyy") },
            {
              key: "download",
              header: "",
              align: "right",
              render: (row) => (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Download"
                  onClick={(event) => {
                    event.stopPropagation();
                    void download(row);
                  }}
                >
                  <Download className="size-3.5" />
                </Button>
              ),
            },
          ]}
          rows={rows}
          loading={listQuery.isLoading}
          error={listQuery.error}
          onRetry={() => void listQuery.refetch()}
          rowHref={(row) => `/documents/${row.id}`}
          emptyTitle="No documents"
          emptyDescription="Upload the first controlled document."
        />

        <Pagination
          meta={listQuery.data?.meta}
          page={page}
          limit={limit}
          busy={listQuery.isFetching}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
        />
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Upload document"
        description="Metadata is created first, then the binary content is stored as the current version."
        size="lg"
      >
        <form onSubmit={upload} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="doc-title">Title *</Label>
            <Input id="doc-title" value={title} onChange={(event) => setTitle(event.target.value)} required />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="doc-category">Category</Label>
              <Select id="doc-category" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                <option value="">Uncategorised</option>
                {categories.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doc-expires">Expires on</Label>
              <Input id="doc-expires" type="date" value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doc-file">File *</Label>
            <Input
              id="doc-file"
              type="file"
              className="h-auto py-1.5 text-xs"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            {file ? (
              <p className="text-[10px] text-muted-foreground">
                {file.name} · {formatBytes(file.size)}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="doc-description">Description</Label>
            <Textarea
              id="doc-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <Checkbox checked={submit} onChange={(event) => setSubmit(event.target.checked)} />
            Submit for approval immediately
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={busy}>
              <Upload className="size-3.5" /> Upload
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

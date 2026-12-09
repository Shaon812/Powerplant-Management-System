"use client";

import * as React from "react";
import { Download, FileUp, Link2, Plus } from "lucide-react";
import { toast } from "sonner";
import { ApiError, apiBlob, apiPost, apiUpload, downloadBlob } from "@/lib/api";
import type { Row } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { formatBytes, formatDate, formatNumber } from "@/lib/format";
import { asArray, text } from "@/lib/rows";

export function DocumentPanel({ record, refresh }: { record: Row; refresh: () => void }) {
  const { can } = useAuth();
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const [linkType, setLinkType] = React.useState("");
  const [linkId, setLinkId] = React.useState("");

  const versions = asArray<Row>(record.versions);
  const links = asArray<Row>(record.links);

  const upload = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      toast.error("Choose a file first");
      return;
    }
    setUploading(true);
    try {
      await apiUpload(`/documents/${record.id}/content`, file, "PUT");
      toast.success(`Uploaded ${file.name}`);
      if (fileRef.current) fileRef.current.value = "";
      refresh();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const download = async () => {
    setDownloading(true);
    try {
      const blob = await apiBlob(`/documents/${record.id}/content`);
      downloadBlob(blob, text(record, "fileName", "document"));
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const addLink = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!linkType.trim() || !linkId.trim()) return;
    try {
      await apiPost(`/documents/${record.id}/links`, { entityType: linkType.trim(), entityId: linkId.trim() });
      setLinkType("");
      setLinkId("");
      toast.success("Link added");
      refresh();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not add the link");
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>File content</CardTitle>
          <Button variant="outline" size="sm" onClick={() => void download()} loading={downloading}>
            <Download className="size-3.5" /> Download current
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-md border border-border/70 px-3 py-2 text-xs">
            <p className="font-medium">{text(record, "fileName")}</p>
            <p className="text-[10px] text-muted-foreground">
              {text(record, "mimeType")} · {formatBytes(record.sizeBytes)} · version {formatNumber(record.version, 0)}
            </p>
            {record.checksum ? (
              <p className="mt-1 break-all font-mono text-[9px] text-muted-foreground">sha256 {record.checksum}</p>
            ) : null}
          </div>

          {can("document:update") ? (
            <div className="space-y-2 rounded-md border border-dashed border-border p-3">
              <Label htmlFor="document-file">Upload a new version</Label>
              <Input id="document-file" ref={fileRef} type="file" className="h-auto py-1.5 text-xs" />
              <Button size="sm" onClick={() => void upload()} loading={uploading}>
                <FileUp className="size-3.5" /> Upload content
              </Button>
            </div>
          ) : null}

          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Versions</p>
            <div className="space-y-1">
              {versions.map((version) => (
                <div key={version.id} className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2 text-xs">
                  <span className="font-mono">v{version.version}</span>
                  <span className="min-w-0 flex-1 truncate px-2 text-muted-foreground">{text(version, "fileName")}</span>
                  <span>{formatBytes(version.sizeBytes)}</span>
                  <span className="ml-2 text-[10px] text-muted-foreground">{formatDate(version.createdAt, "dd MMM yyyy")}</span>
                </div>
              ))}
              {versions.length === 0 ? <p className="text-xs text-muted-foreground">No versions.</p> : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Entity links</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            {links.map((link) => (
              <div key={link.id} className="flex items-center gap-2 rounded-md border border-border/70 px-3 py-2 text-xs">
                <Link2 className="size-3.5 text-muted-foreground" />
                <Badge tone="blue">{text(link, "entityType")}</Badge>
                <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-muted-foreground">
                  {text(link, "entityId")}
                </span>
              </div>
            ))}
            {links.length === 0 ? <p className="text-xs text-muted-foreground">Not linked to any entity.</p> : null}
          </div>

          {can("document:update") ? (
            <form onSubmit={addLink} className="space-y-2 rounded-md border border-dashed border-border p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="link-type">Entity type</Label>
                  <Select id="link-type" value={linkType} onChange={(event) => setLinkType(event.target.value)}>
                    <option value="">Select…</option>
                    <option value="WorkOrder">Work order</option>
                    <option value="Equipment">Equipment</option>
                    <option value="Plant">Plant</option>
                    <option value="Employee">Employee</option>
                    <option value="Supplier">Supplier</option>
                    <option value="SafetyIncident">Safety incident</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="link-id">Entity ID</Label>
                  <Input id="link-id" value={linkId} onChange={(event) => setLinkId(event.target.value)} placeholder="UUID" />
                </div>
              </div>
              <Button type="submit" size="sm" variant="outline" disabled={!linkType || !linkId}>
                <Plus className="size-3.5" /> Add link
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

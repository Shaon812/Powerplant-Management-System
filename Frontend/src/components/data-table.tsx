"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { RowActions } from "@/components/record-actions";
import { asText, pick } from "@/lib/rows";
import type { ColumnDef } from "@/features/types";
import type { Row } from "@/lib/types";

export function DataTable({
  columns,
  rows,
  loading,
  error,
  onRetry,
  rowHref,
  rowActions,
  emptyTitle,
  emptyDescription,
  emptyAction,
}: {
  columns: ColumnDef[];
  rows: Row[];
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  rowHref?: (row: Row) => string;
  rowActions?: import("@/features/types").ActionDef[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
}) {
  const router = useRouter();

  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : "Unexpected error"}
        onRetry={onRetry}
      />
    );
  }

  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? "No records found"}
        description={emptyDescription ?? "Adjust your filters or create the first record."}
        action={emptyAction}
      />
    );
  }

  const hasActions = Boolean(rowActions && rowActions.length > 0);

  return (
    <Table>
      <THead>
        <TR className="hover:bg-transparent">
          {columns.map((column) => (
            <TH
              key={column.key + column.header}
              className={
                column.align === "right" ? "text-right" : column.align === "center" ? "text-center" : undefined
              }
            >
              {column.header}
            </TH>
          ))}
          {hasActions ? <TH className="w-10 text-right"> </TH> : null}
        </TR>
      </THead>
      <TBody>
        {rows.map((row, rowIndex) => {
          const href = rowHref?.(row);
          const content = (column: ColumnDef) => {
            if (column.render) return column.render(row);
            return asText(pick(row, column.key));
          };

          return (
            <TR
              key={row.id ?? rowIndex}
              className={href ? "cursor-pointer" : undefined}
              onClick={() => {
                if (href) router.push(href);
              }}
            >
              {columns.map((column, columnIndex) => (
                <TD
                  key={column.key + column.header}
                  className={
                    column.align === "right"
                      ? "text-right"
                      : column.align === "center"
                        ? "text-center"
                        : undefined
                  }
                >
                  {columnIndex === 0 && href ? (
                    <Link
                      href={href}
                      className="font-medium text-foreground hover:text-primary hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {content(column)}
                    </Link>
                  ) : (
                    content(column)
                  )}
                </TD>
              ))}
              {hasActions ? (
                <TD className="text-right">
                  <RowActions actions={rowActions!} row={row} />
                </TD>
              ) : null}
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}

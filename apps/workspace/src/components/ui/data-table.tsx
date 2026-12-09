import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@pakfactory/ui/lib/utils";

export type DataTableColumn<T> = {
  id: string;
  header: string;
  align?: "left" | "right";
  cellClassName?: string;
  cell: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  rows: readonly T[];
  getRowKey: (row: T) => string;
  columns: readonly DataTableColumn<T>[];
  getRowHref?: (row: T) => string;
  emptyState?: ReactNode;
};

/**
 * Props-only generic data table for @pakfactory/workspace (ADR-013).
 * No feature-specific types, copy, or data fetching.
 */
export function DataTable<T>({
  rows,
  getRowKey,
  columns,
  getRowHref,
  emptyState,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      <div className="overflow-x-auto">
        <table className="w-full min-w-160 border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs font-medium text-muted-foreground">
              {columns.map((column) => (
                <th
                  key={column.id}
                  className={cn(
                    "px-4 py-2 font-medium",
                    column.align === "right" && "text-right tabular-nums",
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const href = getRowHref?.(row);
              return (
                <tr
                  key={getRowKey(row)}
                  className="border-b border-border last:border-b-0 transition-colors hover:bg-muted/50"
                >
                  {columns.map((column) => {
                    const content = column.cell(row);
                    return (
                      <td
                        key={column.id}
                        className={cn(
                          "px-4 py-2",
                          column.align === "right" && "text-right tabular-nums",
                          column.cellClassName,
                        )}
                      >
                        {href ? (
                          <Link href={href} className="block min-w-0">
                            {content}
                          </Link>
                        ) : (
                          content
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

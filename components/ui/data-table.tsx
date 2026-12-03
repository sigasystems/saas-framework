"use client";

import { type ReactNode, useMemo, useState } from "react";

import { ArrowUpDown, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export type DataTableColumn<TData> = {
  id: string;
  header: string;
  accessor?: (row: TData) => string | number | Date | null | undefined;
  cell: (row: TData) => ReactNode;
  sortable?: boolean;
};

export type DataTableProps<TData> = {
  columns: DataTableColumn<TData>[];
  data: TData[];
  getRowKey: (row: TData) => string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  pageSize?: number;
};

/**
 * Reusable, sortable, searchable, and paginated data table.
 */
export function DataTable<TData>({
  columns,
  data,
  getRowKey,
  searchPlaceholder = "Search...",
  emptyMessage = "No results found.",
  pageSize = 10,
}: DataTableProps<TData>) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<{ id: string; desc: boolean } | null>(null);
  const [pageIndex, setPageIndex] = useState(0);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data;

    return data.filter((row) =>
      columns.some((col) => {
        if (!col.accessor) return false;
        const value = col.accessor(row);
        return value !== null && value !== undefined && String(value).toLowerCase().includes(query);
      })
    );
  }, [columns, data, search]);

  const sorted = useMemo(() => {
    if (!sortBy) return filtered;
    const col = columns.find((c) => c.id === sortBy.id);
    if (!col?.accessor) return filtered;

    const accessor = col.accessor;
    return [...filtered].sort((a, b) => {
      const av = accessor(a);
      const bv = accessor(b);
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;

      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortBy.desc ? -cmp : cmp;
    });
  }, [columns, filtered, sortBy]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);
  const pagedRows = useMemo(
    () => sorted.slice(safePageIndex * pageSize, (safePageIndex + 1) * pageSize),
    [pageSize, safePageIndex, sorted]
  );

  const toggleSort = (id: string) => {
    setSortBy((prev) => (prev?.id === id ? { id, desc: !prev.desc } : { id, desc: false }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="relative w-full max-w-xs">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPageIndex(0);
            }}
            placeholder={searchPlaceholder}
            className="pl-8"
          />
        </div>
        <span className="text-muted-foreground shrink-0 text-xs">{sorted.length} total</span>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.id}>
                {col.sortable && col.accessor ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(col.id)}
                    className="hover:text-foreground inline-flex items-center gap-1 font-medium"
                  >
                    {col.header}
                    <ArrowUpDown className="size-3.5 opacity-60" />
                  </button>
                ) : (
                  col.header
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {pagedRows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="text-muted-foreground py-8 text-center"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            pagedRows.map((row) => (
              <TableRow key={getRowKey(row)}>
                {columns.map((col) => (
                  <TableCell key={col.id}>{col.cell(row)}</TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          Page {safePageIndex + 1} of {pageCount}
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={safePageIndex === 0}
            onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={safePageIndex + 1 >= pageCount}
            onClick={() => setPageIndex((p) => Math.min(pageCount - 1, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { SearchResult } from "@/lib/types";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { Spinner } from "@/components/ui/feedback";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/cn";

const TYPE_ROUTES: Record<string, (id: string) => string> = {
  plant: (id) => `/assets/plants/${id}`,
  unit: () => `/assets/units`,
  equipment: (id) => `/assets/equipment/${id}`,
  "inventory-item": () => `/inventory/items`,
  "work-order": (id) => `/maintenance/work-orders/${id}`,
  document: (id) => `/documents/${id}`,
  employee: (id) => `/workforce/employees/${id}`,
  supplier: (id) => `/procurement/suppliers/${id}`,
};

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const debounced = useDebouncedValue(query.trim(), 250);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const searchQuery = useQuery({
    queryKey: ["global-search", debounced],
    queryFn: async () => {
      const payload = await apiGet<{ data: { results: SearchResult[] } }>("/search", {
        q: debounced,
        limit: 8,
      });
      return payload.data.results;
    },
    enabled: open && debounced.length > 1,
  });

  const groups = React.useMemo(() => {
    const map = new Map<string, SearchResult[]>();
    for (const result of searchQuery.data ?? []) {
      const list = map.get(result.type) ?? [];
      list.push(result);
      map.set(result.type, list);
    }
    return [...map.entries()];
  }, [searchQuery.data]);

  const go = (result: SearchResult) => {
    const route = TYPE_ROUTES[result.type];
    if (!route) return;
    onClose();
    router.push(route(result.id));
  };

  return (
    <Dialog open={open} onClose={onClose} title="Global search" description="Search assets, work orders, documents, people and suppliers.">
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Type at least two characters…"
            className="pl-9"
          />
        </div>

        <div className="max-h-80 space-y-4 overflow-y-auto scrollbar-thin">
          {searchQuery.isFetching ? (
            <div className="flex items-center justify-center py-6">
              <Spinner />
            </div>
          ) : null}

          {!searchQuery.isFetching && debounced.length > 1 && groups.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No matches found.</p>
          ) : null}

          {debounced.length <= 1 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Search is permission-aware and limited to the plants you can access.
            </p>
          ) : null}

          {groups.map(([type, results]) => (
            <div key={type}>
              <p className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {type.replace("-", " ")}
              </p>
              <div className="space-y-0.5">
                {results.map((result) => (
                  <button
                    key={`${result.type}-${result.id}`}
                    type="button"
                    onClick={() => go(result)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{result.title}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {result.subtitle ?? result.type}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Dialog>
  );
}

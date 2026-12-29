"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

const PAGE_SIZE = 25;

/** One page of the rows. Changing the filters goes back to the first page. */
export function usePages<T>(rows: T[], filters: string) {
  const [chosen, setChosen] = useState({ filters, page: 1 });
  if (chosen.filters !== filters) setChosen({ filters, page: 1 });
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = chosen.filters === filters ? Math.min(chosen.page, pages) : 1;
  return {
    shown: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    pager: {
      page,
      pages,
      total: rows.length,
      onPage: (next: number) => {
        setChosen({ filters, page: next });
        window.scrollTo({ top: 0 });
      },
    },
  };
}

export function Pager({ page, pages, total, onPage }: ReturnType<typeof usePages>["pager"]) {
  if (pages === 1) return null;
  const first = (page - 1) * PAGE_SIZE + 1;
  return (
    <nav aria-label="Halaman" className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p role="status" className="text-muted-foreground text-sm tabular-nums">
        {first} sampai {Math.min(page * PAGE_SIZE, total)} dari {total}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="lg" disabled={page === 1} onClick={() => onPage(page - 1)}>
          Sebelumnya
        </Button>
        <span className="text-sm tabular-nums">
          {page} / {pages}
        </span>
        <Button variant="outline" size="lg" disabled={page === pages} onClick={() => onPage(page + 1)}>
          Berikutnya
        </Button>
      </div>
    </nav>
  );
}

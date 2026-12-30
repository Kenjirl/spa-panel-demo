"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PanelTabsProps<T extends string> {
  label: string;
  tabs: { value: T; label: string; content: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}

/** Tabs in a bar, the current one underlined. The bar scrolls sideways when a phone is too narrow for all of them. */
export function PanelTabs<T extends string>({ label, tabs, value, onChange }: PanelTabsProps<T>) {
  const bar = useRef<HTMLDivElement>(null);

  // A button elsewhere can open a tab that is scrolled out of sight.
  useEffect(() => {
    const current = bar.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
    if (!bar.current || !current) return;
    bar.current.scrollLeft = current.offsetLeft - (bar.current.clientWidth - current.offsetWidth) / 2;
  }, [value]);

  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as T)} className="gap-6">
      <div ref={bar} className="bg-card relative overflow-x-auto rounded-lg border px-2">
        <TabsList variant="line" aria-label={label} className="gap-2 p-0 group-data-horizontal/tabs:h-12">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              data-tab={tab.value}
              className="data-active:text-primary dark:data-active:text-primary after:bg-primary text-muted-foreground h-full px-3 group-data-horizontal/tabs:after:bottom-0 focus-visible:ring-inset"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value} className="text-base">
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}

"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface PanelTabsProps<T extends string> {
  label: string;
  tabs: { value: T; label: string; content: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}

/** Tabs in a bar, the current one filled like the current page in the sidebar. The bar scrolls sideways when a phone is too narrow for all of them. */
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
      <div ref={bar} className="bg-card relative overflow-x-auto rounded-lg border [scrollbar-width:none]">
        <TabsList
          aria-label={label}
          className="gap-1 bg-transparent p-1 group-data-horizontal/tabs:h-13 md:group-data-horizontal/tabs:h-11"
        >
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              data-tab={tab.value}
              className="text-muted-foreground data-active:bg-sidebar-accent data-active:text-primary dark:data-active:bg-sidebar-accent dark:data-active:text-primary h-full px-3 group-data-[variant=default]/tabs-list:data-active:shadow-none focus-visible:ring-inset data-active:font-semibold dark:data-active:border-transparent"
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

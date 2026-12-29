"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useSpa } from "@/lib/spa/store";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const customers = useSpa((state) => state.customers).filter((customer) => !customer.deleted_at);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((previous) => !previous);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const goTo = (url: string) => {
    setOpen(false);
    router.push(url);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} variant="ghost" className="text-muted-foreground font-normal">
        <Search aria-hidden="true" />
        Cari pelanggan
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Cari" description="Cari pelanggan atau halaman">
        <Command>
          <CommandInput placeholder="Nama, nomor HP, atau halaman" />
          <CommandList>
            <CommandEmpty>Tidak ada yang cocok.</CommandEmpty>
            <CommandGroup heading="Pelanggan">
              {customers.map((customer) => (
                <CommandItem
                  key={customer.id}
                  value={`${customer.name} ${customer.phone} ${customer.id}`}
                  onSelect={() => goTo(`/dashboard/pelanggan/detail?id=${encodeURIComponent(customer.id)}`)}
                >
                  {customer.name}
                  <span className="text-muted-foreground">{customer.phone}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Halaman">
              {sidebarItems
                .flatMap((group) => group.items)
                .map(({ title, url, icon: Icon }) => (
                  <CommandItem key={url} value={title} onSelect={() => goTo(url)}>
                    <Icon aria-hidden="true" />
                    {title}
                  </CommandItem>
                ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

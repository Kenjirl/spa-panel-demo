"use client";

import { useState } from "react";

import { cn } from "cn";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSpa } from "@/lib/spa/store";

import { attempt } from "../../_components/attempt";
import { SettingsSection } from "./settings-section";

interface ResourceListProps {
  kind: "therapists" | "rooms";
  title: string;
  itemName: string;
}

export function ResourceList({ kind, title, itemName }: ResourceListProps) {
  const items = useSpa((state) => state[kind]);
  const saveResource = useSpa((state) => state.saveResource);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const run = async (save: () => Promise<unknown>) => {
    setSaving(true);
    const ok = await attempt(async () => {
      await save();
    });
    setSaving(false);
    return ok;
  };
  const activeCount = items.filter((item) => item.active).length;

  return (
    <SettingsSection
      title={title}
      description="Langsung tersimpan. Yang tidak aktif tetap ada di riwayat, tapi tidak bisa dipilih untuk booking."
    >
      <ul className="divide-y border-y">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 py-2">
            <Input
              aria-label={`Nama ${itemName} ${item.name}`}
              defaultValue={item.name}
              className={cn(!item.active && "text-muted-foreground")}
              onBlur={async ({ target }) => {
                const name = target.value.trim();
                if (!name) target.value = item.name;
                else if (name !== item.name) {
                  const ok = await attempt(async () => {
                    await saveResource(kind, { name, active: item.active }, item.id);
                    toast.success(`${name} disimpan`);
                  });
                  if (!ok) target.value = item.name;
                }
              }}
            />
            <Button
              variant="outline"
              className="w-28"
              // Every booking needs a therapist, so the last one has to stay.
              disabled={saving || (kind === "therapists" && item.active && activeCount === 1)}
              aria-label={`${item.active ? "Nonaktifkan" : "Aktifkan"} ${item.name}`}
              onClick={async () => {
                const active = !item.active;
                if (await run(() => saveResource(kind, { name: item.name, active }, item.id))) {
                  toast.success(`${item.name} ${active ? "diaktifkan" : "dinonaktifkan"}`);
                }
              }}
            >
              {item.active ? "Nonaktifkan" : "Aktifkan"}
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const name = newName.trim();
          if (!name) return;
          if (await run(() => saveResource(kind, { name, active: true }))) {
            toast.success(`${name} ditambahkan`);
            setNewName("");
          }
        }}
      >
        <Input
          aria-label={`Nama ${itemName} baru`}
          placeholder={`Nama ${itemName} baru`}
          required
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
        />
        <Button type="submit" className="w-28" disabled={saving}>
          Tambah
        </Button>
      </form>
    </SettingsSection>
  );
}

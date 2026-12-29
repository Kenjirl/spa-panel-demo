"use client";

import { PageHeader } from "../../_components/page-header";
import { ResourceList } from "./resource-list";
import { SettingsForm } from "./settings-form";

export function Pengaturan() {
  return (
    <>
      <PageHeader title="Pengaturan" />
      <div className="grid items-start gap-6 xl:grid-cols-[3fr_2fr]">
        <SettingsForm />
        <div className="flex flex-col gap-6">
          <ResourceList kind="therapists" title="Terapis" itemName="terapis" />
          <ResourceList kind="rooms" title="Ruangan" itemName="ruangan" />
        </div>
      </div>
    </>
  );
}

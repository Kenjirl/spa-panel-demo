import { PageHeader } from "../../_components/page-header";
import { SettingsForm } from "./settings-form";

export function Pengaturan() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Pengaturan" />
      <SettingsForm />
    </div>
  );
}

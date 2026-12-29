import { toast } from "sonner";

/** Runs a save and shows why it failed. Returns whether it worked. */
export async function attempt(save: () => Promise<void>) {
  try {
    await save();
    return true;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Tidak tersimpan. Coba lagi.");
    return false;
  }
}

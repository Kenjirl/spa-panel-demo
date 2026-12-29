import { useSpa } from "@/lib/spa/store";

const toNames = (items: { id: string; name: string }[]) => new Map(items.map(({ id, name }) => [id, name]));

/** Names for the ids stored on a visit. */
export function useNames() {
  const customers = toNames(useSpa((state) => state.customers));
  const treatments = toNames(useSpa((state) => state.treatments));
  const therapists = toNames(useSpa((state) => state.therapists));
  const rooms = toNames(useSpa((state) => state.rooms));

  return {
    customer: (id: string) => customers.get(id) ?? "Pelanggan tidak ditemukan",
    treatment: (id: string) => treatments.get(id) ?? "Perawatan tidak ditemukan",
    therapist: (id: string) => therapists.get(id) ?? "Terapis tidak ditemukan",
    room: (id: string | null) => (id ? (rooms.get(id) ?? "Ruangan tidak ditemukan") : "Tanpa ruangan"),
  };
}

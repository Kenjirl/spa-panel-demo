import {
  CalendarDays,
  ClipboardList,
  DoorOpen,
  Flower2,
  HandHeart,
  House,
  type LucideIcon,
  MessageCircle,
  Settings,
  Users,
  Wallet,
} from "lucide-react";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const beranda: NavItem = { title: "Beranda", url: "/dashboard/beranda", icon: House };
const jadwal: NavItem = { title: "Jadwal", url: "/dashboard/jadwal", icon: CalendarDays };
const pelanggan: NavItem = { title: "Pelanggan", url: "/dashboard/pelanggan", icon: Users };
const kunjungan: NavItem = { title: "Kunjungan", url: "/dashboard/kunjungan", icon: ClipboardList };
const perawatan: NavItem = { title: "Perawatan", url: "/dashboard/perawatan", icon: Flower2 };
const tindakLanjut: NavItem = { title: "Tindak Lanjut", url: "/dashboard/tindak-lanjut", icon: MessageCircle };
const terapis: NavItem = { title: "Terapis", url: "/dashboard/terapis", icon: HandHeart };
const ruangan: NavItem = { title: "Ruangan", url: "/dashboard/ruangan", icon: DoorOpen };
const keuangan: NavItem = { title: "Keuangan", url: "/dashboard/keuangan", icon: Wallet };
const pengaturan: NavItem = { title: "Pengaturan", url: "/dashboard/pengaturan", icon: Settings };

export const sidebarItems: NavGroup[] = [
  { label: "Setiap hari", items: [beranda, jadwal, kunjungan, tindakLanjut] },
  { label: "Data spa", items: [pelanggan, perawatan, terapis, ruangan] },
  { label: "Finansial", items: [keuangan] },
  { label: "Pengaturan", items: [pengaturan] },
];

/** One tap away on a phone. The rest is behind "Menu". */
export const bottomNavItems: NavItem[] = [beranda, jadwal, kunjungan, tindakLanjut];

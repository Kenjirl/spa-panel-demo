"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "cn";

const LINKS = [
  ["Jadwal", "/jadwal"],
  ["Perawatan", "/perawatan"],
];

export function PublicNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu utama" className="flex">
      {LINKS.map(([title, url]) => (
        <Link
          key={url}
          href={url}
          aria-current={path.startsWith(url) ? "page" : undefined}
          className={cn(
            "hover:bg-accent flex min-h-11 items-center rounded-md px-3",
            path.startsWith(url) && "text-primary font-semibold underline underline-offset-8",
          )}
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}

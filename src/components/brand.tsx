import { cn } from "cn";

import { APP_CONFIG } from "@/config/app-config";

/** Text in place of a logo. Put your own logo here. */
export function Brand({ variant, className }: { variant: "full" | "emblem"; className?: string }) {
  return (
    <span
      role="img"
      aria-label={APP_CONFIG.name}
      className={cn(
        "text-primary font-heading block text-center font-semibold whitespace-nowrap",
        variant === "full" ? "text-xl" : "bg-primary text-primary-foreground size-9 rounded-md text-xl leading-9",
        className,
      )}
    >
      {variant === "full" ? APP_CONFIG.name : APP_CONFIG.name[0]}
    </span>
  );
}

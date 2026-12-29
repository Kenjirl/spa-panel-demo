"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { setSignedIn } from "@/lib/spa/data";

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      onClick={() => {
        setSignedIn(false);
        router.replace("/masuk");
      }}
    >
      Keluar
    </Button>
  );
}

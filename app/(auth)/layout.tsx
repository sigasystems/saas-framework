import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { ArrowLeft } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-muted/40 text-foreground flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Image
            src="/siga-logo.png"
            alt="Siga Systems"
            width={28}
            height={28}
            className="size-7 rounded-md object-contain"
          />
          <span className="text-sm font-semibold">Siga</span>
        </Link>

        <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft data-icon="inline-start" />
          Home
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-4 pb-10">
        {children}
      </main>

      <footer className="text-muted-foreground px-4 pb-6 text-center text-xs">
        Protected with encrypted sessions and verified access controls.
      </footer>
    </div>
  );
}

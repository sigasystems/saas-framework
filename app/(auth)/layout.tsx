import type { ReactNode } from "react";
import Link from "next/link";

import { ArrowLeft, Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-muted/40 text-foreground flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-lg">
            <Sparkles className="size-3.5" />
          </span>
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

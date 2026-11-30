"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export function DashboardClient({ email }: { email: string }) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      router.replace("/login");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div>
      <div className="row-span-3">Navbar</div>
      <div className="grid grid-flow-col grid-rows-3 gap-4">
        <div className="row-span-2 bg-blue-400">Sidebar</div>
        <div className="col-span-2 row-span-2 bg-blue-400">
          <h1 className="text-2xl">Hello, {email}</h1>
          <Button variant="outline" disabled={isSigningOut} onClick={handleSignOut}>
            {isSigningOut && <Spinner />}
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}

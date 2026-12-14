"use client";

import { userSchema } from "@repo/shared";
import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ApiError, apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

export default function HomePage() {
  const router = useRouter();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch("/me", userSchema),
    retry: false,
  });

  useEffect(() => {
    if (me.error instanceof ApiError && me.error.status === 401) router.replace("/login");
  }, [me.error, router]);

  async function signOut() {
    await authClient.signOut();
    router.replace("/login");
  }

  return (
    <main className="mx-auto flex max-w-3xl items-center justify-between p-6">
      <h1 className="text-xl font-semibold">Back-office</h1>
      {me.data && (
        <div className="flex items-center gap-3 text-sm">
          <span>{me.data.email}</span>
          <Button variant="outline" size="sm" onClick={signOut}>
            <LogOut />
            Déconnexion
          </Button>
        </div>
      )}
    </main>
  );
}

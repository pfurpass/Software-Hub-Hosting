"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Server } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { logout } from "@/lib/auth-client";
import { Button, LinkButton } from "@/components/ui/Button";

export function Navbar() {
  const { user, loading } = useAuth();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-white">
            <Server className="size-4" />
          </span>
          NovaHost
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          <Link href="/#plans" className="hover:text-foreground transition-colors">
            Server
          </Link>
          <Link href="/#features" className="hover:text-foreground transition-colors">
            Funktionen
          </Link>
          <Link href="/#faq" className="hover:text-foreground transition-colors">
            FAQ
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {loading ? null : user ? (
            <>
              <LinkButton href="/dashboard" variant="secondary" size="sm">
                Dashboard
              </LinkButton>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await logout();
                  router.push("/");
                  router.refresh();
                }}
              >
                Abmelden
              </Button>
            </>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm">
                Anmelden
              </LinkButton>
              <LinkButton href="/register" variant="primary" size="sm">
                Server bestellen
              </LinkButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

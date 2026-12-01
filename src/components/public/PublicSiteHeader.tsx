"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandLogo from "@/components/BrandLogo";
import { useAuth } from "@/providers/AuthProvider";
import { Button, buttonVariants } from "@/components/ui/button";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/prompts", label: "Prompts" },
  { href: "/guides", label: "Guides" },
];

/** Top bar for public content pages (prompt library, recap): browse, then join or open the app. */
export default function PublicSiteHeader() {
  const { user, loading, openSignInModal } = useAuth();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-sticky border-b border-line bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-4 sm:gap-2">
        <Link href="/" aria-label="MindFuel home" className="mr-auto flex shrink-0 items-center">
          <BrandLogo priority className="h-7 sm:h-8" />
        </Link>
        <nav aria-label="Site" className="flex items-center gap-0.5 sm:gap-1">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "px-2.5 sm:px-3",
                  active && "bg-accent",
                )}
              >
                {link.label}
              </Link>
            );
          })}
          {loading ? (
            <span className="ml-1 h-9 w-[5.5rem] rounded-control bg-surface-elevated" aria-hidden />
          ) : user ? (
            <Link href="/feed" className={cn(buttonVariants({ variant: "primary", size: "sm" }), "ml-1")}>
              Open app
            </Link>
          ) : (
            <Button variant="primary" size="sm" onClick={openSignInModal} className="ml-1">
              {copy.nav.joinFree}
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}

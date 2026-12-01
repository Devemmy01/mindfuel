import type React from "react";
import PublicSiteHeader from "@/components/public/PublicSiteHeader";
import PublicSiteFooter from "@/components/public/PublicSiteFooter";

export default function PromptsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicSiteHeader />
      <div className="flex-1">{children}</div>
      <PublicSiteFooter />
    </div>
  );
}

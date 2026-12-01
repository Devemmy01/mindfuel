"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { isRecapSeason, recapYear } from "@/lib/recap";

const DISMISS_PREFIX = "mindfuel:recap-banner:dismissed:";

/**
 * In December and January, invites members to their year in reflection.
 * Dismissing it hides it for that recap year only.
 */
export default function RecapBanner() {
  const { user } = useAuth();
  const [year, setYear] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!isRecapSeason()) return;
    const current = recapYear();
    try {
      if (localStorage.getItem(`${DISMISS_PREFIX}${current}`)) return;
    } catch {
      // Storage unavailable: show it; dismissing just won't persist.
    }
    setYear(current);
  }, []);

  if (!user || !year) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(`${DISMISS_PREFIX}${year}`, "1");
    } catch {
      // Hidden for this visit only.
    }
    setYear(null);
  };

  return (
    <div className="relative isolate overflow-hidden rounded-card bg-[#06120c] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-16 -z-10 size-48 rounded-full opacity-80 blur-2xl"
        style={{ background: "radial-gradient(closest-side, rgba(0,191,99,0.6), transparent)" }}
      />
      <Link href="/recap" className="flex items-center gap-3 p-4 pr-12">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#00bf63] text-[#06120c]">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-body-sm font-semibold">Your {year} in reflection is ready</span>
          <span className="block text-caption text-white/65">Your streaks, your words, your year. Plus a card to share.</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-white/70" aria-hidden />
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Hide the recap invitation"
        className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

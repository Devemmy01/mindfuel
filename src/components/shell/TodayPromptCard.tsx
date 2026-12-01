"use client";

import React from "react";
import Link from "next/link";
import { PenLine } from "lucide-react";
import type { DailyPrompt } from "@/lib/dailyPrompts";
import { useTodayPrompt } from "@/hooks/useTodayPrompt";
import { copy } from "@/lib/copy";

export function composeHref(prompt: Pick<DailyPrompt, "id" | "question">) {
  return `/create?prompt=${encodeURIComponent(prompt.question)}&promptId=${prompt.id}`;
}

/** Compact "today's prompt" summary for the right rail. */
export default function TodayPromptCard() {
  const prompt = useTodayPrompt();

  return (
    <section aria-labelledby="rail-prompt-title" className="rounded-card border border-line bg-surface p-4">
      <h2 id="rail-prompt-title" className="text-micro font-semibold uppercase tracking-wider text-primary-text">
        Today&apos;s prompt
      </h2>
      <p className="mt-2 min-h-12 text-body font-semibold text-foreground">
        {prompt ? prompt.question : <span className="skeleton inline-block h-5 w-4/5" aria-hidden />}
      </p>
      {prompt ? (
        <div className="mt-3 flex items-center justify-between gap-2">
        <Link
          href={composeHref(prompt)}
          className="inline-flex h-9 items-center gap-2 rounded-control border border-line bg-surface-elevated px-3 text-caption font-semibold text-foreground transition-colors hover:border-line-strong"
        >
          <PenLine className="size-4" aria-hidden />
          {copy.prompt.cta}
        </Link>
        <Link href="/prompts" className="text-caption font-semibold text-primary-text hover:underline">
          More prompts
        </Link>
        </div>
      ) : null}
    </section>
  );
}

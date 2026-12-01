import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import type { DailyPrompt } from "@/lib/dailyPrompts";
import { promptPath } from "@/lib/prompt-library";
import { cn } from "@/lib/utils";

/** One question in a list, linking to its page, with its public answer count when it has any. */
export default function PromptRow({
  prompt,
  answers = 0,
  index,
  className,
}: {
  prompt: DailyPrompt;
  answers?: number;
  index?: number;
  className?: string;
}) {
  return (
    <li className={className}>
      <Link
        href={promptPath(prompt)}
        className={cn(
          "group flex min-h-14 items-center gap-3 rounded-card border border-line bg-surface px-4 py-3",
          "transition-colors duration-fast hover:border-line-strong hover:bg-surface-elevated",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {index !== undefined ? (
          <span className="w-7 shrink-0 text-right text-micro font-semibold tabular-nums text-subtle-foreground">
            {index}
          </span>
        ) : null}
        <span className="min-w-0 flex-1 text-body-sm font-medium text-foreground">{prompt.question}</span>
        {answers > 0 ? (
          <span
            className="flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-micro font-semibold tabular-nums text-primary-text"
            title={`${answers} public ${answers === 1 ? "answer" : "answers"}`}
          >
            <MessageCircle className="size-3" aria-hidden />
            {answers}
            <span className="sr-only"> {answers === 1 ? "answer" : "answers"}</span>
          </span>
        ) : null}
        <ChevronRight
          className="size-4 shrink-0 text-subtle-foreground transition-transform duration-fast group-hover:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </li>
  );
}

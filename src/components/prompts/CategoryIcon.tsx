import {
  CalendarCheck,
  Clapperboard,
  Coffee,
  Fingerprint,
  Heart,
  Laugh,
  MessagesSquare,
  PartyPopper,
  Sprout,
  Users,
  VenetianMask,
  type LucideIcon,
} from "lucide-react";
import { accentForeground, type PromptCategory, type PromptCategoryKey } from "@/lib/prompt-library";
import { cn } from "@/lib/utils";

const ICONS: Record<PromptCategoryKey, LucideIcon> = {
  heart: Heart,
  growth: Sprout,
  habits: CalendarCheck,
  life: Fingerprint,
  fun: PartyPopper,
  social: Users,
  talk: MessagesSquare,
  hypothetical: Coffee,
  confession: VenetianMask,
  humor: Laugh,
  pop: Clapperboard,
};

/** The category's icon on a tile filled with its accent colour. */
export default function CategoryIcon({
  category,
  size = "md",
  className,
}: {
  category: PromptCategory;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const Icon = ICONS[category.key];
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center",
        size === "sm" && "size-7 rounded-control [&>svg]:size-3.5",
        size === "md" && "size-10 rounded-card [&>svg]:size-5",
        size === "lg" && "size-14 rounded-[16px] [&>svg]:size-7",
        className,
      )}
      style={{ backgroundColor: category.accent, color: accentForeground(category.accent) }}
    >
      <Icon strokeWidth={2.25} />
    </span>
  );
}

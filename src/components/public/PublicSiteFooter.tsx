import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import { PROMPT_CATEGORIES, categoryPath } from "@/lib/prompt-library";

/** Footer for public content pages, with links into every prompt category. */
export default function PublicSiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-[1fr_2fr]">
        <div>
          <BrandLogo className="h-7" />
          <p className="mt-3 max-w-xs text-caption text-muted-foreground">
            A calm place to think out loud. Answer one honest question a day and see how others answered.
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          <nav aria-label="Prompt categories">
            <h2 className="text-micro font-semibold uppercase tracking-wider text-subtle-foreground">Prompts</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-caption sm:grid-cols-1">
              {PROMPT_CATEGORIES.slice(0, 6).map((category) => (
                <li key={category.slug}>
                  <Link href={categoryPath(category)} className="text-muted-foreground hover:text-foreground">
                    {category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/prompts" className="font-semibold text-primary-text hover:underline">
                  All prompts
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="About MindFuel">
            <h2 className="text-micro font-semibold uppercase tracking-wider text-subtle-foreground">MindFuel</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-caption sm:grid-cols-1">
              <li><Link href="/about" className="text-muted-foreground hover:text-foreground">About</Link></li>
              <li><Link href="/guides" className="text-muted-foreground hover:text-foreground">Guides</Link></li>
              <li><Link href="/feed" className="text-muted-foreground hover:text-foreground">Browse reflections</Link></li>
              <li><Link href="/terms#community-guidelines" className="text-muted-foreground hover:text-foreground">Community guidelines</Link></li>
              <li><Link href="/privacy" className="text-muted-foreground hover:text-foreground">Privacy</Link></li>
              <li><Link href="/terms" className="text-muted-foreground hover:text-foreground">Terms</Link></li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}

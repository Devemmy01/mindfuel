import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Lightbulb, PenLine, Shuffle } from "lucide-react";
import CategoryIcon from "@/components/prompts/CategoryIcon";
import PromptRow from "@/components/prompts/PromptRow";
import { buttonVariants } from "@/components/ui/button";
import { composeHref } from "@/lib/links";
import { getPromptAnswerCounts } from "@/lib/prompt-answers";
import {
  PROMPT_CATEGORIES,
  accentTint,
  categoryForSlug,
  categoryPath,
  promptPath,
  promptsInCategory,
} from "@/lib/prompt-library";
import { absoluteUrl, defaultOgImage, siteName } from "@/lib/seo";

export const revalidate = 600;

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return PROMPT_CATEGORIES.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = categoryForSlug((await params).category);
  if (!category) return {};
  const count = promptsInCategory(category.key).length;
  const url = absoluteUrl(categoryPath(category));
  const title = `${count} ${category.title}`;
  return {
    title,
    description: category.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: `${title} | MindFuel`,
      description: category.description,
      url,
      siteName,
      images: [{ url: defaultOgImage, width: 1200, height: 630, alt: category.title }],
    },
    twitter: { card: "summary_large_image", title: `${title} | MindFuel`, description: category.description, images: [defaultOgImage] },
  };
}

export default async function PromptCategoryPage({ params }: Props) {
  const category = categoryForSlug((await params).category);
  if (!category) notFound();

  const prompts = promptsInCategory(category.key);
  const counts = await getPromptAnswerCounts();
  const answered = prompts.filter((prompt) => counts[prompt.id]).length;
  const url = absoluteUrl(categoryPath(category));
  const others = PROMPT_CATEGORIES.filter((item) => item.key !== category.key);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#collection`,
        url,
        name: category.title,
        description: category.description,
        inLanguage: "en",
        isPartOf: { "@id": `${absoluteUrl("/")}#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: prompts.length,
          itemListElement: prompts.map((prompt, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: prompt.question,
            url: absoluteUrl(promptPath(prompt)),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Prompts", item: absoluteUrl("/prompts") },
          { "@type": "ListItem", position: 3, name: category.name, item: url },
        ],
      },
    ],
  };

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: `linear-gradient(160deg, ${accentTint(category.accent, 0.16)}, transparent 55%)` }}
        />
        <div className="relative mx-auto max-w-5xl px-4 pb-10 pt-6 sm:pb-14 sm:pt-10">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-caption text-muted-foreground">
            <Link href="/prompts" className="inline-flex items-center hover:text-foreground">Prompts</Link>
            <ChevronRight className="size-3.5" aria-hidden />
            <span aria-current="page" className="text-foreground">{category.name}</span>
          </nav>
          <div className="mt-8 flex items-start gap-4 sm:items-center">
            <CategoryIcon category={category} size="lg" />
            <p className="pt-1 text-micro font-semibold uppercase tracking-wider text-muted-foreground sm:pt-0">
              {prompts.length} questions
              {answered > 0 ? ` · ${answered} answered by the community` : ""}
            </p>
          </div>
          <h1 className="mt-5 max-w-3xl text-balance text-[2.25rem] font-bold leading-[1.08] tracking-[-0.03em] sm:text-5xl">
            {category.title}
          </h1>
          <p className="mt-4 max-w-2xl text-body text-muted-foreground sm:text-lg sm:leading-8">{category.intro}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href={`/prompts/random?category=${category.slug}`} className={buttonVariants({ size: "lg" })}>
              <Shuffle aria-hidden /> Pick one for me
            </a>
            <Link href={composeHref(prompts[0], "prompt-library")} className={buttonVariants({ variant: "secondary", size: "lg" })}>
              <PenLine aria-hidden /> Answer the first one
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-10 sm:py-14 lg:grid-cols-[1fr_17rem]">
        <section aria-labelledby="list-title" className="min-w-0">
          <h2 id="list-title" className="sr-only">All {category.name.toLowerCase()}</h2>
          <ol className="grid gap-2">
            {prompts.map((prompt, index) => (
              <PromptRow key={prompt.id} prompt={prompt} answers={counts[prompt.id] || 0} index={index + 1} />
            ))}
          </ol>
        </section>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <section aria-labelledby="angles-title" className="rounded-card border border-line bg-surface p-5">
            <h2 id="angles-title" className="flex items-center gap-2 text-body font-semibold">
              <Lightbulb className="size-4 text-primary-text" aria-hidden /> How to answer
            </h2>
            <ul className="mt-3 grid gap-3">
              {category.angles.map((angle) => (
                <li key={angle} className="flex gap-2.5 text-caption text-muted-foreground">
                  <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ backgroundColor: category.accent }} />
                  {angle}
                </li>
              ))}
            </ul>
          </section>
          <nav aria-labelledby="more-title" className="rounded-card border border-line bg-surface p-5">
            <h2 id="more-title" className="text-body font-semibold">More categories</h2>
            <ul className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap">
              {others.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={categoryPath(item)}
                    className="flex items-center gap-2 rounded-control py-1 pr-2 text-caption font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <CategoryIcon category={item} size="sm" /> {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
    </main>
  );
}

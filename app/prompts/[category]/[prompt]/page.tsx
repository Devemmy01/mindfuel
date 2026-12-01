import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronRight, Lightbulb, MessageCircle, PenLine, Shuffle, Sparkles } from "lucide-react";
import ReflectionPreview, { splitPrompt } from "@/components/home/ReflectionPreview";
import CategoryIcon from "@/components/prompts/CategoryIcon";
import PromptRow from "@/components/prompts/PromptRow";
import ShareButton from "@/components/prompts/ShareButton";
import { buttonVariants } from "@/components/ui/button";
import { getTodayPrompt } from "@/lib/dailyPrompts";
import { composeHref } from "@/lib/links";
import { getPromptAnswerCounts, getPromptAnswers } from "@/lib/prompt-answers";
import {
  accentTint,
  categoryForKey,
  categoryPath,
  neighbours,
  promptFromSlug,
  promptPath,
  relatedPrompts,
} from "@/lib/prompt-library";
import { absoluteUrl, siteName } from "@/lib/seo";

export const revalidate = 600;

type Props = { params: Promise<{ category: string; prompt: string }> };

// Pages are generated on first visit and then cached, rather than all
// 1,449 at build time.
export function generateStaticParams() {
  return [];
}

function resolve(params: { category: string; prompt: string }) {
  const prompt = promptFromSlug(params.prompt);
  if (!prompt) return null;
  return { prompt, category: categoryForKey(prompt.category), path: promptPath(prompt) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolved = resolve(await params);
  if (!resolved) return {};
  const { prompt, category, path } = resolved;
  const answers = (await getPromptAnswerCounts())[prompt.id] || 0;
  const url = absoluteUrl(path);
  const description =
    answers > 0
      ? `“${prompt.question}” Read ${answers} ${answers === 1 ? "answer" : "answers"} from the MindFuel community and write your own. One of our ${category.title.toLowerCase()}.`
      : `“${prompt.question}” Answer it in a sentence or two on MindFuel. One of our ${category.title.toLowerCase()}.`;
  return {
    title: prompt.question,
    description,
    alternates: { canonical: url },
    // A question on its own is thin; it's indexed once it has a public answer.
    robots: answers > 0 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "article", title: prompt.question, description, url, siteName },
    twitter: { card: "summary_large_image", title: prompt.question, description },
  };
}

export default async function PromptPage({ params }: Props) {
  const raw = await params;
  const resolved = resolve(raw);
  if (!resolved) notFound();
  const { prompt, category, path } = resolved;
  // Old or hand-typed links (wrong category, edited words) go to the real address.
  if (`/prompts/${raw.category}/${raw.prompt}` !== path) permanentRedirect(path);

  const [answers, counts] = await Promise.all([getPromptAnswers(prompt.id), getPromptAnswerCounts()]);
  const answerCount = counts[prompt.id] || 0;
  const isToday = getTodayPrompt().id === prompt.id;
  const { previous, next } = neighbours(prompt);
  const related = relatedPrompts(prompt);
  const url = absoluteUrl(path);

  const breadcrumbs = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Prompts", item: absoluteUrl("/prompts") },
      { "@type": "ListItem", position: 2, name: category.name, item: absoluteUrl(categoryPath(category)) },
      { "@type": "ListItem", position: 3, name: prompt.question, item: url },
    ],
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph":
      answers.length > 0
        ? [
            {
              "@type": "QAPage",
              "@id": `${url}#page`,
              url,
              mainEntity: {
                "@type": "Question",
                name: prompt.question,
                text: prompt.question,
                answerCount,
                author: { "@type": "Organization", name: siteName, url: absoluteUrl("/") },
                suggestedAnswer: answers.map((post) => {
                  const author = (post.userId || {}) as { name?: string; firebaseId?: string };
                  return {
                    "@type": "Answer",
                    text: splitPrompt(post.text || "").body.slice(0, 500),
                    url: absoluteUrl(`/post/${post._id}`),
                    datePublished: post.createdAt,
                    upvoteCount: post.likesCount || 0,
                    author: {
                      "@type": "Person",
                      name: author.name || "MindFuel member",
                      ...(author.firebaseId ? { url: absoluteUrl(`/profile/${author.firebaseId}`) } : {}),
                    },
                  };
                }),
              },
            },
            breadcrumbs,
          ]
        : [breadcrumbs],
  };

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-3xl px-4 pt-6 sm:pt-10">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-caption text-muted-foreground">
          <Link href="/prompts" className="inline-flex shrink-0 items-center hover:text-foreground">Prompts</Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <Link href={categoryPath(category)} className="inline-flex min-w-0 items-center hover:text-foreground"><span className="truncate">{category.name}</span></Link>
        </nav>

        {/* The question */}
        <section
          className="relative mt-5 overflow-hidden rounded-sheet border p-6 sm:p-10"
          style={{
            borderColor: accentTint(category.accent, 0.3),
            background: `linear-gradient(150deg, ${accentTint(category.accent, 0.16)}, ${accentTint(category.accent, 0.03)} 65%)`,
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={categoryPath(category)}
              className="inline-flex items-center gap-2 rounded-full bg-surface/70 py-1 pl-1 pr-3 text-micro font-semibold text-foreground backdrop-blur hover:bg-surface"
            >
              <CategoryIcon category={category} size="sm" className="rounded-full" /> {category.name}
            </Link>
            {isToday ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-micro font-semibold text-primary-foreground">
                <Sparkles className="size-3" aria-hidden /> Today&apos;s question
              </span>
            ) : null}
          </div>
          <h1 className="mt-6 text-balance text-[1.875rem] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[2.75rem] sm:leading-[1.1]">
            {prompt.question}
          </h1>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={composeHref(prompt, "prompt-library")} className={buttonVariants({ size: "lg" })}>
              <PenLine aria-hidden /> Answer this question
            </Link>
            <div className="flex gap-3">
              <a
                href={`/prompts/random?category=${category.slug}&exclude=${prompt.id}`}
                className={buttonVariants({ variant: "secondary", size: "lg", className: "flex-1 sm:flex-none" })}
              >
                <Shuffle aria-hidden /> Another
              </a>
              <ShareButton url={url} title={prompt.question} className="h-12 flex-1 sm:flex-none" />
            </div>
          </div>
        </section>

        {/* Answers */}
        <section aria-labelledby="answers-title" className="pt-12">
          <div className="flex items-end justify-between gap-3">
            <h2 id="answers-title" className="flex items-center gap-2 text-h2">
              <MessageCircle className="size-5 text-primary-text" aria-hidden />
              {answerCount > 0 ? `${answerCount} ${answerCount === 1 ? "answer" : "answers"}` : "Answers"}
            </h2>
          </div>
          {answers.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {answers.map((post) => (
                <ReflectionPreview key={post._id} post={post} hidePrompt />
              ))}
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-center rounded-card border border-dashed border-line-strong px-6 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-text">
                <PenLine className="size-5" aria-hidden />
              </span>
              <p className="mt-4 text-body font-semibold">No public answers yet</p>
              <p className="mt-1 max-w-sm text-caption text-muted-foreground">
                Be the first to answer. Share it with the community, or keep it just for you.
              </p>
              <Link href={composeHref(prompt, "prompt-library")} className={buttonVariants({ size: "md", className: "mt-5" })}>
                Write the first answer
              </Link>
            </div>
          )}
        </section>

        {/* Ways in */}
        <section aria-labelledby="angles-title" className="pt-12">
          <h2 id="angles-title" className="flex items-center gap-2 text-h2">
            <Lightbulb className="size-5 text-primary-text" aria-hidden /> Ways into this question
          </h2>
          <ol className="mt-5 grid divide-y divide-line rounded-card border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {category.angles.map((angle, index) => (
              <li key={angle} className="flex gap-3 p-4 sm:flex-col">
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-full text-micro font-bold tabular-nums"
                  style={{ backgroundColor: accentTint(category.accent, 0.16), color: "hsl(var(--foreground))" }}
                >
                  {index + 1}
                </span>
                <p className="text-caption text-muted-foreground">{angle}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Previous / next */}
        <nav aria-label="More questions in this category" className="grid grid-cols-2 gap-3 pt-12">
          <Link href={promptPath(previous)} className="group flex min-w-0 flex-col rounded-card border border-line bg-surface p-4 hover:border-line-strong">
            <span className="flex items-center gap-1 text-micro font-semibold text-subtle-foreground">
              <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden /> Previous
            </span>
            <span className="mt-1.5 line-clamp-2 text-caption font-medium text-foreground">{previous.question}</span>
          </Link>
          <Link href={promptPath(next)} className="group flex min-w-0 flex-col items-end rounded-card border border-line bg-surface p-4 text-right hover:border-line-strong">
            <span className="flex items-center gap-1 text-micro font-semibold text-subtle-foreground">
              Next <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
            <span className="mt-1.5 line-clamp-2 text-caption font-medium text-foreground">{next.question}</span>
          </Link>
        </nav>

        {/* Related */}
        <section aria-labelledby="related-title" className="pb-16 pt-12">
          <div className="flex items-end justify-between gap-3">
            <h2 id="related-title" className="text-h2">More {category.name.toLowerCase()}</h2>
            <Link href={categoryPath(category)} className="shrink-0 text-caption font-semibold text-primary-text hover:underline">
              See all
            </Link>
          </div>
          <ul className="mt-5 grid gap-2">
            {related.map((item) => (
              <PromptRow key={item.id} prompt={item} answers={counts[item.id] || 0} />
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

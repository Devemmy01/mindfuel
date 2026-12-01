import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Lock, MessageSquareText, PenLine, Shuffle, Sparkles } from "lucide-react";
import CategoryIcon from "@/components/prompts/CategoryIcon";
import PromptRow from "@/components/prompts/PromptRow";
import { buttonVariants } from "@/components/ui/button";
import { getTodayPrompt } from "@/lib/dailyPrompts";
import { composeHref } from "@/lib/links";
import { getPromptAnswerCounts } from "@/lib/prompt-answers";
import {
  PROMPT_CATEGORIES,
  PROMPT_TOTAL,
  accentTint,
  categoryForKey,
  categoryPath,
  promptById,
  promptPath,
  promptsInCategory,
} from "@/lib/prompt-library";
import { absoluteUrl, defaultOgImage, siteName } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const revalidate = 600;

const total = PROMPT_TOTAL.toLocaleString("en-US");
const title = `${total} Journal Prompts & Questions to Ask Yourself`;
const description = `Free journal prompts and reflection questions, from deep questions to ask yourself to fun questions for friends. ${total} questions in ${PROMPT_CATEGORIES.length} categories, with real answers from the MindFuel community.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/prompts") },
  openGraph: {
    type: "website",
    title: `${title} | MindFuel`,
    description,
    url: absoluteUrl("/prompts"),
    siteName,
    images: [{ url: defaultOgImage, width: 1200, height: 630, alt: "The MindFuel prompt library" }],
  },
  twitter: { card: "summary_large_image", title: `${title} | MindFuel`, description, images: [defaultOgImage] },
};

// Three sample questions for the hero, one per mood, fanned out like cards.
const SHOWCASE = [
  { key: "heart" as const, className: "left-0 top-0 -rotate-3" },
  { key: "fun" as const, className: "right-0 top-[8.75rem] rotate-2" },
  { key: "growth" as const, className: "bottom-0 left-4 -rotate-1" },
].map(({ key, className }) => ({ category: categoryForKey(key), question: promptsInCategory(key)[0].question, className }));

const STEPS = [
  { icon: MessageSquareText, title: "Pick a question", body: "Today's prompt, a category that fits your mood, or a random one." },
  { icon: PenLine, title: "Write a line or two", body: "No essays needed. One honest sentence counts." },
  { icon: Lock, title: "Keep it or share it", body: "Answer just for yourself, or share it and read how others answered." },
];

const FAQS = [
  {
    question: "What are journal prompts?",
    answer:
      "Journal prompts are questions that give you something specific to write about, so you never face a blank page. Answering one a day is one of the easiest ways to build a reflection habit and get to know yourself better.",
  },
  {
    question: "How should I use these questions?",
    answer:
      "Pick one question and give yourself two minutes. Write the first honest answer that comes to mind, then add a sentence about why. Deep questions work well at the end of the day; the fun ones are great with friends or in a group chat.",
  },
  {
    question: "Are the prompts free?",
    answer:
      "Yes. Every prompt is free to read and answer. A free MindFuel account lets you save your answers, keep them private or share them, and track your streak.",
  },
  {
    question: "Can I see how other people answered?",
    answer:
      "Yes. Each question has its own page showing public answers from the MindFuel community. Answers people keep private are never shown.",
  },
];

export default async function PromptsPage() {
  const today = getTodayPrompt();
  const todayCategory = categoryForKey(today.category);
  const counts = await getPromptAnswerCounts();
  const todayAnswers = counts[today.id] || 0;
  const mostAnswered = Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6)
    .map(([id, count]) => ({ prompt: promptById(id)!, count }))
    .filter((row) => row.prompt);
  const dateLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date());

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl("/prompts")}#collection`,
        url: absoluteUrl("/prompts"),
        name: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": `${absoluteUrl("/")}#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: PROMPT_CATEGORIES.length,
          itemListElement: PROMPT_CATEGORIES.map((category, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: category.title,
            url: absoluteUrl(categoryPath(category)),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Prompts", item: absoluteUrl("/prompts") },
        ],
      },
    ],
  };

  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-40 h-80 opacity-70 blur-3xl"
          style={{ background: "radial-gradient(closest-side, rgba(0,191,99,0.22), transparent)" }}
        />
        <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 pb-12 pt-12 sm:pb-16 sm:pt-20 lg:grid-cols-[1fr_22rem]">
          <div>
          <p className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-micro font-semibold uppercase tracking-wider text-primary-text">
            <Sparkles className="size-3.5" aria-hidden /> Prompt library
          </p>
          <h1 className="mt-5 max-w-3xl text-balance text-[2.5rem] font-bold leading-[1.05] tracking-[-0.035em] sm:text-6xl">
            Questions worth answering.{" "}
            <span className="text-muted-foreground">{total} of them, free.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-body text-muted-foreground sm:text-lg sm:leading-8">
            Journal prompts and questions to ask yourself, from deep and honest to light and funny. Answer one in a
            sentence or two, then see how the MindFuel community answered it.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={composeHref(today, "prompt-library")} className={buttonVariants({ size: "lg" })}>
              <PenLine aria-hidden /> Answer today&apos;s question
            </Link>
            {/* A plain link to a redirect endpoint: <Link> would prefetch (and cache) one random pick. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/prompts/random" className={buttonVariants({ variant: "secondary", size: "lg" })}>
              <Shuffle aria-hidden /> Surprise me
            </a>
          </div>
          </div>
          <div aria-hidden className="relative hidden h-[27rem] lg:block">
            {SHOWCASE.map(({ category, question, className }) => (
              <div
                key={category.key}
                className={cn("absolute w-[19rem] rounded-card border border-line bg-surface p-5 shadow-e1", className)}
              >
                <div className="flex items-center gap-2 text-micro font-semibold text-muted-foreground">
                  <CategoryIcon category={category} size="sm" /> {category.name}
                </div>
                <p className="mt-3 text-body font-semibold leading-snug">{question}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4">
        {/* Today's question */}
        <section aria-labelledby="today-title" className="pt-10 sm:pt-14">
          <div
            className="relative overflow-hidden rounded-sheet border p-6 sm:p-10"
            style={{ borderColor: accentTint(todayCategory.accent, 0.3), background: `linear-gradient(135deg, ${accentTint(todayCategory.accent, 0.14)}, ${accentTint(todayCategory.accent, 0.03)} 60%)` }}
          >
            <div className="flex flex-wrap items-center gap-2 text-micro font-semibold uppercase tracking-wider">
              <span id="today-title" className="text-foreground">Today&apos;s question</span>
              <span className="text-subtle-foreground" aria-hidden>·</span>
              <time className="text-muted-foreground">{dateLabel}</time>
            </div>
            <p className="mt-4 max-w-3xl text-balance text-2xl font-bold leading-tight tracking-[-0.02em] sm:text-4xl">
              {today.question}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href={composeHref(today, "prompt-library")} className={buttonVariants({ size: "md" })}>
                Write your answer <ArrowRight aria-hidden />
              </Link>
              <Link href={promptPath(today)} className={buttonVariants({ variant: "secondary", size: "md" })}>
                {todayAnswers > 0 ? `Read ${todayAnswers} ${todayAnswers === 1 ? "answer" : "answers"}` : "See the question"}
              </Link>
              <Link
                href={categoryPath(todayCategory)}
                className="inline-flex items-center gap-2 text-caption font-semibold text-muted-foreground hover:text-foreground"
              >
                <CategoryIcon category={todayCategory} size="sm" /> {todayCategory.name}
              </Link>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section aria-labelledby="categories-title" className="pt-14 sm:pt-20">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="categories-title" className="text-h2 sm:text-[1.75rem] sm:leading-9">Browse by mood</h2>
              <p className="mt-1 text-body-sm text-muted-foreground">Go deep, keep it light, or find something to ask your friends.</p>
            </div>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PROMPT_CATEGORIES.map((category) => {
              const prompts = promptsInCategory(category.key);
              return (
                <li key={category.slug}>
                  <Link
                    href={categoryPath(category)}
                    className={cn(
                      "group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface p-5",
                      "transition-[transform,border-color] duration-base ease-out-expo hover:-translate-y-0.5 hover:border-line-strong",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    )}
                  >
                    <span
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-1 opacity-80 transition-opacity group-hover:opacity-100"
                      style={{ backgroundColor: category.accent }}
                    />
                    <div className="flex items-center gap-3">
                      <CategoryIcon category={category} />
                      <div className="min-w-0">
                        <h3 className="text-body font-semibold leading-snug">{category.name}</h3>
                        <p className="text-micro tabular-nums text-subtle-foreground">{prompts.length} questions</p>
                      </div>
                    </div>
                    <p className="mt-4 line-clamp-2 flex-1 text-body-sm text-muted-foreground">“{prompts[0]?.question}”</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-caption font-semibold text-foreground">
                      Explore <ArrowRight className="size-3.5 transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Most answered */}
        {mostAnswered.length > 0 ? (
          <section aria-labelledby="popular-title" className="pt-14 sm:pt-20">
            <h2 id="popular-title" className="text-h2 sm:text-[1.75rem] sm:leading-9">What people are answering</h2>
            <p className="mt-1 text-body-sm text-muted-foreground">The questions with the most public answers.</p>
            <ol className="mt-6 grid gap-2 md:grid-cols-2">
              {mostAnswered.map(({ prompt, count }) => (
                <PromptRow key={prompt.id} prompt={prompt} answers={count} />
              ))}
            </ol>
          </section>
        ) : null}

        {/* How it works */}
        <section aria-labelledby="how-title" className="pt-14 sm:pt-20">
          <h2 id="how-title" className="text-h2 sm:text-[1.75rem] sm:leading-9">How it works</h2>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title: stepTitle, body }, index) => (
              <li key={stepTitle} className="rounded-card border border-line bg-surface p-5">
                <span className="flex items-center gap-2 text-micro font-semibold text-subtle-foreground">
                  <span className="flex size-6 items-center justify-center rounded-full bg-surface-elevated tabular-nums text-foreground">
                    {index + 1}
                  </span>
                  <Icon className="size-4" aria-hidden />
                </span>
                <h3 className="mt-3 text-body font-semibold">{stepTitle}</h3>
                <p className="mt-1 text-caption text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-title" className="pt-14 sm:pt-20">
          <h2 id="faq-title" className="text-h2 sm:text-[1.75rem] sm:leading-9">Questions about the questions</h2>
          <div className="mt-6 divide-y divide-line rounded-card border border-line bg-surface">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-body font-semibold">
                  {faq.question}
                  <span aria-hidden className="text-xl leading-none text-subtle-foreground transition-transform duration-base group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-body-sm text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="py-14 sm:py-20">
          <div className="flex flex-col items-start gap-5 rounded-sheet bg-foreground p-7 text-background sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div>
              <h2 className="text-h2 sm:text-[1.75rem] sm:leading-9">Your first answer takes a minute.</h2>
              <p className="mt-1 text-body-sm opacity-70">Start with today&apos;s question. Keep it private or share it.</p>
            </div>
            <Link
              href={composeHref(today, "prompt-library")}
              className={cn(buttonVariants({ size: "lg" }), "w-full shrink-0 sm:w-auto")}
            >
              Start writing <ArrowRight aria-hidden />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

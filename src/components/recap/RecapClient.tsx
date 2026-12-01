"use client";

import React from "react";
import Link from "next/link";
import useSWR from "swr";
import { m, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  Flame,
  Hash,
  Heart,
  MessageCircle,
  Moon,
  PenLine,
  RotateCw,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Type,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import MonthChart from "@/components/recap/MonthChart";
import RecapShareCard from "@/components/recap/RecapShareCard";
import { useAuth } from "@/providers/AuthProvider";
import { useTodayPrompt } from "@/hooks/useTodayPrompt";
import { composeHref } from "@/lib/links";
import { MONTHS, WEEKDAYS, computeRecap, recapYear, type RecapResponse, type RecapStats, type TimeOfDay } from "@/lib/recap";
import { cn } from "@/lib/utils";

const fetcher = async (url: string): Promise<RecapResponse> => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Recap request failed: ${response.status}`);
  return response.json();
};

const TIME_OF_DAY: Record<TimeOfDay, { label: string; icon: LucideIcon }> = {
  morning: { label: "Mornings", icon: Sunrise },
  afternoon: { label: "Afternoons", icon: Sun },
  evening: { label: "Evenings", icon: Sunset },
  night: { label: "Late nights", icon: Moon },
};

function plural(count: number, one: string, many: string) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

/** Days of the year so far (or the whole year, once it's over). */
function daysInYearSoFar(year: number) {
  const now = new Date();
  const end = now.getFullYear() > year ? new Date(year, 11, 31) : now;
  return Math.floor((new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime() - new Date(year, 0, 1).getTime()) / 86_400_000) + 1;
}

function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <m.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: reduce ? 0.2 : 0.55, delay, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </m.div>
  );
}

/** The dark, glowing panel the recap opens with (in both themes, like the share card). */
function HeroPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("relative isolate overflow-hidden rounded-sheet bg-[#06120c] text-white", className)}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-32 -z-10 size-[28rem] rounded-full opacity-70 blur-3xl"
        style={{ background: "radial-gradient(closest-side, rgba(0,191,99,0.55), transparent)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -left-24 -z-10 size-[26rem] rounded-full opacity-60 blur-3xl"
        style={{ background: "radial-gradient(closest-side, rgba(20,184,166,0.35), transparent)" }}
      />
      {children}
    </section>
  );
}

function StatTile({ icon: Icon, value, label, detail }: { icon: LucideIcon; value: string; label: string; detail?: string }) {
  return (
    <div className="flex h-full flex-col rounded-card border border-line bg-surface p-4 sm:p-5">
      <span className="flex size-9 items-center justify-center rounded-control bg-primary/10 text-primary-text">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <p className="mt-4 text-[2rem] font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-[2.5rem]">{value}</p>
      <p className="mt-2 text-body-sm font-semibold">{label}</p>
      {detail ? <p className="mt-0.5 text-caption text-muted-foreground">{detail}</p> : null}
    </div>
  );
}

function SmallStat({ icon: Icon, value, label }: { icon: LucideIcon; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-elevated text-foreground">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-h3 tabular-nums">{value.toLocaleString("en-US")}</p>
        <p className="truncate text-caption text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

function SectionHeading({ id, title, subtitle }: { id: string; title: string; subtitle?: string }) {
  return (
    <div>
      <h2 id={id} className="text-h2 sm:text-[1.75rem] sm:leading-9">{title}</h2>
      {subtitle ? <p className="mt-1 text-body-sm text-muted-foreground">{subtitle}</p> : null}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Loading your recap">
      <div className="skeleton h-80 rounded-sheet" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-40 rounded-card" />
        ))}
      </div>
      <div className="skeleton h-64 rounded-card" />
    </div>
  );
}

function GuestState({ year, onSignIn }: { year: number; onSignIn: () => void }) {
  const prompt = useTodayPrompt();
  return (
    <HeroPanel className="px-6 py-10 sm:px-12 sm:py-16">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-micro font-semibold uppercase tracking-wider">
        <Sparkles className="size-3.5" aria-hidden /> {year} recap
      </p>
      <h1 className="mt-6 max-w-2xl text-balance text-[2.5rem] font-bold leading-[1.05] tracking-[-0.035em] sm:text-6xl">
        Your year in reflection<span className="text-[#00bf63]">.</span>
      </h1>
      <p className="mt-5 max-w-xl text-body text-white/70 sm:text-lg sm:leading-8">
        Every reflection you wrote this year, the days you showed up, your longest streak and the words that landed,
        wrapped into one page and a card to share.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={onSignIn} className="bg-[#00bf63] text-[#06120c] hover:bg-[#00d06c]">
          Sign in to see your year
        </Button>
        {prompt ? (
          <Link
            href={composeHref(prompt, "recap")}
            className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "text-white hover:bg-white/10")}
          >
            New here? Start with today&apos;s question
          </Link>
        ) : null}
      </div>
      <div aria-hidden className="mt-12 grid grid-cols-2 gap-3 opacity-80 sm:grid-cols-4">
        {["reflections", "days you showed up", "day streak", "words written"].map((label) => (
          <div key={label} className="rounded-card border border-white/10 bg-white/[0.06] p-4">
            <p className="text-3xl font-bold blur-[6px]">128</p>
            <p className="mt-2 text-caption text-white/60">{label}</p>
          </div>
        ))}
      </div>
    </HeroPanel>
  );
}

function EmptyState({ year, name }: { year: number; name: string }) {
  const prompt = useTodayPrompt();
  return (
    <HeroPanel className="px-6 py-12 text-center sm:px-12 sm:py-16">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-white/10">
        <PenLine className="size-6" aria-hidden />
      </span>
      <h1 className="mx-auto mt-6 max-w-xl text-balance text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
        {name.split(" ")[0]}, your {year} story starts with one answer.
      </h1>
      <p className="mx-auto mt-4 max-w-md text-body text-white/70">
        You haven&apos;t written a reflection this year yet. Answer today&apos;s question and your recap starts filling in.
      </p>
      {prompt ? (
        <Link
          href={composeHref(prompt, "recap")}
          className={cn(buttonVariants({ size: "lg" }), "mt-8 bg-[#00bf63] text-[#06120c] hover:bg-[#00d06c]")}
        >
          Answer today&apos;s question <ArrowRight aria-hidden />
        </Link>
      ) : null}
    </HeroPanel>
  );
}

function Recap({ data, stats }: { data: RecapResponse; stats: RecapStats }) {
  const prompt = useTodayPrompt();
  const firstName = data.user.name.split(" ")[0];
  const handle = data.user.username ? `@${data.user.username}` : "";
  const pages = Math.round(stats.words / 250);
  const daySpan = daysInYearSoFar(data.year);
  const time = stats.timeOfDay ? TIME_OF_DAY[stats.timeOfDay] : null;
  const TimeIcon = time?.icon;

  return (
    <div className="grid gap-12 sm:gap-16">
      {/* Hero */}
      <Reveal>
        <HeroPanel className="px-6 py-8 sm:px-12 sm:py-14">
          <div className="flex items-center gap-3">
            <Avatar src={data.user.image} name={data.user.name} size="lg" className="ring-2 ring-white/20" />
            <div className="min-w-0">
              <p className="text-micro font-semibold uppercase tracking-wider text-white/60">{data.year} recap</p>
              <p className="truncate text-body font-semibold">{data.user.name}</p>
            </div>
          </div>
          <h1 className="mt-8 max-w-3xl text-balance text-[2.5rem] font-bold leading-[1.05] tracking-[-0.035em] sm:text-6xl">
            {firstName}, here&apos;s your year in reflection<span className="text-[#00bf63]">.</span>
          </h1>
          <p className="mt-5 max-w-xl text-body text-white/70 sm:text-lg sm:leading-8">
            You wrote {plural(stats.reflections, "reflection", "reflections")} across{" "}
            {plural(stats.activeDays, "day", "days")}. Here&apos;s what that looked like.
          </p>
          <div className="mt-8 flex flex-col gap-4 rounded-card border border-white/10 bg-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex rounded-full bg-[#00bf63] px-3 py-1 text-caption font-bold text-[#06120c]">
                {stats.persona.title}
              </span>
              <p className="mt-2 text-body-sm text-white/75">{stats.persona.line}</p>
            </div>
            <a
              href="#share"
              className={cn(buttonVariants({ variant: "secondary", size: "md" }), "shrink-0 border-white/15 bg-white/10 text-white hover:bg-white/15")}
            >
              Share your recap <ArrowDown aria-hidden />
            </a>
          </div>
        </HeroPanel>
      </Reveal>

      {/* Headline numbers */}
      <section aria-labelledby="numbers-title" className="grid gap-5">
        <SectionHeading id="numbers-title" title="Your year in numbers" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Reveal className="h-full">
            <StatTile
              icon={PenLine}
              value={stats.reflections.toLocaleString("en-US")}
              label={stats.reflections === 1 ? "Reflection" : "Reflections"}
              detail={`${stats.promptsAnswered.toLocaleString("en-US")} answered a prompt`}
            />
          </Reveal>
          <Reveal className="h-full" delay={0.06}>
            <StatTile icon={CalendarDays} value={stats.activeDays.toLocaleString("en-US")} label="Days you showed up" detail={`out of ${daySpan} so far`} />
          </Reveal>
          <Reveal className="h-full" delay={0.12}>
            <StatTile icon={Flame} value={String(stats.longestStreak)} label="Longest streak" detail={stats.longestStreak === 1 ? "day" : "days in a row"} />
          </Reveal>
          <Reveal className="h-full" delay={0.18}>
            <StatTile
              icon={Type}
              value={stats.words.toLocaleString("en-US")}
              label="Words written"
              detail={pages >= 1 ? `about ${plural(pages, "page", "pages")}` : "less than a page, and that counts"}
            />
          </Reveal>
        </div>
      </section>

      {/* Rhythm */}
      <section aria-labelledby="rhythm-title" className="grid gap-5">
        <SectionHeading
          id="rhythm-title"
          title="Your rhythm"
          subtitle={stats.topMonth ? `Your busiest month was ${MONTHS[stats.topMonth.index]}, with ${plural(stats.topMonth.count, "reflection", "reflections")}.` : undefined}
        />
        <Reveal>
          <div className="rounded-card border border-line bg-surface p-5 sm:p-6">
            <p className="text-caption font-semibold text-muted-foreground">Reflections by month</p>
            <div className="mt-4">
              <MonthChart months={stats.months} topIndex={stats.topMonth?.index ?? null} />
            </div>
          </div>
        </Reveal>
        <div className="grid gap-3 sm:grid-cols-2">
          {stats.favouriteWeekday ? (
            <Reveal>
              <div className="flex items-center gap-4 rounded-card border border-line bg-surface p-5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-text">
                  <CalendarDays className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-caption text-muted-foreground">Your favourite day to reflect</p>
                  <p className="text-h3">{WEEKDAYS[stats.favouriteWeekday.index]}s</p>
                </div>
              </div>
            </Reveal>
          ) : null}
          {time ? (
            <Reveal delay={0.06}>
              <div className="flex items-center gap-4 rounded-card border border-line bg-surface p-5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-text">
                  {TimeIcon ? <TimeIcon className="size-5" aria-hidden /> : null}
                </span>
                <div>
                  <p className="text-caption text-muted-foreground">When you did your thinking</p>
                  <p className="text-h3">{time.label}</p>
                </div>
              </div>
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* People */}
      <section aria-labelledby="people-title" className="grid gap-5">
        <SectionHeading id="people-title" title="The people around you" subtitle="Reflection is better together." />
        <Reveal>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
            <SmallStat icon={Heart} value={stats.likesReceived} label="Likes on your reflections" />
            <SmallStat icon={MessageCircle} value={stats.commentsReceived} label="Comments you received" />
            <SmallStat icon={UserPlus} value={data.newFollowers} label="New followers" />
            <SmallStat icon={Sparkles} value={data.likesGiven} label="Likes you gave others" />
          </div>
        </Reveal>
      </section>

      {/* Hashtags and top reflection */}
      {data.hashtags.length > 0 || data.topPost ? (
        <section aria-labelledby="highlights-title" className="grid gap-5">
          <SectionHeading id="highlights-title" title="Highlights" />
          {data.hashtags.length > 0 ? (
            <Reveal>
              <div className="rounded-card border border-line bg-surface p-5">
                <p className="text-caption font-semibold text-muted-foreground">What you wrote about most</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {data.hashtags.map((tag) => (
                    <li key={tag.tag}>
                      <Link
                        href={`/hashtags/${encodeURIComponent(tag.tag)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-elevated px-3 py-1.5 text-body-sm font-semibold transition-colors hover:border-line-strong"
                      >
                        <Hash className="size-3.5 text-primary-text" aria-hidden />
                        {tag.tag}
                        <span className="text-caption font-normal tabular-nums text-muted-foreground">{tag.count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ) : null}
          {data.topPost ? (
            <Reveal delay={0.06}>
              <figure className="relative overflow-hidden rounded-card border border-line bg-surface p-6 sm:p-8">
                <span aria-hidden className="absolute -top-6 right-4 font-serif text-[9rem] leading-none text-primary/10">”</span>
                <p className="text-caption font-semibold text-muted-foreground">Your most-loved reflection</p>
                {data.topPost.prompt ? <p className="mt-3 text-caption text-muted-foreground">On “{data.topPost.prompt}”</p> : null}
                <blockquote className="relative mt-2 line-clamp-6 whitespace-pre-line text-lg font-medium leading-8 sm:text-xl">
                  {data.topPost.body}
                </blockquote>
                <figcaption className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Heart className="size-3.5" aria-hidden /> {plural(data.topPost.likes, "like", "likes")}</span>
                  <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" aria-hidden /> {plural(data.topPost.comments, "comment", "comments")}</span>
                  <Link href={`/post/${data.topPost.id}`} className="ml-auto font-semibold text-primary-text hover:underline">
                    Open reflection
                  </Link>
                </figcaption>
              </figure>
            </Reveal>
          ) : null}
        </section>
      ) : null}

      {/* Share */}
      <section id="share" aria-labelledby="share-title" className="scroll-mt-20">
        <div className="grid items-center gap-8 rounded-sheet border border-line bg-surface p-6 sm:p-10 lg:grid-cols-[1fr_auto]">
          <div className="max-w-md">
            <SectionHeading id="share-title" title="Share your year" />
            <p className="mt-3 text-body text-muted-foreground">
              Post your card to your story or send it to a friend. It shows your numbers only, never what you wrote.
            </p>
            <p className="mt-4 text-caption text-subtle-foreground">Tip: on your phone, “Share” lets you save it straight to Photos.</p>
          </div>
          <RecapShareCard year={data.year} name={data.user.name} handle={handle} image={data.user.image} stats={stats} />
        </div>
      </section>

      {/* Next */}
      <section className="pb-6 text-center">
        <h2 className="text-h2 sm:text-[1.75rem] sm:leading-9">Make next year even better.</h2>
        <p className="mx-auto mt-2 max-w-md text-body-sm text-muted-foreground">The best time to start next year&apos;s story is today.</p>
        {prompt ? (
          <Link href={composeHref(prompt, "recap")} className={cn(buttonVariants({ size: "lg" }), "mt-6")}>
            Answer today&apos;s question <ArrowRight aria-hidden />
          </Link>
        ) : null}
      </section>
    </div>
  );
}

/** "Your year in reflection": the signed-in member's recap, or an invitation to sign in. */
export default function RecapClient() {
  const { user, loading, openSignInModal } = useAuth();
  // Decided in the browser: a statically rendered page can't know today's date.
  const [year, setYear] = React.useState<number | null>(null);
  React.useEffect(() => setYear(recapYear()), []);

  const { data, error, isLoading, mutate } = useSWR<RecapResponse>(user && year ? `/api/recap?year=${year}` : null, fetcher, {
    revalidateOnFocus: false,
  });
  const stats = React.useMemo(() => (data ? computeRecap(data.posts, data.year) : null), [data]);

  let body: React.ReactNode;
  if (!year || loading || (user && isLoading)) body = <LoadingState />;
  else if (!user) body = <GuestState year={year} onSignIn={openSignInModal} />;
  else if (error || !data || !stats) {
    body = (
      <div className="flex flex-col items-center rounded-card border border-line bg-surface px-6 py-12 text-center">
        <p className="text-body font-semibold">We couldn&apos;t load your recap.</p>
        <p className="mt-1 text-caption text-muted-foreground">Check your connection and try again.</p>
        <Button variant="secondary" className="mt-5" onClick={() => mutate()}>
          <RotateCw aria-hidden /> Try again
        </Button>
      </div>
    );
  } else if (stats.reflections === 0) body = <EmptyState year={data.year} name={data.user.name} />;
  else body = <Recap data={data} stats={stats} />;

  return <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">{body}</main>;
}

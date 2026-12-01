import { NextRequest, NextResponse } from "next/server";
import { unsubscribeFor } from "@/lib/unsubscribe";
import { emailAllowed, sendCategoryPush } from "@/lib/notify";
import { isCronAuthorized } from "@/lib/api-auth";
import { connectToDB } from "@/utils/database";
import User from "@/models/user";
import { resend } from "@/lib/resend";
import { DailyTipEmail } from "@/emails/DailyTipEmail";
import { showableTipTexts } from "@/lib/tips";
import { absoluteComposeUrl } from "@/lib/links";
import { getTodayPrompt } from "@/lib/dailyPrompts";
import { DAILY_TIPS } from "@/lib/dailyTips";
import { pickItem, poolFor, streakLine, subjectFor, themeFor, type FuelItem } from "@/lib/daily-fuel";
import Post from "@/models/post";
import { PUBLIC_POSTS } from "@/lib/post-visibility";
import React from "react";
import { createHash } from "crypto";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectToDB();

    // Build one quality-controlled pool of actual tips (advice/affirmations),
    // not reflection questions — those belong to the in-app prompt, not this
    // email. Selection happens per user so every person gets a fresh tip
    // until they have exhausted the entire pool.
    let tipPool: string[] = [...DAILY_TIPS];
    try {
      // Only reviewed or screened tips reach inboxes.
      tipPool = [...new Set([...DAILY_TIPS, ...(await showableTipTexts())])];
    } catch (tipError) {
      console.error("Failed to fetch local tip for cron:", tipError);
    }

    if (tipPool.length === 0) tipPool = [DAILY_TIPS[0]];

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const dateKey = startOfToday.toISOString().slice(0, 10);

    // 2. Fetch users (Unlocked for all users)
    // Preferences are checked per user below (email and push separately).
    const theme = themeFor(startOfToday);
    const pool = poolFor(theme, tipPool.filter((tip) => !(DAILY_TIPS as readonly string[]).includes(tip)));
    const prompt = getTodayPrompt();
    const writeUrl = absoluteComposeUrl(prompt, "email-tip");

    // Social proof, only when it's real and not tiny.
    let communityLine: string | null = null;
    try {
      const yesterday = new Date(startOfToday.getTime() - 86_400_000);
      const authors = await Post.distinct("userId", {
        ...PUBLIC_POSTS,
        isRepost: { $ne: true },
        createdAt: { $gte: yesterday, $lt: startOfToday },
      });
      if (authors.length >= 3) communityLine = `${authors.length} people shared a reflection yesterday. Yours could be next.`;
    } catch (countError) {
      console.error("Daily Fuel community count failed:", countError);
    }

    const users = await User.find({
      email: { $exists: true, $ne: "" },
      $or: [
        { lastDailyTipEmailAt: { $lt: startOfToday } },
        { lastDailyTipEmailAt: null },
        { lastDailyTipEmailAt: { $exists: false } },
      ],
    })
      // Whoever has waited longest goes first (never-sent sorts first).
      .sort({ lastDailyTipEmailAt: 1 })
      .select("name email preferences notificationSettings pushSubscriptions dailyTipHistory lastDailyTipEmailAt streakDays lastReflectionDate");

    if (users.length === 0) {
      return NextResponse.json(
        { message: "No users to notify (Testing lock active)" },
        { status: 200 },
      );
    }

    const results = {
      emailsSent: 0,
      emailsFailed: 0,
      pushSent: 0,
      errors: [] as string[],
    };

    const MAX_RETRIES = 3;
    const RETRY_DELAY_MS = 750;
    const BATCH_SIZE = 100;
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    // Stop starting new work with time to spare, so what was sent is recorded.
    const startedAt = Date.now();
    const outOfTime = () => Date.now() - startedAt > 45_000;

    // 3. Pick everyone's item first, then send in batches of 100. Sending one
    // email at a time could not finish inside the function's time limit, so
    // the same few dozen people got it every day and the rest never did.
    type Planned = {
      user: (typeof users)[number];
      item: FuelItem;
      exhausted: boolean;
      personalLine: string | null;
    };
    const planned: Planned[] = users.map((user) => {
      // History holds item ids (older entries are plain tip texts, which map to "tip:<text>").
      const history = new Set<string>((user.dailyTipHistory || []).map((entry: unknown) => {
        const value = String(entry);
        return /^(tip:|try|word|thanks|fg|slow|reset)/.test(value) ? value : `tip:${value}`;
      }));
      const { item, exhausted } = pickItem(pool, history, `${user.email}:${dateKey}`);
      return { user, item, exhausted, personalLine: streakLine(user.streakDays, user.lastReflectionDate) };
    });

    const emailFor = ({ user, item, personalLine }: Planned) => {
      const unsubscribe = unsubscribeFor(String(user._id), "product");
      return {
        from: "MindFuel <daily@mind-fuel.app>",
        to: String(user.email),
        // A different subject every day: identical ones get threaded and read as repeats.
        subject: subjectFor(theme, item),
        headers: unsubscribe.headers,
        react: (
          <DailyTipEmail
            name={(user.name || "Friend").split(" ")[0] || "Friend"}
            themeLabel={theme.label}
            kicker={theme.kicker}
            title={item.title}
            body={item.body}
            extra={item.extra}
            wordStyle={theme.key === "word"}
            promptQuestion={prompt.question}
            ctaLabel={theme.cta}
            writeUrl={writeUrl}
            streakLine={personalLine}
            communityLine={communityLine}
            downloadUrl={theme.key === "mindset" ? `${process.env.NEXT_PUBLIC_BASE_URL || "https://mind-fuel.app"}/tip/download?text=${encodeURIComponent(item.body)}` : undefined}
            unsubscribeUrl={unsubscribe.url}
          />
        ) as React.ReactElement,
      };
    };

    // EMAIL (the "Product updates and tips" category)
    const emailable = planned.filter(({ user }) => emailAllowed(user, "product"));
    for (let start = 0; start < emailable.length; start += BATCH_SIZE) {
      if (outOfTime()) {
        results.errors.push(`Stopped early: ${emailable.length - start} emails left for the next run.`);
        break;
      }
      const batch = emailable.slice(start, start + BATCH_SIZE);
      // The same people on the same day get the same key, so a retried run
      // replays Resend's original answer instead of sending twice.
      const batchId = createHash("sha256").update(batch.map(({ user }) => String(user._id)).join(",")).digest("hex").slice(0, 32);

      let rejected: Set<number> | null = null;
      for (let attempt = 1; attempt <= MAX_RETRIES && !rejected; attempt++) {
        try {
          const response = await resend.batch.send(batch.map(emailFor), {
            batchValidation: "permissive",
            idempotencyKey: `daily-tip-${dateKey}-${batchId}`,
          });
          if (response.error) throw new Error(response.error.message);
          rejected = new Set(
            (response.data?.errors || []).map((error) => {
              results.errors.push(`Email error for ${batch[error.index]?.user.email ?? `recipient ${error.index}`}: ${error.message}`);
              return error.index;
            }),
          );
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : "Unknown error";
          if (attempt === MAX_RETRIES) results.errors.push(`Batch of ${batch.length} failed: ${message}`);
          else await sleep(RETRY_DELAY_MS * attempt);
        }
      }

      if (!rejected) {
        results.emailsFailed += batch.length;
        continue;
      }
      const delivered = batch.filter((_, index) => !rejected!.has(index));
      results.emailsSent += delivered.length;
      results.emailsFailed += rejected.size;
      if (delivered.length > 0) {
        const sentAt = new Date();
        await User.bulkWrite(
          delivered.map(({ user, item, exhausted }) => ({
            updateOne: {
              filter: { _id: user._id },
              update: exhausted
                ? {
                    // Restart only this theme's pool; keep what was seen in the others.
                    $set: { lastDailyTipEmailAt: sentAt },
                    $pull: { dailyTipHistory: { $in: pool.map((entry) => entry.id) } },
                  }
                : {
                    $set: { lastDailyTipEmailAt: sentAt },
                    $push: { dailyTipHistory: { $each: [item.id], $slice: -1000 } },
                  },
            },
          })),
        );
      }
      // Resend permits two requests per second.
      if (start + BATCH_SIZE < emailable.length) await sleep(RETRY_DELAY_MS);
    }

    // WEB PUSH, a few people at a time.
    const pushable = planned.filter(({ user }) => user.pushSubscriptions?.length > 0);
    for (let start = 0; start < pushable.length && !outOfTime(); start += 10) {
      const deliveries = await Promise.all(
        pushable.slice(start, start + 10).map(({ user, item }) =>
          sendCategoryPush({
            userId: user._id,
            category: "product",
            payload: {
              title: theme.label,
              body: theme.key === "word" ? `${item.title}: ${item.body}` : item.title,
              tag: "daily-fuel",
              url: absoluteComposeUrl(getTodayPrompt(), "push-tip"),
            },
          }).catch((error: unknown) => {
            results.errors.push(`Push error: ${error instanceof Error ? error.message : "Unknown error"}`);
            return { sent: 0 };
          }),
        ),
      );
      results.pushSent += deliveries.reduce((sum, delivery) => sum + delivery.sent, 0);
    }

    // Shows up in Vercel's logs, so a bad key or unverified domain is visible.
    console.log(`Daily tip: emailed ${results.emailsSent}/${emailable.length}, ${results.pushSent} pushes`);
    if (results.errors.length > 0) console.error("Daily tip problems:", results.errors.slice(0, 10));

    return NextResponse.json(
      {
        success: true,
        tipPoolSize: tipPool.length,
        results
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error("Daily tip cron error:", error);
    return NextResponse.json(
      { error: "Failed to process daily tips" },
      { status: 500 },
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { emailAllowed } from "@/lib/notify";
import { unsubscribeFor } from "@/lib/unsubscribe";
import { connectToDB } from "@/utils/database";
import User from "@/models/user";
import ReleaseBroadcast from "@/models/releaseBroadcast";
import { Resend } from "resend";
import UpdateEmail from "@/emails/UpdateEmail";
import React from "react";
import updates from "@/config/updates.json";

const resend = new Resend(process.env.RESEND_API_KEY);
const BATCH_SIZE = 100;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 750;

type BroadcastRecipient = {
  _id?: unknown;
  name?: string;
  email: string;
  preferences?: { notifications?: boolean; dailyEmail?: boolean };
  notificationSettings?: Record<string, unknown>;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function chunkRecipients(recipients: BroadcastRecipient[]) {
  const chunks: BroadcastRecipient[][] = [];

  for (let index = 0; index < recipients.length; index += BATCH_SIZE) {
    chunks.push(recipients.slice(index, index + BATCH_SIZE));
  }

  return chunks;
}

function safeIdempotencyPart(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
}

export const maxDuration = 60;

function adminAuthorized(secret: unknown) {
  return Boolean(process.env.ADMIN_SECRET) && secret === process.env.ADMIN_SECRET;
}

/**
 * The release this deployment would send, and whether it already went out.
 * The broadcast workflow polls this until the deployment for its commit is
 * live, so it never emails from an older deployment.
 */
export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!adminAuthorized(secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const version = updates[0]?.version ?? null;
  await connectToDB();
  const record = version
    ? await ReleaseBroadcast.findOne({ version }).select("sentAt sent").lean<{ sentAt?: Date; sent?: number }>()
    : null;
  return NextResponse.json({ version, sentAt: record?.sentAt ?? null, sent: record?.sent ?? 0 });
}

export async function POST(req: NextRequest) {
  try {
    await connectToDB();

    const body = await req.json();
    const { testEmail, adminSecret, expectVersion } = body;
    let { updateTitle, updateDetails, updateVersion } = body;

    // 1. Security check
    if (!adminAuthorized(adminSecret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // The workflow names the release it expects; an older deployment that is
    // still live must not send its own (older) release instead.
    if (expectVersion && updates[0]?.version !== expectVersion) {
      return NextResponse.json(
        { error: `This deployment has v${updates[0]?.version ?? "none"}, not v${expectVersion} yet` },
        { status: 409 },
      );
    }

    // 2. Automatic Mode: Pull from updates.json if empty
    if (!updateTitle || !updateDetails) {
      const latestUpdate = updates[0];
      if (!latestUpdate) {
        return NextResponse.json({ error: "No updates found in changelog" }, { status: 400 });
      }
      updateTitle = latestUpdate.title;
      updateDetails = latestUpdate.details;
      updateVersion = latestUpdate.version;
    }

    // Each release goes to everyone once. Tests can be sent any number of times.
    const releaseKey = String(updateVersion || updateTitle);
    if (!testEmail) {
      const already = await ReleaseBroadcast.findOne({ version: releaseKey })
        .select("sentAt sent")
        .lean<{ sentAt?: Date; sent?: number }>();
      if (already) {
        return NextResponse.json({
          message: `v${releaseKey} was already emailed to ${already.sent ?? 0} people on ${already.sentAt?.toISOString().slice(0, 10) ?? "an earlier run"}; nothing sent.`,
          mode: "production",
          skipped: true,
          successCount: 0,
          failCount: 0,
          updateSent: updateTitle,
        });
      }
    }

    // 3. Determine target users
    let targetUsers: BroadcastRecipient[] = [];
    if (testEmail) {
      // Test mode: only send to the specified test email
      targetUsers = [{ name: "Test User", email: testEmail }];
    } else {
      // Production mode: fetch all users with emails and notification preferences
      // Product updates respect each person's "Product updates" email choice.
      targetUsers = (await User.find({ email: { $exists: true, $ne: "" } })
        .select("name email preferences notificationSettings")
        .sort({ email: 1 })
        .lean<BroadcastRecipient[]>())
        .filter((user) => emailAllowed(user, "product"));
    }

    targetUsers = targetUsers.filter((user) => Boolean(user.email));

    if (targetUsers.length === 0) {
      return NextResponse.json({ message: "No users to email" });
    }

    // 4. Send up to 100 personalized emails per Resend request. The previous
    // one-request-per-user loop could never finish inside Vercel's 5s limit.
    const recipientChunks = chunkRecipients(targetUsers);
    const broadcastId = safeIdempotencyPart(String(updateVersion || updateTitle));
    let successCount = 0;
    let failCount = 0;

    for (const [batchIndex, recipientBatch] of recipientChunks.entries()) {
      let batchCompleted = false;

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
          const response = await resend.batch.send(
            recipientBatch.map((user) => ({
              from: "MindFuel <updates@mind-fuel.app>",
              to: user.email,
              subject: `New on MindFuel: ${updateTitle}`,
              headers: user._id ? unsubscribeFor(String(user._id), "product").headers : undefined,
              react: (
                <UpdateEmail
                  userName={user.name || "there"}
                  updateTitle={updateTitle}
                  updateDetails={updateDetails}
                  unsubscribeUrl={user._id ? unsubscribeFor(String(user._id), "product").url : undefined}
                />
              ) as React.ReactElement,
            })),
            {
              batchValidation: "permissive",
              // Production retries and workflow re-runs return the original
              // result instead of sending the same release twice.
              idempotencyKey: testEmail
                ? undefined
                : `mindfuel-update-${broadcastId}-batch-${batchIndex + 1}`,
            }
          );

          if (response.error) {
            console.error(
              `Attempt ${attempt} failed for batch ${batchIndex + 1}:`,
              response.error
            );
          } else {
            const sentCount = response.data.data.length;
            const validationErrors = response.data.errors || [];

            successCount += sentCount;
            failCount += validationErrors.length;
            validationErrors.forEach((error) => {
              console.error(
                `Skipped ${recipientBatch[error.index]?.email || `recipient ${error.index}`}: ${error.message}`
              );
            });
            batchCompleted = true;
            break;
          }
        } catch (err) {
          console.error(
            `Exception on attempt ${attempt} for batch ${batchIndex + 1}:`,
            err
          );
        }

        if (attempt < MAX_RETRIES) {
          await sleep(RETRY_DELAY_MS * attempt);
        }
      }

      if (!batchCompleted) {
        console.error(`All ${MAX_RETRIES} attempts failed for batch ${batchIndex + 1}`);
        failCount += recipientBatch.length;
      }

      // Resend permits two requests per second. This only matters when the
      // audience spans multiple 100-recipient batches.
      if (batchIndex < recipientChunks.length - 1) {
        await sleep(RETRY_DELAY_MS);
      }
    }

    // Record the release once anyone received it. If every batch failed it is
    // left unrecorded so the next run tries again (batches that did go out
    // are protected by their idempotency keys for 24 hours).
    if (!testEmail && successCount > 0) {
      await ReleaseBroadcast.updateOne(
        { version: releaseKey },
        {
          $setOnInsert: {
            version: releaseKey,
            title: updateTitle,
            recipients: targetUsers.length,
            sent: successCount,
            failed: failCount,
            sentAt: new Date(),
          },
        },
        { upsert: true },
      );
    }

    if (successCount === 0) {
      return NextResponse.json(
        {
          error: `No emails were accepted (0/${targetUsers.length}). Check RESEND_API_KEY and that mind-fuel.app is verified in Resend.`,
          mode: testEmail ? "test" : "production",
          successCount,
          failCount,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      message: `Successfully sent ${successCount}/${targetUsers.length} emails.${failCount > 0 ? ` ${failCount} failed after retries.` : ""}`,
      mode: testEmail ? "test" : "production",
      successCount,
      failCount,
      updateSent: updateTitle,
    });
  } catch (error: unknown) {
    console.error("Broadcast Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

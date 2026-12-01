import "server-only";
import { unstable_cache } from "next/cache";
import Post from "@/models/post";
// Registers the User schema for populate("userId").
import "@/models/user";
import { PUBLIC_POSTS } from "@/lib/post-visibility";
import { promptById } from "@/lib/prompt-library";
import { connectToDB } from "@/utils/database";
import type { PostType } from "@/types";

const AUTHOR_FIELDS = "name username image firebaseId";

/** Public, published, original answers: no private posts, reposts or scheduled ones still in the future. */
function publicAnswerFilter() {
  return {
    ...PUBLIC_POSTS,
    isRepost: { $ne: true },
    $or: [{ scheduledAt: null }, { scheduledAt: { $exists: false } }, { scheduledAt: { $lte: new Date() } }],
  };
}

// The cached functions throw on failure so an outage is never cached; the
// exported wrappers turn failures into empty results, because the library is
// still useful without answers.

const cachedAnswerCounts = unstable_cache(
  async (): Promise<Record<string, number>> => {
    await connectToDB();
    const rows = await Post.aggregate<{ _id: string; count: number }>([
      { $match: { ...publicAnswerFilter(), promptId: { $exists: true, $nin: ["", null] } } },
      { $group: { _id: "$promptId", count: { $sum: 1 } } },
    ]);
    // Answers to prompts that have since been retired don't belong to any page.
    return Object.fromEntries(rows.filter((row) => promptById(row._id)).map((row) => [row._id, row.count]));
  },
  ["prompt-answer-counts-v1"],
  { revalidate: 600, tags: ["feed"] },
);

const cachedAnswers = unstable_cache(
  async (promptId: string, limit: number): Promise<PostType[]> => {
    await connectToDB();
    const posts = await Post.find({ ...publicAnswerFilter(), promptId })
      .sort({ likesCount: -1, createdAt: -1 })
      .limit(limit)
      .select("text userId createdAt likesCount commentsCount promptId")
      .populate("userId", AUTHOR_FIELDS)
      .lean();
    // Client component boundaries require plain JSON values, not ObjectIds.
    return JSON.parse(JSON.stringify(posts)) as PostType[];
  },
  ["prompt-answers-v1"],
  { revalidate: 600, tags: ["feed"] },
);

/** Public answer counts for every prompt in the library, keyed by prompt id. */
export async function getPromptAnswerCounts(): Promise<Record<string, number>> {
  try {
    return await cachedAnswerCounts();
  } catch (error) {
    console.error("Prompt answer counts unavailable", error);
    return {};
  }
}

/** The most-liked public answers to one prompt, newest first among equals. */
export async function getPromptAnswers(promptId: string, limit = 12): Promise<PostType[]> {
  try {
    return await cachedAnswers(promptId, limit);
  } catch (error) {
    console.error("Prompt answers unavailable", error);
    return [];
  }
}

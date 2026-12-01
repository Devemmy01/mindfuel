import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase-admin";
import { connectToDB } from "@/utils/database";
import User from "@/models/user";
import Post from "@/models/post";
import Like from "@/models/like";
import Comment from "@/models/comment";
import Follow from "@/models/follow";
import { splitPrompt } from "@/lib/prompt-text";
import { countWords, type RecapResponse } from "@/lib/recap";

type PostRow = {
  _id: unknown;
  text?: string;
  createdAt: Date;
  likesCount?: number;
  commentsCount?: number;
  promptId?: string;
  hashtags?: string[];
  visibility?: string;
};

/**
 * GET /api/recap?year=YYYY: the signed-in member's own activity for a year,
 * for the "year in reflection" page. Day-based stats are computed in the
 * browser so they use the member's timezone; this returns timestamps with a
 * day of margin either side of the year for that reason.
 */
export async function GET(req: NextRequest) {
  const auth = await requireFirebaseUser(req);
  if (!auth) return NextResponse.json({ error: "Sign in to see your recap" }, { status: 401 });

  const currentYear = new Date().getFullYear();
  const year = Number(req.nextUrl.searchParams.get("year") || currentYear);
  if (!Number.isInteger(year) || year < 2024 || year > currentYear) {
    return NextResponse.json({ error: "Invalid year" }, { status: 400 });
  }

  try {
    await connectToDB();
    const user = await User.findOne({ firebaseId: auth.uid }).select("_id name username image firebaseId").lean<{
      _id: unknown;
      name?: string;
      username?: string;
      image?: string;
      firebaseId: string;
    }>();
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const DAY = 24 * 60 * 60 * 1000;
    const from = new Date(Date.UTC(year, 0, 1) - DAY);
    const to = new Date(Date.UTC(year + 1, 0, 1) + DAY);
    const yearRange = { $gte: new Date(Date.UTC(year, 0, 1)), $lt: new Date(Date.UTC(year + 1, 0, 1)) };
    const now = new Date();

    const [posts, likesGiven, commentsWritten, newFollowers] = await Promise.all([
      Post.find({
        userId: user._id,
        isRepost: { $ne: true },
        createdAt: { $gte: from, $lt: to },
        $or: [{ scheduledAt: null }, { scheduledAt: { $exists: false } }, { scheduledAt: { $lte: now } }],
      })
        .select("text createdAt likesCount commentsCount promptId hashtags visibility")
        .sort({ createdAt: 1 })
        .lean<PostRow[]>(),
      Like.countDocuments({ userId: user._id, createdAt: yearRange }),
      Comment.countDocuments({ userId: user._id, createdAt: yearRange }),
      Follow.countDocuments({ following: user._id, createdAt: yearRange }),
    ]);

    const tagCounts = new Map<string, number>();
    for (const post of posts) {
      for (const tag of post.hashtags || []) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }

    // Only a public reflection can be featured: the page and share card are
    // meant to be screenshotted and shared.
    const top = posts
      .filter((post) => post.visibility !== "private" && post.text?.trim())
      .sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0) || (b.commentsCount || 0) - (a.commentsCount || 0))[0];
    const topParts = top ? splitPrompt(top.text || "") : null;

    const body: RecapResponse = {
      year,
      user: { name: user.name || "You", username: user.username, image: user.image, firebaseId: user.firebaseId },
      posts: posts.map((post) => ({
        t: new Date(post.createdAt).toISOString(),
        w: countWords(post.text || ""),
        l: post.likesCount || 0,
        c: post.commentsCount || 0,
        p: Boolean(post.promptId),
      })),
      hashtags: [...tagCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([tag, count]) => ({ tag, count })),
      topPost:
        top && topParts && (top.likesCount || 0) + (top.commentsCount || 0) > 0
          ? {
              id: String(top._id),
              body: topParts.body.slice(0, 600),
              prompt: topParts.prompt,
              likes: top.likesCount || 0,
              comments: top.commentsCount || 0,
              createdAt: new Date(top.createdAt).toISOString(),
            }
          : null,
      likesGiven,
      commentsWritten,
      newFollowers,
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Recap failed", error);
    return NextResponse.json({ error: "Couldn't load your recap" }, { status: 500 });
  }
}

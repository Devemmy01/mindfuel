import { NextRequest, NextResponse } from "next/server";
import { categoryForSlug, promptPath, randomPrompt } from "@/lib/prompt-library";

export const dynamic = "force-dynamic";

/**
 * "Surprise me": redirects to a random question, optionally from one category
 * (?category=<slug>) and never the one just shown (?exclude=<id>).
 * Disallowed in robots.txt so crawlers don't chase random redirects.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const category = categoryForSlug(params.get("category") || "");
  const prompt = randomPrompt(category?.key, params.get("exclude") || undefined);
  const target = new URL(prompt ? promptPath(prompt) : "/prompts", request.nextUrl.origin);
  const response = NextResponse.redirect(target, 307);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

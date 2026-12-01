import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";
import Avatar from "@/components/ui/Avatar";
import type { PostType } from "@/types";
import { splitPrompt } from "@/lib/prompt-text";

export { splitPrompt };

type Author = { name?: string; username?: string; image?: string; firebaseId?: string };

/** Read-only, server-rendered reflection card for the guest home preview. */
export default function ReflectionPreview({ post, hidePrompt = false }: { post: PostType; hidePrompt?: boolean }) {
  const author = (post.userId || {}) as Author;
  const { prompt: storedPrompt, body } = splitPrompt(post.text || "");
  // On a prompt's own page the question is already the heading.
  const prompt = hidePrompt ? null : storedPrompt;
  const createdAt = post.createdAt ? new Date(post.createdAt) : null;
  return (
    <article className="relative rounded-card border border-line bg-surface p-4 transition-colors hover:border-line-strong">
      <header className="flex items-center gap-3">
        <Avatar src={author.image} name={author.name} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-caption font-semibold text-foreground">{author.name || "MindFuel member"}</p>
          <p className="truncate text-micro text-muted-foreground">
            {author.username ? `@${author.username}` : null}
            {createdAt ? (
              <>
                {author.username ? " · " : null}
                <time dateTime={createdAt.toISOString()}>{formatDistanceToNowStrict(createdAt, { addSuffix: true })}</time>
              </>
            ) : null}
          </p>
        </div>
      </header>
      {prompt ? <p className="mt-3 text-caption text-muted-foreground">On “{prompt}”</p> : null}
      <p className={`${prompt ? "mt-1.5" : "mt-3"} line-clamp-4 whitespace-pre-line text-body-sm text-foreground`}>{body}</p>
      <Link href={`/post/${post._id}`} className="mt-3 inline-block text-caption font-semibold text-primary-text after:absolute after:inset-0 after:content-['']">
        Read reflection<span className="sr-only"> by {author.name || "a member"}</span>
      </Link>
    </article>
  );
}

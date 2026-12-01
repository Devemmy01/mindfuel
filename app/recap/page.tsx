import type { Metadata } from "next";
import PublicSiteHeader from "@/components/public/PublicSiteHeader";
import PublicSiteFooter from "@/components/public/PublicSiteFooter";
import RecapClient from "@/components/recap/RecapClient";
import { absoluteUrl, defaultOgImage, siteName } from "@/lib/seo";

const title = "Your Year in Reflection";
const description =
  "See your year on MindFuel: every reflection you wrote, the days you showed up, your longest streak and the words that landed, plus a card to share.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/recap") },
  // A personal page: shared links should preview nicely, but it isn't search content.
  robots: { index: false, follow: true },
  openGraph: {
    type: "website",
    title: `${title} | MindFuel`,
    description,
    url: absoluteUrl("/recap"),
    siteName,
    images: [{ url: defaultOgImage, width: 1200, height: 630, alt: "Your year in reflection on MindFuel" }],
  },
  twitter: { card: "summary_large_image", title: `${title} | MindFuel`, description, images: [defaultOgImage] },
};

export default function RecapPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicSiteHeader />
      <div className="flex-1">
        <RecapClient />
      </div>
      <PublicSiteFooter />
    </div>
  );
}

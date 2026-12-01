"use client";

import React from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useToast } from "@/providers/ToastProvider";
import { loadCardFonts, loadCardImage } from "@/lib/note-card";
import { RECAP_CARD_HEIGHT, RECAP_CARD_WIDTH, drawRecapCard } from "@/lib/recap-card";
import type { RecapStats } from "@/lib/recap";
import { cn } from "@/lib/utils";

/** The shareable recap image: drawn live on a canvas, saved or shared as a PNG. */
export default function RecapShareCard({
  year,
  name,
  handle,
  image,
  stats,
}: {
  year: number;
  name: string;
  handle: string;
  image?: string;
  stats: RecapStats;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const { showToast } = useToast();
  const [assets, setAssets] = React.useState<{ avatar: HTMLImageElement | null; logo: HTMLImageElement | null; fontFamily: string } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [canShareFiles, setCanShareFiles] = React.useState(false);

  // Everything the canvas draws must be loaded before it draws.
  React.useEffect(() => {
    let cancelled = false;
    const family = getComputedStyle(document.body).fontFamily || "Inter, sans-serif";
    Promise.all([
      image ? loadCardImage(image).catch(() => null) : Promise.resolve(null),
      loadCardImage("/icon-192.png").catch(() => null),
      loadCardFonts(family).catch(() => undefined),
    ]).then(([avatar, logo]) => {
      if (!cancelled) setAssets({ avatar, logo, fontFamily: family });
    });
    try {
      const probe = new File([new Blob()], "probe.png", { type: "image/png" });
      setCanShareFiles(Boolean(navigator.canShare?.({ files: [probe] })));
    } catch {
      setCanShareFiles(false);
    }
    return () => {
      cancelled = true;
    };
  }, [image]);

  React.useEffect(() => {
    if (!assets || !canvasRef.current) return;
    drawRecapCard(canvasRef.current, { year, name, handle, stats, ...assets });
  }, [assets, year, name, handle, stats]);

  const save = async () => {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    setBusy(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Could not create the image");
      const fileName = `mindfuel-${year}-recap.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      // iOS Safari ignores <a download>, so phones get the native share sheet
      // (which includes "Save Image").
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `My ${year} in reflection`, text: "My year on MindFuel: mind-fuel.app/recap" });
        } catch (error) {
          if ((error as Error)?.name !== "AbortError") throw error;
        }
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = fileName;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("Recap saved", "success");
    } catch {
      showToast("Couldn't save the image. Try again.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="relative w-full max-w-[22rem] overflow-hidden rounded-sheet border border-line bg-[#06120c] shadow-e1"
        style={{ aspectRatio: `${RECAP_CARD_WIDTH} / ${RECAP_CARD_HEIGHT}` }}
      >
        <canvas
          ref={canvasRef}
          width={RECAP_CARD_WIDTH}
          height={RECAP_CARD_HEIGHT}
          className={cn("size-full transition-opacity duration-base", assets ? "opacity-100" : "opacity-0")}
          role="img"
          aria-label={`${name}'s ${year} recap: ${stats.reflections} reflections, ${stats.activeDays} days, a ${stats.longestStreak}-day longest streak and ${stats.words} words.`}
        />
        {!assets ? (
          <div className="absolute inset-0 flex items-center justify-center text-white/60">
            <Loader2 className="size-6 animate-spin" aria-hidden />
            <span className="sr-only">Preparing your card</span>
          </div>
        ) : null}
      </div>
      <button
        type="button"
        onClick={save}
        disabled={!assets || busy}
        className={cn(buttonVariants({ size: "lg" }), "w-full max-w-[22rem]")}
      >
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : canShareFiles ? <Share2 aria-hidden /> : <Download aria-hidden />}
        {canShareFiles ? "Share my recap" : "Download my recap"}
      </button>
    </div>
  );
}

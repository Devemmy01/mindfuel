import { ImageResponse } from "next/og";
import { accentForeground, categoryForKey, promptFromSlug } from "@/lib/prompt-library";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A reflection question from the MindFuel prompt library";

/** The question in large type on its category's colour, for link previews. */
export default async function Image({ params }: { params: Promise<{ category: string; prompt: string }> }) {
  const prompt = promptFromSlug((await params).prompt);
  const question = prompt?.question || "Questions worth answering.";
  const category = prompt ? categoryForKey(prompt.category) : null;
  const accent = category?.accent || "#00a855";
  const ink = accentForeground(accent);
  const fontSize = question.length > 90 ? 54 : question.length > 60 ? 64 : 76;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: accent, padding: 48 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            background: "#ffffff",
            borderRadius: 36,
            padding: "56px 64px",
            color: "#111113",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, fontWeight: 600 }}>
            <div style={{ display: "flex", width: 18, height: 18, borderRadius: 9, background: accent }} />
            <span style={{ color: "#52525b" }}>{category?.name || "Prompt library"}</span>
          </div>
          <div style={{ display: "flex", fontSize, fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
            {question}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 26 }}>
            <span style={{ color: "#52525b" }}>Answer it on MindFuel</span>
            <span
              style={{
                display: "flex",
                background: accent,
                color: ink,
                padding: "12px 26px",
                borderRadius: 999,
                fontWeight: 700,
              }}
            >
              mind-fuel.app
            </span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}

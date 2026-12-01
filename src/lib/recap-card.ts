// Draws the "year in reflection" share card on a fixed 1080x1350 canvas (4:5,
// the tallest Instagram feed post), the same way the Note card is drawn, so the
// preview and the saved image are identical on every device.

import { MONTHS, type RecapStats } from "@/lib/recap";

export interface RecapCardInput {
  year: number;
  name: string;
  handle: string;
  stats: RecapStats;
  avatar: HTMLImageElement | null;
  logo: HTMLImageElement | null;
  fontFamily: string;
}

export const RECAP_CARD_WIDTH = 1080;
export const RECAP_CARD_HEIGHT = 1350;

const W = RECAP_CARD_WIDTH;
const H = RECAP_CARD_HEIGHT;
const PAD = 84;
const GREEN = "#00bf63";
const INK = "#06120c";

function font(weight: number, size: number, family: string) {
  return `${weight} ${size}px ${family}`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Greedy word wrap; the last allowed line is ellipsised if text remains. */
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let i = 0; i < words.length; i += 1) {
    const candidate = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
      continue;
    }
    lines.push(line);
    line = words[i];
    if (lines.length === maxLines) {
      line = "";
      let last = lines[maxLines - 1];
      while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = `${last.trimEnd()}…`;
      return lines;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Large counts stay short enough to fit a tile: 12,345 -> 12.3k. */
export function compactNumber(value: number) {
  if (value < 10_000) return value.toLocaleString("en-US");
  if (value < 1_000_000) return `${(value / 1000).toFixed(value < 100_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, weight: number, start: number, min: number, maxWidth: number, family: string) {
  let size = start;
  ctx.font = font(weight, size, family);
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = font(weight, size, family);
  }
  return size;
}

export function drawRecapCard(canvas: HTMLCanvasElement, input: RecapCardInput) {
  const { stats, fontFamily: family } = input;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.textBaseline = "alphabetic";

  // Background: deep green-black with two soft brand glows.
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  const glowTop = ctx.createRadialGradient(W * 0.85, 60, 0, W * 0.85, 60, 720);
  glowTop.addColorStop(0, "rgba(0, 191, 99, 0.42)");
  glowTop.addColorStop(1, "rgba(0, 191, 99, 0)");
  ctx.fillStyle = glowTop;
  ctx.fillRect(0, 0, W, H);
  const glowBottom = ctx.createRadialGradient(80, H - 80, 0, 80, H - 80, 620);
  glowBottom.addColorStop(0, "rgba(20, 184, 166, 0.22)");
  glowBottom.addColorStop(1, "rgba(20, 184, 166, 0)");
  ctx.fillStyle = glowBottom;
  ctx.fillRect(0, 0, W, H);

  // Header: logo and wordmark, year pill.
  let y = PAD;
  if (input.logo) {
    ctx.save();
    roundRect(ctx, PAD, y, 64, 64, 16);
    ctx.clip();
    ctx.drawImage(input.logo, PAD, y, 64, 64);
    ctx.restore();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = font(700, 34, family);
  ctx.fillText("MindFuel", PAD + (input.logo ? 84 : 0), y + 44);
  const pill = `${input.year} RECAP`;
  ctx.font = font(700, 24, family);
  const pillW = ctx.measureText(pill).width + 44;
  roundRect(ctx, W - PAD - pillW, y + 8, pillW, 48, 24);
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(pill, W - PAD - pillW + 22, y + 41);

  // Title.
  y += 168;
  ctx.font = font(800, 88, family);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("My year in", PAD, y);
  y += 96;
  ctx.fillText("reflection", PAD, y);
  ctx.fillStyle = GREEN;
  ctx.fillText(".", PAD + ctx.measureText("reflection").width, y);

  // Persona.
  y += 56;
  ctx.font = font(700, 32, family);
  const personaW = ctx.measureText(stats.persona.title).width + 52;
  roundRect(ctx, PAD, y, personaW, 60, 30);
  ctx.fillStyle = GREEN;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillText(stats.persona.title, PAD + 26, y + 41);
  y += 60 + 48;
  ctx.font = font(500, 32, family);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  for (const line of wrapLines(ctx, stats.persona.line, W - PAD * 2, 2)) {
    ctx.fillText(line, PAD, y);
    y += 44;
  }

  // Stat tiles, 2x2.
  y += 20;
  const gap = 20;
  const tileW = (W - PAD * 2 - gap) / 2;
  const tileH = 170;
  const tiles = [
    { value: compactNumber(stats.reflections), label: stats.reflections === 1 ? "reflection" : "reflections" },
    { value: compactNumber(stats.activeDays), label: stats.activeDays === 1 ? "day I showed up" : "days I showed up" },
    { value: `${stats.longestStreak}`, label: "day longest streak" },
    { value: compactNumber(stats.words), label: "words written" },
  ];
  tiles.forEach((tile, index) => {
    const x = PAD + (index % 2) * (tileW + gap);
    const ty = y + Math.floor(index / 2) * (tileH + gap);
    roundRect(ctx, x, ty, tileW, tileH, 28);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 2;
    ctx.stroke();
    fitText(ctx, tile.value, 800, 80, 44, tileW - 72, family);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(tile.value, x + 36, ty + 96);
    ctx.font = font(500, 28, family);
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.fillText(tile.label, x + 36, ty + 140);
  });
  y += tileH * 2 + gap + 40;

  // Months: a small bar strip, the busiest month in green.
  const stripH = 100;
  const colW = (W - PAD * 2) / 12;
  const barW = Math.min(36, colW - 14);
  const peak = Math.max(1, ...stats.months);
  stats.months.forEach((count, index) => {
    const x = PAD + index * colW + (colW - barW) / 2;
    const h = count === 0 ? 6 : Math.max(12, Math.round((count / peak) * stripH));
    const top = stats.topMonth?.index === index;
    ctx.fillStyle = top ? GREEN : count === 0 ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.38)";
    roundRect(ctx, x, y + stripH - h, barW, h, Math.min(6, barW / 2, h / 2));
    ctx.fill();
    ctx.font = font(top ? 700 : 500, 22, family);
    ctx.fillStyle = top ? "#ffffff" : "rgba(255,255,255,0.5)";
    const letter = MONTHS[index][0];
    ctx.fillText(letter, x + barW / 2 - ctx.measureText(letter).width / 2, y + stripH + 30);
  });

  // Footer: who, and where.
  const footY = H - PAD - 64;
  let textX = PAD;
  if (input.avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(PAD + 32, footY + 32, 32, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(input.avatar, PAD, footY, 64, 64);
    ctx.restore();
    textX = PAD + 84;
  }
  ctx.fillStyle = "#ffffff";
  fitText(ctx, input.name, 700, 30, 22, 420, family);
  ctx.fillText(input.name, textX, footY + 28);
  if (input.handle) {
    ctx.font = font(500, 24, family);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillText(input.handle, textX, footY + 60);
  }
  ctx.font = font(700, 28, family);
  ctx.fillStyle = GREEN;
  const site = "mind-fuel.app/recap";
  ctx.fillText(site, W - PAD - ctx.measureText(site).width, footY + 44);
}

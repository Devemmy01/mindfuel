"use client";

import React from "react";
import { MONTHS } from "@/lib/recap";
import { cn } from "@/lib/utils";

/**
 * Reflections per month: one series, the busiest month emphasised and the
 * rest in gray (both pass 3:1 against the surface in each theme). Months show
 * a tooltip on hover or tap; the visual chart is hidden from assistive tech
 * because a visually hidden table carries the same data.
 */
export default function MonthChart({ months, topIndex }: { months: number[]; topIndex: number | null }) {
  const peak = Math.max(1, ...months);
  const [active, setActive] = React.useState<number | null>(null);

  return (
    <figure className="m-0">
      <div className="relative" aria-hidden onMouseLeave={() => setActive(null)}>
        <div className="flex h-44 items-end gap-0.5 border-b border-line sm:h-52">
          {months.map((count, index) => {
            const top = index === topIndex;
            // The tallest bar stops short of the top so its value label never meets the caption.
            const height = count === 0 ? 0 : Math.max(4, Math.round((count / peak) * 86));
            return (
              <div
                key={MONTHS[index]}
                // The whole column is the hit target, not just the bar.
                className="relative flex h-full flex-1 cursor-default items-end justify-center"
                onMouseEnter={() => setActive(index)}
                onClick={() => setActive((current) => (current === index ? null : index))}
              >
                {top && count > 0 ? (
                  <span className="absolute text-micro font-semibold tabular-nums text-foreground" style={{ bottom: `calc(${height}% + 6px)` }}>
                    {count}
                  </span>
                ) : null}
                <span
                  className={cn(
                    "block w-full max-w-6 rounded-t-[4px] transition-[filter] duration-fast",
                    top ? "bg-primary-text" : "bg-[#8a8a94] dark:bg-[#63636c]",
                    active === index && "brightness-110",
                  )}
                  style={{ height: `${height}%` }}
                />
                {active === index ? (
                  <span
                    role="tooltip"
                    className={cn(
                      "pointer-events-none absolute z-10 whitespace-nowrap rounded-control border border-line bg-surface-raised px-2.5 py-1.5 text-micro shadow-e1",
                      // Edge months anchor inward so the tooltip never leaves a phone screen.
                      index <= 1 ? "left-0" : index >= 10 ? "right-0" : "left-1/2 -translate-x-1/2",
                    )}
                    style={{ bottom: `calc(${Math.max(height, 8)}% + 10px)` }}
                  >
                    <span className="font-semibold text-foreground">{MONTHS[index]}</span>
                    <span className="text-muted-foreground"> · {count} {count === 1 ? "reflection" : "reflections"}</span>
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex gap-0.5">
          {MONTHS.map((month, index) => (
            <span
              key={month}
              className={cn(
                "flex-1 text-center text-micro",
                index === topIndex ? "font-semibold text-foreground" : "text-subtle-foreground",
              )}
            >
              <span className="sm:hidden">{month[0]}</span>
              <span className="hidden sm:inline">{month.slice(0, 3)}</span>
            </span>
          ))}
        </div>
      </div>
      <table className="sr-only">
        <caption>Reflections by month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Reflections</th>
          </tr>
        </thead>
        <tbody>
          {months.map((count, index) => (
            <tr key={MONTHS[index]}>
              <th scope="row">{MONTHS[index]}</th>
              <td>{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

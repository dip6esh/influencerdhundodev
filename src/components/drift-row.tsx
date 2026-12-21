import { useRef } from "react";
import { prefersReducedMotion, useScrollFrame } from "@/components/motion";
import { cn } from "@/lib/utils";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Phones and tablets: a row of pills wider than the screen. Rows slide sideways in opposite
 * directions as the page scrolls past (the row's scroll position follows the page scroll), and
 * because each row is a real scroller you can also swipe it, so every pill stays reachable.
 * Edges fade out to hint that there is more. Used by "Browse by category" / "Or by city" on both
 * the home page and the search page.
 */
export function DriftRow({
  reverse,
  align,
  children,
}: {
  reverse?: boolean;
  align: "start" | "end";
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollFrame((_y, vh) => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) return;
    const r = el.getBoundingClientRect();
    // 0 when the row enters the screen, 1 when it leaves; the slide happens in the middle stretch
    const s = clamp01(((vh - r.top) / (vh + r.height) - 0.15) / 0.7);
    el.scrollLeft = (reverse ? 1 - s : s) * max;
  });
  return (
    <div
      ref={ref}
      className="-mx-[clamp(1.25rem,4vw,3rem)] overflow-x-auto px-[clamp(1.25rem,4vw,3rem)] [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div className={cn("flex w-max min-w-full gap-3", align === "end" ? "justify-end" : "justify-start")}>
        {children}
      </div>
    </div>
  );
}

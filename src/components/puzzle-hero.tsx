/**
 * The About hero's artwork: five jigsaw pieces fly in from their own directions and lock together
 * around the business-owner statue in the orange centre piece. Dark paper behind, with the orange circle and torn paper in both bottom corners, like the
 * home hero.
 *
 * It rides on the same start-up logic and CSS as the home collage (data-collage="armed" | "live" |
 * "idle" on the section, .collage-piece on every moving part), so it never flashes the finished
 * picture first, waits for its images, and stays still with "reduce motion". No copy lives here.
 */
import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/components/motion";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const DIR = "/images/about-puzzle";
const HOME_DIR = "/images/hero-collage";

/** The artwork canvas: the 930-wide puzzle plus a 70 margin all round (shadows). Statues are part of their piece images. */
const CANVAS = { w: 1070.0, h: 756.33, margin: 70 };

type Asset = { name: string; x: number; y: number; w: number; h: number };
// Exported by the generator: position and size of every image on the canvas (board units).
const ASSETS: Asset[] = [
  { name: "piece-c", x: 188.38, y: 91.55, w: 537.06, h: 503.53 },
  { name: "piece-tl", x: -15.29, y: 11.91, w: 482.94, h: 360.59 },
  { name: "piece-tr", x: 441.39, y: -8.82, w: 458.82, h: 380.59 },
  { name: "piece-bl", x: 7.3, y: 266.43, w: 452.94, h: 364.12 },
  { name: "piece-br", x: 453.46, y: 250.26, w: 490.59, h: 386.47 },
];

type Move = { from: { x: number; y: number; r: number; s?: number }; delay: number; dur: number };
/** Where each piece comes from (in screen widths / heights, and a spin), and when it lands. */
const PIECE_MOVES: Record<string, Move> = {
  // The centre piece spins in from small and settles first; the four corner pieces then fly in from their own
  // corners and lock around it. (Corners are drawn over the centre piece, so their statues rise over its knobs.)
  c: { from: { x: 0, y: -0.15, r: 200, s: 0.15 }, delay: 100, dur: 1400 },
  tl: { from: { x: -0.55, y: -0.3, r: -32 }, delay: 700, dur: 1300 },
  tr: { from: { x: 0.55, y: -0.35, r: 28 }, delay: 880, dur: 1300 },
  bl: { from: { x: -0.55, y: 0.45, r: 24 }, delay: 1060, dur: 1300 },
  br: { from: { x: 0.55, y: 0.5, r: -28 }, delay: 1240, dur: 1300 },
};

function moveFor(name: string): { move: Move; origin: string } {
  return { move: PIECE_MOVES[name.replace("piece-", "")]!, origin: "50% 50%" };
}

/**
 * The corner art, in home-hero artwork units (1790 x 879). k is the size relative to the home hero:
 * the orange circle is shown a little smaller than at home, the torn paper smaller still.
 */
const CORNER = {
  disc: {
    x: -340,
    y: 649,
    w: 635,
    h: 636,
    k: 0.9,
    from: { x: -0.25, y: 0.35, r: -70, s: 0.15 },
    dur: 1200,
    delay: 100,
  },
  torn: {
    x: -40,
    y: 729,
    w: 740,
    h: 180,
    k: 0.62,
    from: { x: -0.5, y: 0.3, r: 5 },
    dur: 1300,
    delay: 260,
  },
};
const ART_H = 879;

export type PuzzlePhase = "idle" | "armed" | "live";

/**
 * The hero's phase. "armed" (pieces hidden) on the server and the first client render, so the finished
 * picture never flashes; "live" once every image is decoded (or after 2.5 s); "idle" (everything in place)
 * with reduce-motion. Phones have their own About screen and skip all of it.
 */
export function usePuzzlePhase(): PuzzlePhase {
  const [phase, setPhase] = useState<PuzzlePhase>("armed");

  useIsoLayoutEffect(() => {
    const wide = window.matchMedia("(min-width: 640px)");
    let cancelled = false;
    let started = false;
    let raf = 0;
    const start = () => {
      if (started) return;
      started = true;
      if (prefersReducedMotion()) {
        setPhase("idle");
        return;
      }
      const urls = [
        ...ASSETS.map((a) => `${DIR}/${a.name}.webp`),
        `${HOME_DIR}/bg.webp`,
        `${HOME_DIR}/discL.webp`,
        `${HOME_DIR}/torn.webp`,
      ];
      const loads = urls.map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode().catch(() => undefined);
      });
      const timeout = new Promise<void>((r) => setTimeout(r, 2500));
      Promise.race([Promise.all(loads).then(() => undefined), timeout]).then(() => {
        if (cancelled) return;
        raf = requestAnimationFrame(() => {
          raf = requestAnimationFrame(() => {
            if (!cancelled) setPhase("live");
          });
        });
      });
    };
    if (wide.matches) start();
    else wide.addEventListener("change", start, { once: true });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      wide.removeEventListener("change", start);
    };
  }, []);

  return phase;
}

function vars(m: Move, origin: string): CSSProperties {
  return {
    "--fx": `${m.from.x * 100}vw`,
    "--fy": `${m.from.y * 100}vh`,
    "--fr": `${m.from.r}deg`,
    "--fs": m.from.s ?? 1,
    "--dur": `${m.dur}ms`,
    "--delay": `${m.delay}ms`,
    transformOrigin: origin,
  } as CSSProperties;
}

/** One bottom corner: the orange circle and the torn paper, mirrored for the right-hand corner. */
function Corner({ flip }: { flip?: boolean }) {
  const place = (p: { x: number; y: number; w: number; h: number; k: number }): CSSProperties => ({
    left: `calc(${p.x * p.k} * var(--collage-u))`,
    bottom: `calc(${(ART_H - (p.y + p.h)) * p.k} * var(--collage-u))`,
    width: `calc(${p.w * p.k} * var(--collage-u))`,
  });
  const pieces = [
    { src: `${HOME_DIR}/discL.webp`, ...CORNER.disc, origin: "50% 50%" },
    { src: `${HOME_DIR}/torn.webp`, ...CORNER.torn, origin: "0% 100%" },
  ];
  return (
    <div
      className={cn("absolute bottom-0", flip ? "right-0" : "left-0")}
      style={{
        width: `calc(${740 * CORNER.disc.k} * var(--collage-u))`,
        height: `calc(${470 * CORNER.disc.k} * var(--collage-u))`,
        ...(flip ? { transform: "scaleX(-1)" } : {}),
      }}
    >
      {pieces.map((p) => (
        <div
          key={p.src}
          className="collage-piece absolute"
          style={{ ...place(p), ...vars({ from: p.from, dur: p.dur, delay: p.delay }, p.origin) }}
        >
          <img
            src={p.src}
            alt=""
            width={p.w}
            height={p.h}
            decoding="async"
            draggable={false}
            className="block size-full select-none"
          />
        </div>
      ))}
    </div>
  );
}

/** Dark paper, with the circle and torn paper in both bottom corners. Goes inside the hero section. */
export function PuzzleBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[#121212]">
      <img
        src={`${HOME_DIR}/bg.webp`}
        alt=""
        width={1790}
        height={879}
        fetchPriority="high"
        decoding="async"
        draggable={false}
        className="size-full object-cover"
      />
      <Corner />
      <Corner flip />
    </div>
  );
}

/** The jigsaw. Fills the width it is given; the hero section's data-collage attribute drives its entrance. */
export function PuzzleBoard({ className }: { className?: string }) {
  const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;
  return (
    <div
      role="img"
      aria-label="Statues of a vlogger, a food creator, a travel photographer, an athlete and a business owner, fitted together as a jigsaw puzzle"
      className={cn("relative w-full", className)}
      style={{ aspectRatio: `${CANVAS.w} / ${CANVAS.h}` }}
    >
      {ASSETS.map((a) => {
        const { move, origin } = moveFor(a.name);
        return (
          <div
            key={a.name}
            className="collage-piece absolute"
            style={{
              left: pct(a.x + CANVAS.margin, CANVAS.w),
              top: pct(a.y + CANVAS.margin, CANVAS.h),
              width: pct(a.w, CANVAS.w),
              aspectRatio: `${a.w} / ${a.h}`,
              ...vars(move, origin),
            }}
          >
            <img
              src={`${DIR}/${a.name}.webp`}
              alt=""
              width={Math.round(a.w * 1.7)}
              height={Math.round(a.h * 1.7)}
              decoding="async"
              draggable={false}
              className="block size-full select-none"
            />
          </div>
        );
      })}
    </div>
  );
}

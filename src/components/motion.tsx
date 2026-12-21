/**
 * Motion toolkit for Influencer Dhundo.
 *
 * Everything here is progressive enhancement: with no JavaScript, or with
 * "reduce motion" switched on, the page renders in its final state. No copy,
 * font or colour is defined in this file; it only moves existing elements.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import { useRouter } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

/* ------------------------------------------------------------------ */
/* One shared scroll listener, flushed once per animation frame        */
/* ------------------------------------------------------------------ */

/**
 * A viewport height that does not move while you scroll.
 *
 * On phones the browser's address bar and toolbars slide away as you scroll down and come back as you
 * scroll up, and window.innerHeight changes with them. Everything worked out from it (scroll-linked
 * entrances, the progress bar) then changes by itself: harmless on the way down (the screen only grows,
 * so things only progress), but on the way back up the screen shrinks, progress steps backwards and the
 * page jumps. 100svh (the "small viewport", toolbars showing) is fixed for a given device and
 * orientation, so it is read from a hidden probe. On desktop it equals innerHeight, so nothing changes
 * there. Browsers without svh fall back to 100vh, and finally to innerHeight.
 */
let probe: HTMLDivElement | null = null;
let stableVh = 0;
export function getViewportHeight(): number {
  if (typeof window === "undefined" || typeof document === "undefined") return 800;
  if (stableVh > 0) return stableVh;
  if (!probe && document.body) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:fixed;top:0;left:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none;";
    document.body.appendChild(probe);
  }
  const h = probe ? probe.getBoundingClientRect().height : 0;
  stableVh = h > 0 ? h : window.innerHeight;
  return stableVh;
}

type ScrollSub = (scrollY: number, viewportHeight: number) => void;
const subs = new Set<ScrollSub>();
let listening = false;
let queued = false;

function flush() {
  queued = false;
  // Never below 0: iOS stretches the page past the top (rubber-band) and reports a negative scroll there.
  const y = Math.max(0, window.scrollY);
  const vh = getViewportHeight();
  subs.forEach((s) => s(y, vh));
}
function queue() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(flush);
}
// A real resize (window size, rotation) re-reads the viewport height; the toolbars moving does not change it.
function onResize() {
  stableVh = 0;
  queue();
}

export function useScrollFrame(callback: ScrollSub) {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });

  useEffect(() => {
    const sub: ScrollSub = (y, vh) => latest.current(y, vh);
    subs.add(sub);
    if (!listening) {
      listening = true;
      window.addEventListener("scroll", queue, { passive: true });
      window.addEventListener("resize", onResize);
      window.addEventListener("orientationchange", onResize);
    }
    sub(Math.max(0, window.scrollY), getViewportHeight());
    return () => {
      subs.delete(sub);
      if (!subs.size && listening) {
        listening = false;
        window.removeEventListener("scroll", queue);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("orientationchange", onResize);
      }
    };
  }, []);
}

/**
 * Writes two CSS variables onto the element as the page scrolls past it:
 * --t (0..1) rises from the moment the top edge reaches `start` of the screen height, over `span`
 * more scrolling; --s (0..1) runs from the element entering the screen to it leaving.
 */
export function useScrollVars<T extends HTMLElement>(start = 0.92, span = 0.54) {
  const ref = useRef<T>(null);
  useScrollFrame((_y, vh) => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--t", clamp((vh * start - r.top) / (vh * span)).toFixed(3));
    el.style.setProperty("--s", clamp((vh - r.top) / (vh + r.height)).toFixed(3));
  });
  return ref;
}

/* ------------------------------------------------------------------ */
/* Smooth (inertial) scrolling on desktop                              */
/* ------------------------------------------------------------------ */

function insideNestedScroller(node: HTMLElement) {
  let el: HTMLElement | null = node;
  while (el && el !== document.body && el !== document.documentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

/** Lenis smooth scroll. Mouse/trackpad desktops only; touch keeps native momentum. */
export function SmoothScroll() {
  const router = useRouter();

  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      anchors: true,
      autoRaf: true,
      prevent: (node) =>
        !!node.closest('[data-lenis-prevent],[role="dialog"],[role="listbox"]') ||
        insideNestedScroller(node),
    });
    window.__lenis = lenis;

    // The mobile menu locks <body>; pause smooth scroll while it is locked.
    const sync = () => (document.body.style.overflow === "hidden" ? lenis.stop() : lenis.start());
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    sync();

    // New page = start at the top. The router resets the native scroll position on navigation, but Lenis keeps
    // its own target/eased position and, if you click a card while the wheel scroll is still easing out, pushes
    // the page straight back down, so the profile opens part-way down. Reset Lenis itself, instantly.
    // Back/forward (popstate) is left alone so the router can restore the previous position.
    let isPop = false;
    const onPop = () => {
      isPop = true;
    };
    window.addEventListener("popstate", onPop);
    const unsubscribe = router.subscribe("onRendered", ({ pathChanged, toLocation }) => {
      const wasPop = isPop;
      isPop = false;
      if (!pathChanged || wasPop || toLocation.hash) return;
      lenis.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
    });

    return () => {
      window.removeEventListener("popstate", onPop);
      unsubscribe();
      observer.disconnect();
      lenis.destroy();
      delete window.__lenis;
    };
  }, [router]);

  return null;
}

/* ------------------------------------------------------------------ */
/* Page-level chrome: progress bar + trailing cursor ring               */
/* ------------------------------------------------------------------ */

export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useScrollFrame((y, vh) => {
    const max = document.documentElement.scrollHeight - Math.max(vh, window.innerHeight);
    const p = max > 0 ? clamp(y / max) : 0;
    if (ref.current) ref.current.style.transform = `scaleX(${p.toFixed(4)})`;
  });
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="vt-progress pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-foreground"
      style={{ transform: "scaleX(0)" }}
    />
  );
}

/** A soft ring that trails the mouse and swells over anything clickable. The native cursor stays. */
export function CursorRing() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = ref.current;
    if (!el) return;

    let x = -100;
    let y = -100;
    let cx = -100;
    let cy = -100;
    let scale = 1;
    let target = 1;
    let raf = 0;
    let shown = false;

    const tick = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      scale += (target - scale) * 0.22;
      el.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      const settled = Math.abs(x - cx) < 0.3 && Math.abs(y - cy) < 0.3 && Math.abs(target - scale) < 0.01;
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!shown) {
        shown = true;
        cx = x;
        cy = y;
        el.style.opacity = "1";
      }
      const t = e.target as Element | null;
      if (t?.closest?.("input,textarea")) target = 0.45;
      else if (t?.closest?.('a,button,summary,select,[role="button"],[data-cursor="hot"]')) target = 1.9;
      else target = 1;
      wake();
    };
    const onDown = () => {
      target = 0.75;
      wake();
    };
    const onUp = () => {
      target = 1;
      wake();
    };
    const onLeave = () => {
      shown = false;
      el.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="vt-cursor pointer-events-none fixed top-0 left-0 z-[70] size-9 rounded-full border-2 border-white opacity-0 mix-blend-difference transition-opacity duration-300"
    />
  );
}

/* ------------------------------------------------------------------ */
/* In-view helpers                                                     */
/* ------------------------------------------------------------------ */

type MotionState = "idle" | "armed" | "live";

/**
 * idle  = server render / no JS / reduced motion: final state, nothing hidden
 * armed = below the fold, waiting
 * live  = scrolled into view, play the animation
 */
export function useInView<T extends HTMLElement>(threshold = 0.3) {
  const ref = useRef<T>(null);
  const [state, setState] = useState<MotionState>("idle");

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < getViewportHeight() * 0.85 && rect.bottom > 0) {
      setState("live"); // already on screen at load: just play it
      return;
    }
    setState("armed");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("live");
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return [ref, state] as const;
}

/** Fade + rise when scrolled into view. Wrap elements; do not put hover transforms on the same node. */
export function Reveal({
  as,
  className,
  delay = 0,
  y = 28,
  children,
}: {
  as?: ElementType;
  className?: string;
  delay?: number;
  y?: number;
  children: ReactNode;
}) {
  const Comp: ElementType = as ?? "div";
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    if (el.getBoundingClientRect().top < getViewportHeight() * 0.92) return;
    setState("hidden");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Comp
      ref={ref}
      className={cn(state !== "idle" && "reveal", className)}
      data-state={state}
      style={{ "--reveal-delay": `${delay}ms`, "--reveal-y": `${y}px` } as CSSProperties}
    >
      {children}
    </Comp>
  );
}

/** Wrapper that exposes data-motion so CSS can choreograph its children (see styles.css `.m-*`). */
export function MotionScene({
  className,
  threshold = 0.35,
  children,
}: {
  className?: string;
  threshold?: number;
  children: ReactNode;
}) {
  const [ref, state] = useInView<HTMLDivElement>(threshold);
  return (
    <div ref={ref} data-motion={state} className={className}>
      {children}
    </div>
  );
}

/** Headline that rises word by word. The text itself is untouched. */
export function SplitWords({
  text,
  trigger = "load",
  delay = 0,
  step = 60,
}: {
  text: string;
  trigger?: "load" | "view";
  delay?: number;
  step?: number;
}) {
  const [ref, state] = useInView<HTMLSpanElement>(0.5);
  const words = text.split(" ");
  return (
    <span ref={trigger === "view" ? ref : undefined} data-motion={trigger === "view" ? state : undefined}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          {i > 0 ? " " : null}
          <span className="inline-block -mt-[0.12em] -mb-[0.2em] overflow-hidden pt-[0.12em] pb-[0.2em] align-bottom">
            <span
              className={cn("inline-block", trigger === "load" ? "word-rise" : "word-rise-view")}
              style={{ animationDelay: `${delay + i * step}ms` }}
            >
              {word}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

/** Words light up one by one as the block scrolls through the screen. */
export function ScrubWords({ words }: { words: { text: string; dot?: boolean }[] }) {
  const ref = useRef<HTMLSpanElement>(null);

  useScrollFrame((_, vh) => {
    const root = ref.current;
    if (!root) return;
    const nodes = root.querySelectorAll<HTMLElement>("[data-w]");
    if (prefersReducedMotion()) {
      nodes.forEach((n) => (n.style.opacity = ""));
      return;
    }
    const rect = root.getBoundingClientRect();
    const start = vh * 0.88;
    const end = vh * 0.38;
    const p = clamp((start - rect.top) / (start - end + rect.height * 0.4));
    const count = nodes.length;
    nodes.forEach((n, i) => {
      const wp = clamp(p * (count + 1) - i);
      n.style.opacity = (0.16 + 0.84 * wp).toFixed(3);
    });
  });

  return (
    <span ref={ref}>
      {words.map((w, i) => (
        <span key={`${w.text}-${i}`}>
          {i > 0 ? " " : null}
          <span data-w className="transition-opacity duration-150">
            {w.text}
            {w.dot ? <span className="text-primary">.</span> : null}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Headline whose words rise into place as it scrolls into view, the same rise as the
 * hero title, but tied to the scroll position: scroll down and the words rise one by
 * one, scroll back up and they sink back down in reverse.
 *
 * It reads the `--t` value (0..1) that an ancestor receives from `useScrollVars` on the
 * home page, so it moves with exactly the same scroll mechanism as the rest of that
 * section. With no `--t` (no JavaScript, reduced motion) the words show finished.
 */
export function ScrubRise({
  text,
  dot = false,
}: {
  text: string;
  /** Add a saffron full stop after the last word. */
  dot?: boolean;
}) {
  const words = text.split(" ");
  const count = words.length;
  const spread = 0.6; // share of the scroll used to stagger the words

  return (
    <span className="block">
      {words.map((word, i) => {
        const from = ((i / count) * spread).toFixed(3);
        const style = {
          "--wp": `clamp(0, calc((var(--t, 1) - ${from}) / ${(1 - spread).toFixed(3)}), 1)`,
          "--e": "calc(1 - (1 - var(--wp)) * (1 - var(--wp)) * (1 - var(--wp)))",
          opacity: "var(--e)",
          transform:
            "translate3d(0, calc((1 - var(--e)) * 115%), 0) rotate(calc((1 - var(--e)) * 4deg))",
          transformOrigin: "0 100%",
        } as CSSProperties;
        return (
          <span key={`${word}-${i}`}>
            {i > 0 ? " " : null}
            <span className="inline-block -mt-[0.12em] -mb-[0.2em] overflow-hidden pt-[0.12em] pb-[0.2em] align-bottom">
              <span className="inline-block" style={style}>
                {word}
                {dot && i === words.length - 1 ? <span className="text-primary">.</span> : null}
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Animated number. Server render and reduced motion show the real value straight away. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion()) {
      current.current = value;
      setShown(value);
      return;
    }
    const from = current.current === value ? 0 : current.current;
    const started = performance.now();
    const duration = 1300;
    let raf = 0;
    const step = (now: number) => {
      const t = clamp((now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (value - from) * eased);
      current.current = next;
      setShown(next);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular-nums">{shown}</span>;
}

/* ------------------------------------------------------------------ */
/* Pointer interactions                                                */
/* ------------------------------------------------------------------ */

/** Pulls its child gently toward the cursor. Mouse only. */
export function Magnetic({
  children,
  strength = 0.28,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  const onMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    el.style.transform = `translate3d(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px, 0)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <span
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("inline-flex transition-transform duration-200 ease-out", className)}
    >
      {children}
    </span>
  );
}

/** Subtle 3D tilt that follows the cursor. Mouse only. */
export function Tilt({
  children,
  className,
  max = 6,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1000px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) scale3d(1.015, 1.015, 1)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("transition-transform duration-200 ease-out will-change-transform", className)}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero stage: cursor-lit dot grid, floating icons, scroll parallax     */
/* ------------------------------------------------------------------ */

export type Floater = { icon: LucideIcon; className: string; depth: number; delay: number };

/** Small picture that wanders slowly around the hero and gets nudged away by the cursor. */
export type Drifter = {
  src: string;
  width: number;
  height: number;
  /** "photo" gets a rounded frame; "card" is a transparent UI card shown as-is. */
  frame: "photo" | "card";
  sizeClass: string;
  rotate: number;
  /** Resting position, as a percentage of the hero (left / top). */
  x: number;
  y: number;
};

export function HeroStage({
  className,
  floaters,
  drifters,
  fadeOnScroll = true,
  children,
}: {
  className?: string;
  floaters: Floater[];
  drifters?: Drifter[];
  /** The content slides up and fades as the page scrolls. Turn off where it must stay usable. */
  fadeOnScroll?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const driftRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pointer = useRef({ x: -9999, y: -9999, on: false });
  const raf = useRef(0);

  const calm = () => {
    cancelAnimationFrame(raf.current);
    pointer.current.on = false;
    ref.current?.style.setProperty("--spot", "0");
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  };

  // Scrolling moves the page under a still mouse, so the stored pointer position goes stale and
  // the hero keeps reacting to a cursor that is no longer there. Drop it on scroll.
  useEffect(() => {
    window.addEventListener("scroll", calm, { passive: true });
    return () => window.removeEventListener("scroll", calm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    // The search bar (and anything marked data-no-hover) is a calm zone: no spotlight, parallax
    // or pictures reacting to the cursor while it is over it.
    if ((e.target as Element | null)?.closest?.("form,[data-no-hover]")) {
      calm();
      return;
    }
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    pointer.current = { x, y, on: true };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
      el.style.setProperty("--px", ((x / r.width) * 2 - 1).toFixed(3));
      el.style.setProperty("--py", ((y / r.height) * 2 - 1).toFixed(3));
      el.style.setProperty("--spot", "1");
    });
  };
  const onLeave = () => {
    cancelAnimationFrame(raf.current);
    pointer.current.on = false;
    ref.current?.style.setProperty("--spot", "0");
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  };

  // Drifters: small physics sandbox. Every picture is a solid body with a position and a velocity.
  // They cruise slowly, bounce off the hero edges and off each other (elastic collisions, heavier
  // pictures push lighter ones), and pick up a little spin on impact.
  // Hover = it slows down so you can grab it, press and hold = pick it up and drag it (it shoves
  // the others around), release = it glides back to where it was picked up and carries on moving.
  useEffect(() => {
    const section = ref.current;
    if (!section || !drifters?.length || prefersReducedMotion()) return;
    const wide = window.matchMedia("(min-width: 1280px) and (hover: hover)");
    const MX = 8;
    const MY = 12;
    const INSET = 3; // collision box is a hair smaller than the picture (soft corners)

    type Body = {
      init: boolean;
      mode: "free" | "drag" | "return";
      x: number; // top-left, section coordinates (px)
      y: number;
      vx: number; // px per ms
      vy: number;
      kvx: number; // velocity of a body that is being dragged / returning (used for collisions)
      kvy: number;
      w: number;
      h: number;
      cruise: number;
      ox: number; // where it was picked up from, and how fast it was moving
      oy: number;
      ovx: number;
      ovy: number;
      gx: number; // grab offset
      gy: number;
      rot: number;
      av: number; // spin, deg per second
      scale: number;
      active: boolean;
    };

    const bodies: Body[] = drifters.map((d, i) => {
      const ang = i * 2.4 + 0.6;
      const cruise = 0.034 + (i % 3) * 0.005; // ~35-45 px/s: slow
      return {
        init: false,
        mode: "free",
        x: 0,
        y: 0,
        vx: Math.cos(ang) * cruise,
        vy: Math.sin(ang) * cruise,
        kvx: 0,
        kvy: 0,
        w: 0,
        h: 0,
        cruise,
        ox: 0,
        oy: 0,
        ovx: 0,
        ovy: 0,
        gx: 0,
        gy: 0,
        rot: d.rotate,
        av: 0,
        scale: 1,
        active: false,
      };
    });

    const client = { x: 0, y: 0 };
    let dragIdx = -1;
    let hover = -1;
    let frameId = 0;
    let visible = true;
    let last = 0;

    const INTERACTIVE =
      "a,button,input,select,textarea,label,form,summary,[role='combobox'],[role='listbox'],[role='option'],[data-no-drag]";

    const hit = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.(INTERACTIVE)) return -1;
      for (let i = drifters.length - 1; i >= 0; i--) {
        const el = driftRefs.current[i];
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          return i;
        }
      }
      return -1;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      client.x = e.clientX;
      client.y = e.clientY;
      if (dragIdx >= 0) return;
      hover = hit(e);
      section.style.cursor = hover >= 0 ? "grab" : "";
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !wide.matches) return;
      const i = hit(e);
      if (i < 0 || !bodies[i].init) return;
      const b = bodies[i];
      const r = section.getBoundingClientRect();
      client.x = e.clientX;
      client.y = e.clientY;
      if (b.mode === "free") {
        // Remember the spot (and heading) it was picked up from.
        b.ox = b.x;
        b.oy = b.y;
        b.ovx = b.vx;
        b.ovy = b.vy;
      }
      b.mode = "drag";
      b.gx = e.clientX - r.left - b.x;
      b.gy = e.clientY - r.top - b.y;
      b.kvx = 0;
      b.kvy = 0;
      dragIdx = i;
      try {
        section.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      section.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
      window.getSelection()?.removeAllRanges();
      e.preventDefault();
    };
    const endDrag = () => {
      if (dragIdx < 0) return;
      bodies[dragIdx].mode = "return";
      dragIdx = -1;
      hover = -1;
      section.style.cursor = "";
      document.body.style.userSelect = "";
    };
    const onPointerLeave = () => {
      if (dragIdx >= 0) return;
      hover = -1;
      section.style.cursor = "";
    };

    const onScrollForget = () => {
      if (dragIdx >= 0) return;
      hover = -1;
      section.style.cursor = "";
    };
    window.addEventListener("scroll", onScrollForget, { passive: true });
    section.addEventListener("pointermove", onPointerMove);
    section.addEventListener("pointerdown", onPointerDown);
    section.addEventListener("pointerup", endDrag);
    section.addEventListener("pointercancel", endDrag);
    section.addEventListener("lostpointercapture", endDrag);
    section.addEventListener("pointerleave", onPointerLeave);

    const collide = (a: Body, b: Body) => {
      const ia = a.mode === "free" ? 1 / (a.w * a.h) : 0;
      const ib = b.mode === "free" ? 1 / (b.w * b.h) : 0;
      const sum = ia + ib;
      if (!sum) return;
      const ox = Math.min(a.x + a.w - INSET, b.x + b.w - INSET) - Math.max(a.x + INSET, b.x + INSET);
      const oy = Math.min(a.y + a.h - INSET, b.y + b.h - INSET) - Math.max(a.y + INSET, b.y + INSET);
      if (ox <= 0 || oy <= 0) return;

      const acx = a.x + a.w / 2;
      const acy = a.y + a.h / 2;
      const bcx = b.x + b.w / 2;
      const bcy = b.y + b.h / 2;
      let nx = 0;
      let ny = 0;
      let pen = 0;
      if (ox < oy) {
        nx = acx < bcx ? 1 : -1;
        pen = ox;
      } else {
        ny = acy < bcy ? 1 : -1;
        pen = oy;
      }

      // Push the overlap apart (lighter body moves more).
      a.x -= nx * pen * (ia / sum);
      a.y -= ny * pen * (ia / sum);
      b.x += nx * pen * (ib / sum);
      b.y += ny * pen * (ib / sum);

      // Elastic impulse along the contact normal.
      const avx = a.mode === "free" ? a.vx : a.kvx;
      const avy = a.mode === "free" ? a.vy : a.kvy;
      const bvx = b.mode === "free" ? b.vx : b.kvx;
      const bvy = b.mode === "free" ? b.vy : b.kvy;
      const rel = (bvx - avx) * nx + (bvy - avy) * ny;
      if (rel < 0) {
        const j = (-2 * rel) / sum;
        if (ia) {
          a.vx -= j * ia * nx;
          a.vy -= j * ia * ny;
        }
        if (ib) {
          b.vx += j * ib * nx;
          b.vy += j * ib * ny;
        }
        // A little spin from the hit, direction depends on which side it was struck.
        const kick = Math.min(140, -rel * 1100);
        const side = (nx ? bcy - acy : bcx - acx) >= 0 ? 1 : -1;
        if (ia) a.av -= side * kick;
        if (ib) b.av += side * kick;
      }
    };

    const frame = (now: number) => {
      frameId = 0;
      if (!visible) return;
      const dt = last ? Math.min(now - last, 50) : 16;
      last = now;

      if (wide.matches) {
        const W = section.clientWidth;
        const H = section.clientHeight;
        const p = pointer.current;
        const rect = dragIdx >= 0 ? section.getBoundingClientRect() : null;

        // 1. measure, and place each picture on its home spot the first time round
        drifters.forEach((d, i) => {
          const el = driftRefs.current[i];
          const b = bodies[i];
          if (!el) return;
          b.w = el.offsetWidth;
          b.h = el.offsetHeight;
          if (!b.init && b.w && b.h) {
            b.init = true;
            b.x = clamp((d.x / 100) * W, MX, Math.max(MX, W - b.w - MX));
            b.y = clamp((d.y / 100) * H, MY, Math.max(MY, H - b.h - MY));
          }
        });

        // 2. move every body
        bodies.forEach((b, i) => {
          if (!b.init) return;
          const minX = MX;
          const maxX = Math.max(MX, W - b.w - MX);
          const minY = MY;
          const maxY = Math.max(MY, H - b.h - MY);

          if (b.mode === "drag" && rect) {
            const tx = clamp(client.x - rect.left - b.gx, minX, maxX);
            const ty = clamp(client.y - rect.top - b.gy, minY, maxY);
            const k = 1 - Math.exp(-dt / 45);
            const nx = b.x + (tx - b.x) * k;
            const ny = b.y + (ty - b.y) * k;
            b.kvx = clamp((nx - b.x) / dt, -0.8, 0.8);
            b.kvy = clamp((ny - b.y) / dt, -0.8, 0.8);
            b.x = nx;
            b.y = ny;
          } else if (b.mode === "return") {
            const k = 1 - Math.exp(-dt / 220);
            const tx = clamp(b.ox, minX, maxX);
            const ty = clamp(b.oy, minY, maxY);
            const nx = b.x + (tx - b.x) * k;
            const ny = b.y + (ty - b.y) * k;
            b.kvx = (nx - b.x) / dt;
            b.kvy = (ny - b.y) / dt;
            b.x = nx;
            b.y = ny;
            if (Math.hypot(tx - b.x, ty - b.y) < 1.5) {
              b.x = tx;
              b.y = ty;
              b.vx = b.ovx;
              b.vy = b.ovy;
              b.kvx = 0;
              b.kvy = 0;
              b.mode = "free";
            }
          } else {
            const isHover = hover === i;
            // The cursor gives nearby pictures a gentle shove.
            if (p.on && !isHover) {
              const dx = b.x + b.w / 2 - p.x;
              const dy = b.y + b.h / 2 - p.y;
              const dist = Math.hypot(dx, dy) || 1;
              const radius = 140;
              if (dist < radius) {
                const a = Math.pow(1 - dist / radius, 2) * 0.00012;
                b.vx += (dx / dist) * a * dt;
                b.vy += (dy / dist) * a * dt;
              }
            }
            if (isHover) {
              // Slow right down under the cursor so it is easy to grab.
              const f = Math.exp(-dt / 250);
              b.vx *= f;
              b.vy *= f;
            } else {
              // Ease back to cruising speed (keeps them moving, calms any big knocks).
              let sp = Math.hypot(b.vx, b.vy);
              if (sp < 1e-5) {
                const ang = now * 0.001 + i;
                b.vx = Math.cos(ang) * b.cruise;
                b.vy = Math.sin(ang) * b.cruise;
                sp = b.cruise;
              }
              const next = sp + (b.cruise - sp) * (1 - Math.exp(-dt / 1500));
              b.vx *= next / sp;
              b.vy *= next / sp;
            }
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            // Bounce off the hero edges.
            if (b.x < minX) {
              b.x = minX;
              b.vx = Math.abs(b.vx);
            } else if (b.x > maxX) {
              b.x = maxX;
              b.vx = -Math.abs(b.vx);
            }
            if (b.y < minY) {
              b.y = minY;
              b.vy = Math.abs(b.vy);
            } else if (b.y > maxY) {
              b.y = maxY;
              b.vy = -Math.abs(b.vy);
            }
          }
        });

        // 3. bounce off each other
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < bodies.length; i++) {
            for (let j = i + 1; j < bodies.length; j++) {
              if (bodies[i].init && bodies[j].init) collide(bodies[i], bodies[j]);
            }
          }
        }

        // 4. draw
        drifters.forEach((d, i) => {
          const el = driftRefs.current[i];
          const b = bodies[i];
          if (!el || !b.init) return;
          b.x = clamp(b.x, MX, Math.max(MX, W - b.w - MX));
          b.y = clamp(b.y, MY, Math.max(MY, H - b.h - MY));

          const vx = b.mode === "free" ? b.vx : b.kvx;
          const rest = d.rotate + clamp(vx * 100, -8, 8);
          const dts = dt / 1000;
          b.av += (-60 * (b.rot - rest) - 5 * b.av) * dts; // springy wobble back to its tilt
          b.rot += b.av * dts;
          const target = b.mode === "drag" ? 1.1 : hover === i ? 1.05 : 1;
          b.scale += (target - b.scale) * 0.18;

          const baseLeft = (d.x / 100) * W;
          const baseTop = (d.y / 100) * H;
          el.style.transform = `translate3d(${(b.x - baseLeft).toFixed(1)}px, ${(b.y - baseTop).toFixed(1)}px, 0) rotate(${b.rot.toFixed(2)}deg) scale(${b.scale.toFixed(3)})`;

          // Held / returning pictures float above the headline; the rest sit behind it.
          const active = b.mode !== "free";
          if (active !== b.active) {
            b.active = active;
            el.style.zIndex = active ? "20" : "";
          }
        });
      }
      frameId = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frameId) {
        last = 0;
        frameId = requestAnimationFrame(frame);
      }
    });
    io.observe(section);
    frameId = requestAnimationFrame(frame);

    return () => {
      io.disconnect();
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScrollForget);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerdown", onPointerDown);
      section.removeEventListener("pointerup", endDrag);
      section.removeEventListener("pointercancel", endDrag);
      section.removeEventListener("lostpointercapture", endDrag);
      section.removeEventListener("pointerleave", onPointerLeave);
      section.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [drifters]);

  useEffect(() => {
    if (fadeOnScroll) return;
    const c = contentRef.current;
    if (c) {
      c.style.transform = "";
      c.style.opacity = "";
    }
  }, [fadeOnScroll]);

  useScrollFrame((y) => {
    const c = contentRef.current;
    if (!c) return;
    if (!fadeOnScroll || prefersReducedMotion() || y < 1) {
      c.style.transform = "";
      c.style.opacity = "";
      return;
    }
    if (y > 900) return;
    c.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0)`;
    c.style.opacity = clamp(1 - y / 820).toFixed(3);
  });

  return (
    <section ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={cn("relative isolate", className)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="hero-dots absolute inset-0" />
        <div className="hero-dots-spot absolute inset-0" />
        {floaters.map(({ icon: Icon, className: pos, depth, delay }, i) => (
          <div
            key={i}
            className={cn("absolute hidden xl:block", pos)}
            style={{
              transform: `translate3d(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${depth}px), 0)`,
              transition: "transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1)",
            }}
          >
            <div className="enter-pop" style={{ animationDelay: `${900 + i * 120}ms` }}>
              <div
                className="float-y flex size-14 items-center justify-center rounded-2xl bg-card text-foreground shadow-card ring-1 ring-border"
                style={{ "--float-delay": `${delay}s`, "--float-dur": `${5 + (i % 3)}s` } as CSSProperties}
              >
                <Icon className="size-6" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {drifters?.map((d, i) => (
          <div
            key={d.src}
            ref={(el) => {
              driftRefs.current[i] = el;
            }}
            className="absolute -z-10 hidden will-change-transform xl:block"
            style={{ left: `${d.x}%`, top: `${d.y}%`, transform: `rotate(${d.rotate}deg)` }}
          >
            <div className="enter-pop" style={{ animationDelay: `${1300 + i * 160}ms` }}>
              <div
                className={cn(
                  d.sizeClass,
                  d.frame === "photo" && "overflow-hidden rounded-xl bg-card shadow-pop ring-1 ring-border",
                )}
              >
                <img
                  src={d.src}
                  alt=""
                  width={d.width}
                  height={d.height}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className={cn("block w-full select-none", d.frame === "photo" ? "h-full object-cover" : "h-auto")}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div ref={contentRef}>{children}</div>
    </section>
  );
}

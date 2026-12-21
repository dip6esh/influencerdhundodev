/**
 * Collage hero: the artwork is cut into separate pieces (hand + megaphone, statue, crown, shapes,
 * halftone dots...). When the page opens they fly in from their own corners in a random order and
 * assemble into one picture. Then the small details keep breathing (crown sways, speech burst pulses).
 *
 * Once assembled the hero reacts to the visitor (mouse only, never with "reduce motion"):
 *  - depth: every piece drifts against the cursor by its own amount, like layers of paper;
 *  - looking: the statue and the binoculars bust tilt in 3D towards the cursor. Pieces that touch a
 *    screen edge tilt around that edge (the vanishing point sits on it), so no gap ever opens;
 *  - shout: clicking the megaphone makes the burst pop, the hand recoil, the bust flinch and
 *    orange sound waves ripple out.
 *
 * Progressive enhancement: with no JavaScript or with "reduce motion" the pieces simply sit in
 * their final place. No copy or fonts live here.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion, useScrollFrame } from "@/components/motion";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const IMG_W = 1790;
const IMG_H = 879;
const DIR = "/images/hero-collage";

type Anchor = "bl" | "br" | "tl" | "tr";
type Piece = {
  name: string;
  /** Position and size in the original 1790 x 879 artwork. */
  x: number;
  y: number;
  w: number;
  h: number;
  anchor: Anchor;
  /** Where it flies in from: in viewport widths / heights, plus a spin and a start scale. */
  from: { x: number; y: number; r: number; s?: number };
  /** Where it grows from when it pops (scale pieces). */
  origin?: string;
  /** How long it takes to land, ms. */
  dur: number;
  idle?: "sway" | "pulse" | "flicker" | "breathe";
  z: number;
  /** Cursor reaction at full deflection: drift in artwork px, tilt in degrees, and the pivot. */
  look: { tx: number; ty: number; rx: number; ry: number; o: string };
};

// The right-hand group (statue, crown, discs) is shifted 31 art px to the right, so the statue touches the screen edge.
// Pieces are anchored to the corner they live in, so the hand always hugs the bottom-left and the
// statue the bottom-right whatever the screen shape. Sizes scale with --collage-u (px per artwork px).
const PIECES: Piece[] = [
  { name: "crown", x: 1625, y: 282, w: 120, h: 100, anchor: "br", from: { x: 0, y: -0.7, r: -35 }, origin: "50% 100%", dur: 1200, idle: "sway", z: 4, look: { tx: -26, ty: -22, rx: 0, ry: 0, o: "50% 100%" } },
  { name: "burst", x: 328, y: 462, w: 75, h: 108, anchor: "bl", from: { x: -0.03, y: 0.02, r: -15, s: 0.05 }, origin: "0% 100%", dur: 700, idle: "pulse", z: 4, look: { tx: -20, ty: -16, rx: 0, ry: 0, o: "0% 100%" } },
  { name: "discL", x: -340, y: 649, w: 635, h: 636, anchor: "bl", from: { x: -0.25, y: 0.35, r: -70, s: 0.15 }, origin: "50% 50%", dur: 1200, z: 2, look: { tx: -8, ty: -6, rx: 0, ry: 0, o: "50% 50%" } },
  // (30 art px of extra paper to the left and below, off screen, so it can drift without showing a gap.)
  // Torn paper strip (black paper, ragged white edge) between the disc and the hand: the mirror of the one under the statue. Same z as the disc but later in the list, so it covers the lower disc; the hand (z 3) stays on top.
  { name: "torn", x: -40, y: 729, w: 740, h: 180, anchor: "bl", from: { x: -0.5, y: 0.3, r: 5 }, origin: "0% 100%", dur: 1300, z: 2, look: { tx: -12, ty: -6, rx: 0, ry: 0, o: "0% 100%" } },
  { name: "discR", x: 1332, y: 691, w: 324, h: 323, anchor: "br", from: { x: 0.1, y: 0.4, r: 80, s: 0.15 }, origin: "50% 50%", dur: 1100, z: 2, look: { tx: -10, ty: -7, rx: 0, ry: 0, o: "50% 50%" } },
  { name: "discR2", x: 1652, y: 639, w: 322, h: 322, anchor: "br", from: { x: 0.3, y: 0.15, r: -80, s: 0.15 }, origin: "50% 50%", dur: 1100, z: 2, look: { tx: -14, ty: -9, rx: 0, ry: 0, o: "50% 50%" } },
  { name: "hand", x: 0, y: 505, w: 356, h: 374, anchor: "bl", from: { x: -0.45, y: 0.32, r: -28 }, dur: 1250, z: 3, look: { tx: 0, ty: 0, rx: -3, ry: -5, o: "0% 100%" } },
  // Binoculars bust: hugs the left screen edge near the top. Shown at 85% of the original 288 x 467 art, plus its white cut-out outline, so it sits 5 px past the edge.
  { name: "binoculars", x: -5, y: 90, w: 255, h: 407, anchor: "tl", from: { x: -0.4, y: -0.3, r: -18 }, origin: "0% 30%", dur: 1300, z: 3, look: { tx: 0, ty: 10, rx: 5, ry: -6, o: "0% 55%" } },
  { name: "statue", x: 1123, y: 379, w: 698, h: 500, anchor: "br", from: { x: 0.45, y: 0.5, r: 14 }, dur: 1400, z: 3, look: { tx: 0, ty: 0, rx: -4, ry: 7, o: "100% 100%" } },
];

function place(p: Piece): CSSProperties {
  const u = "var(--collage-u)";
  const bottom = IMG_H - (p.y + p.h);
  const right = IMG_W - (p.x + p.w);
  const s: CSSProperties = { width: `calc(${p.w} * ${u})`, height: `calc(${p.h} * ${u})`, zIndex: p.z };
  if (p.anchor === "bl") Object.assign(s, { left: `calc(${p.x} * ${u})`, bottom: `calc(${bottom} * ${u})` });
  if (p.anchor === "br") Object.assign(s, { right: `calc(${right} * ${u})`, bottom: `calc(${bottom} * ${u})` });
  if (p.anchor === "tl") Object.assign(s, { left: `calc(${p.x} * ${u})`, top: `calc(${p.y} * ${u})` });
  if (p.anchor === "tr") Object.assign(s, { right: `calc(${right} * ${u})`, top: `calc(${p.y} * ${u})` });
  return s;
}

function lookStyle(p: Piece): CSSProperties {
  const l = p.look;
  const u = "var(--collage-u)";
  return {
    transformOrigin: l.o,
    transform: `translate3d(calc(var(--mx) * ${l.tx} * ${u}), calc(var(--my) * ${l.ty} * ${u}), 0) perspective(1100px) rotateX(calc(var(--my) * ${l.rx}deg)) rotateY(calc(var(--mx) * ${l.ry}deg))`,
  };
}

/** Where sound comes out of the megaphone, in artwork px. */
const MOUTH = { x: 308, y: 596 };
/** The megaphone as a share of the hand piece's box: the right 73% of its width, the top 52% of its height. */
const MEGA = { x0: 0.27, y1: 0.52 };
const HAND = PIECES.findIndex((p) => p.name === "hand");
const interactive = (t: EventTarget | null) =>
  t instanceof Element && !!t.closest('a,button,input,select,textarea,label,form,[role="button"],[role="option"],[data-cursor="hot"]');

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Phase = "idle" | "armed" | "live";

export function CollageHero({ className, children }: { className?: string; children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const exitRefs = useRef<(HTMLDivElement | null)[]>([]);
  const outerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<Record<string, HTMLImageElement | null>>({});
  const [waves, setWaves] = useState(0);
  // Starts "armed" (pieces hidden) on the server AND on the first client render, so the finished
  // picture never flashes before the animation. Without JavaScript, or with reduced motion, CSS /
  // the effect below shows the pieces in place instead.
  const [phase, setPhase] = useState<Phase>("armed");
  const [delays, setDelays] = useState<Record<string, number>>({});

  useIsoLayoutEffect(() => {
    if (prefersReducedMotion()) {
      setPhase("idle");
      return;
    }
    const order = shuffled(PIECES.map((p) => p.name));
    const d: Record<string, number> = {};
    order.forEach((name, i) => {
      d[name] = 150 + i * 230 + Math.random() * 120;
    });
    setDelays(d);

    // Wait until every piece is downloaded and decoded, so none pops in half-loaded mid-flight.
    // A slow connection never blocks the page for long: after 2.5 s it starts anyway.
    let cancelled = false;
    let raf = 0;
    const go = () => {
      if (cancelled) return;
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          if (!cancelled) setPhase("live");
        });
      });
    };
    const loads = PIECES.map((p) => {
      const img = new Image();
      img.src = `${DIR}/${p.name}.webp`;
      return img.decode().catch(() => undefined);
    });
    const timeout = new Promise<void>((r) => setTimeout(r, 2500));
    Promise.race([Promise.all(loads).then(() => undefined), timeout]).then(go);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, []);

  // Cursor reactions. Everything listens on the window, so nothing sits over the page and blocks it.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion()) return;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const clamp = (n: number) => Math.min(1, Math.max(-1, n));

    // Depth + looking: --mx / --my (-1..1) follow the cursor with a soft ease; every piece reads them.
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    const apply = () => {
      el.style.setProperty("--mx", cx.toFixed(4));
      el.style.setProperty("--my", cy.toFixed(4));
    };
    const tick = () => {
      cx += (tx - cx) * 0.085;
      cy += (ty - cy) * 0.085;
      if (Math.abs(tx - cx) < 0.001 && Math.abs(ty - cy) < 0.001) {
        cx = tx;
        cy = ty;
        apply();
        raf = 0;
        return;
      }
      apply();
      raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // The megaphone: its box on screen, once the hand has landed and while the hero is on screen.
    const megaphone = () => {
      const hand = outerRefs.current[HAND];
      if (!hand || el.dataset["collage"] !== "live" || window.scrollY > window.innerHeight * 0.35) return null;
      const r = hand.getBoundingClientRect();
      return { r, u: r.width / 356 };
    };
    const overMegaphone = (e: PointerEvent) => {
      const m = megaphone();
      if (!m) return null;
      const { r } = m;
      const inside = e.clientX >= r.left + r.width * MEGA.x0 && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.top + r.height * MEGA.y1;
      return inside && !interactive(e.target) ? m : null;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = clamp((e.clientX / window.innerWidth) * 2 - 1);
      ty = clamp((e.clientY / window.innerHeight) * 2 - 1);
      kick();
      el.style.cursor = overMegaphone(e) ? "pointer" : "";
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };

    let lastShout = 0;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const m = overMegaphone(e);
      if (!m) return;
      const now = performance.now();
      if (now - lastShout < 400) return;
      lastShout = now;
      const u = m.u;
      setWaves((n) => n + 1);
      const ease = "cubic-bezier(0.2, 0.9, 0.3, 1.15)";
      // The hand kicks back (down and to the left, tipping a touch) and settles. Pivot is the
      // bottom-left corner, which keeps the arm glued to the screen corner.
      imgRefs.current["hand"]?.animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", transformOrigin: "0% 100%" },
          { transform: `translate(${-9 * u}px, ${8 * u}px) rotate(2deg)`, transformOrigin: "0% 100%", offset: 0.22 },
          { transform: `translate(${3 * u}px, ${-2 * u}px) rotate(-0.6deg)`, transformOrigin: "0% 100%", offset: 0.55 },
          { transform: "translate(0, 0) rotate(0deg)", transformOrigin: "0% 100%" },
        ],
        { duration: 680, easing: ease },
      );
      // The speech burst pops.
      imgRefs.current["burst"]?.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.9) rotate(-6deg)", offset: 0.25 },
          { transform: "scale(0.9)", offset: 0.5 },
          { transform: "scale(1.15)", offset: 0.75 },
          { transform: "scale(1)" },
        ],
        { duration: 720, easing: "ease-out" },
      );
      // The bust is startled and leans in (scales about its left edge, so it never lifts off it).
      imgRefs.current["binoculars"]?.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.07)", offset: 0.25 }, { transform: "scale(0.985)", offset: 0.6 }, { transform: "scale(1)" }],
        { duration: 640, easing: ease },
      );
    };

    if (mouse) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      cancelAnimationFrame(raf);
      el.style.cursor = "";
    };
  }, []);

  useScrollFrame((y, vh) => {
    // Exit: scrolling down sends every piece back out the way it came in, a few at a time, so the
    // next section takes over the screen. Scrolling up runs the same thing backwards.
    // (vh is the steady viewport height from useScrollFrame, so the browser's toolbars sliding in
    // and out cannot make the pieces jump.)
    const p = prefersReducedMotion() ? 0 : Math.min(1, Math.max(0, y / (vh * 0.85)));
    PIECES.forEach((piece, i) => {
      const el = exitRefs.current[i];
      if (!el) return;
      if (p <= 0) {
        el.style.transform = "";
        el.style.opacity = "";
        return;
      }
      const start = ((i * 3) % 7) * 0.05; // fixed, uneven order: some leave early, some late
      const t = Math.min(1, Math.max(0, (p - start) / 0.6));
      const e = t * t; // slow start, quick finish
      const f = piece.from;
      const sc = 1 + ((f.s ?? 1) - 1) * e;
      el.style.transform = `translate3d(${(f.x * 100 * e).toFixed(2)}vw, ${(f.y * 100 * e).toFixed(2)}vh, 0) rotate(${(f.r * e).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      el.style.opacity = String(Math.max(0, 1 - e * 1.1).toFixed(3));
    });

    const c = contentRef.current;
    if (!c) return;
    if (prefersReducedMotion() || y < 1) {
      c.style.transform = "";
      c.style.opacity = "";
      return;
    }
    if (y > 900) return;
    c.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0)`;
    c.style.opacity = String(Math.min(1, Math.max(0, 1 - y / 820)).toFixed(3));
  });

  return (
    <section
      ref={sectionRef}
      data-collage={phase}
      className={cn("collage-hero relative isolate overflow-hidden bg-[#121212]", className)}
      style={{ "--collage-u": "min(calc(100vw / 1790), calc(100svh / 836))" } as CSSProperties}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <img
          src={`${DIR}/bg.webp`}
          alt=""
          width={IMG_W}
          height={IMG_H}
          fetchPriority="high"
          decoding="async"
          draggable={false}
          className="collage-bg size-full object-cover will-change-transform"
          style={{ transform: "translate3d(calc(var(--mx) * -1.2%), calc(var(--my) * -1.2%), 0) scale(1.05)" }}
        />
        {PIECES.map((p, i) => {
          const f = p.from;
          return (
            <div
              key={p.name}
              ref={(el) => {
                outerRefs.current[i] = el;
              }}
              className="collage-piece absolute"
              style={
                {
                  ...place(p),
                  "--fx": `${f.x * 100}vw`,
                  "--fy": `${f.y * 100}vh`,
                  "--fr": `${f.r}deg`,
                  "--fs": f.s ?? 1,
                  "--dur": `${p.dur}ms`,
                  "--delay": `${delays[p.name] ?? 0}ms`,
                  transformOrigin: p.origin ?? "50% 50%",
                } as CSSProperties
              }
            >
              <div
                ref={(el) => {
                  exitRefs.current[i] = el;
                }}
                className="size-full will-change-transform"
                style={{ transformOrigin: p.origin ?? "50% 50%" }}
              >
                <div className="collage-look size-full" style={lookStyle(p)}>
                  <img
                    ref={(el) => {
                      imgRefs.current[p.name] = el;
                    }}
                    src={`${DIR}/${p.name}.webp`}
                    alt=""
                    width={p.w}
                    height={p.h}
                    decoding="async"
                    draggable={false}
                    className={cn("block size-full select-none", p.idle && `collage-idle-${p.idle}`)}
                    style={{ transformOrigin: p.origin ?? "50% 50%" }}
                  />
                </div>
              </div>
            </div>
          );
        })}
        {/* Sound waves from the megaphone: remounted on every shout so they replay */}
        {waves > 0 && (
          <div
            key={waves}
            className="pointer-events-none absolute"
            style={{ left: `calc(${MOUTH.x} * var(--collage-u))`, bottom: `calc(${IMG_H - MOUTH.y} * var(--collage-u))`, zIndex: 1 }}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className="collage-wave" style={{ animationDelay: `${i * 130}ms` }} />
            ))}
          </div>
        )}
        {/* Soft shade behind the copy so the headline stays easy to read over the art */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_45%,rgba(18,18,18,0.55),transparent_75%)]" />
      </div>
      <div ref={contentRef}>{children}</div>
    </section>
  );
}

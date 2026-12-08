import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { DropdownSelect } from "@/components/ui-kit";
import {
  CountUp,
  HeroStage,
  Magnetic,
  Reveal,
  ScrubRise,
  ScrubWords,
  SplitWords,
  Tilt,
  prefersReducedMotion,
  useInView,
  useScrollFrame,
  type Drifter,
  type Floater,
  useScrollVars,
} from "@/components/motion";
import { useAppState } from "@/lib/app-state";
import {
  CATEGORIES,
  CITIES,
  EMPTY_FILTERS,
  filterCreators,
} from "@/lib/directory-data";
import { cn } from "@/lib/utils";
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  Camera,
  Clapperboard,
  Dumbbell,
  MapPin,
  MessageCircle,
  Plane,
  Plus,
  Search,
  Shirt,
  Smartphone,
  Store,
  Sparkles,
  Tag,
  UtensilsCrossed,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Influencer Dhundo — Where Businesses Find Relevant Creators with 0% Commission" },
      {
        name: "description",
        content:
          "Influencer Dhundo connects local businesses directly with Instagram creators. 0% commission, direct WhatsApp contact. Find the best creators for your business today.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Influencer Dhundo — Where Businesses Find Relevant Creators" },
      {
        property: "og:description",
        content:
          "Discover creators around your business. Connect directly with 0% commission. No agency, no middlemen.",
      },
      { property: "og:image", content: "https://www.influencerdhundo.com/logo.png" },
      { property: "og:url", content: "https://www.influencerdhundo.com/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Influencer Dhundo — Where Businesses Find Relevant Creators" },
      {
        name: "twitter:description",
        content:
          "Discover creators around your business. Connect directly with 0% commission. No agency, no middlemen.",
      },
      { name: "twitter:image", content: "https://www.influencerdhundo.com/logo.png" },
    ],
    links: [
      { rel: "canonical", href: "https://www.influencerdhundo.com/" },
    ],
  }),
  component: Landing,
});

const FAQ_ITEMS = [
  {
    q: "How does Influencer Dhundo help local businesses find relevant creators?",
    a: "Influencer Dhundo is India's direct local influencer discovery platform. Businesses can search and filter local Instagram creators by city, locality, niche category (Food, Fashion, Fitness, Tech, etc.), audience size, turnaround time, and budget without having to hire expensive agencies.",
  },
  {
    q: "Why is Influencer Dhundo 0% commission?",
    a: "Traditional agencies often take a cut of every brand deal. Influencer Dhundo operates on zero commission: businesses connect directly with creators via WhatsApp and phone, negotiate their own terms, and keep 100% of the collaboration value between the brand and creator.",
  },
  {
    q: "How do businesses get direct WhatsApp and contact access with creators?",
    a: "Businesses just create a free account to instantly see direct WhatsApp, phone numbers and email IDs for active creators on our platform, enabling fast communication, product gifting, and rapid campaign execution.",
  },
  {
    q: "Can nano and micro-influencers join Influencer Dhundo?",
    a: "Yes! Influencer Dhundo is built specifically to champion nano-creators (1K–10K) and micro-creators (10K–100K) who have strong local audience engagement. Creators can easily register, showcase sample reels/posts, list starting prices, and receive direct brand collaboration inquiries.",
  },
  {
    q: "Which cities across India are supported?",
    a: "We support creators and businesses across major Indian commercial hubs including Surat, Mumbai, Ahmedabad, Delhi NCR, Bangalore, Pune, Hyderabad, Jaipur, Kolkata, Indore, Lucknow, Chandigarh, and 60+ tier-1 and tier-2 cities.",
  },
  {
    q: "How does the Creator Referral Program work?",
    a: "When an active creator invites fellow creators using their unique referral link, the invited creator receives a 3-day free trial. Once the referred creator upgrades to any paid plan, the referring creator automatically receives +7 bonus subscription days added to their plan.",
  },
];

const POPULAR_CITIES = [
  "Surat",
  "Mumbai",
  "Ahmedabad",
  "Delhi",
  "Bangalore",
  "Pune",
  "Jaipur",
  "Hyderabad",
  "Indore",
  "Lucknow",
  "Chandigarh",
  "Kolkata",
].filter((c) => (CITIES as readonly string[]).includes(c));

const POPULAR_CATEGORIES = [
  "Food",
  "Fashion",
  "Beauty",
  "Fitness",
  "Lifestyle",
  "Travel",
  "Technology",
  "Entertainment",
].filter((c) => (CATEGORIES as readonly string[]).includes(c));

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Food: UtensilsCrossed,
  Fashion: Shirt,
  Beauty: Sparkles,
  Fitness: Dumbbell,
  Lifestyle: Tag,
  Travel: Plane,
  Technology: Smartphone,
  Entertainment: Clapperboard,
};

// Floating pictures are switched off. Flip to true to bring them back.
const HERO_USE_IMAGES = false;

const HERO_FLOATERS: Floater[] = [
  { icon: Camera, className: "left-[5%] top-[22%]", depth: 26, delay: 0 },
  { icon: MapPin, className: "left-[2.5%] top-[46%]", depth: -16, delay: 1.2 },
  { icon: Shirt, className: "left-[11%] top-[66%]", depth: 20, delay: 0.6 },
  { icon: Store, className: "right-[6%] top-[20%]", depth: -24, delay: 0.9 },
  { icon: Clapperboard, className: "right-[2.5%] top-[44%]", depth: 18, delay: 0.3 },
  { icon: UtensilsCrossed, className: "right-[11%] top-[64%]", depth: -20, delay: 1.5 },
];

// Small pictures that wander across the whole hero. Hover to nudge them, drag to move them;
// on release they glide back to where they were picked up and keep wandering.
const HERO_DRIFTERS: Drifter[] = [
  {
    src: "/images/hero/hero-1-creator.webp",
    width: 560,
    height: 700,
    frame: "photo",
    sizeClass: "w-[4.5rem] 2xl:w-24",
    rotate: -6,
    x: 9,
    y: 38,
  },
  {
    src: "/images/hero/hero-3-profile.webp",
    width: 640,
    height: 1033,
    frame: "card",
    sizeClass: "w-[5.5rem] 2xl:w-28",
    rotate: 5,
    x: 85,
    y: 74,
  },
  {
    src: "/images/hero/hero-2-business.webp",
    width: 560,
    height: 700,
    frame: "photo",
    sizeClass: "w-[4.5rem] 2xl:w-24",
    rotate: 6,
    x: 88,
    y: 34,
  },
  {
    src: "/images/hero/hero-4-chat.webp",
    width: 640,
    height: 777,
    frame: "card",
    sizeClass: "w-24 2xl:w-32",
    rotate: -5,
    x: 5,
    y: 70,
  },
];

const QUOTE_WORDS = [
  { text: "We" },
  { text: "don't" },
  { text: "decide" },
  { text: "who" },
  { text: "should" },
  { text: "work" },
  { text: "together", dot: true },
  { text: "You" },
  { text: "do", dot: true },
];

/* ---------- Story visuals (all illustrative; no real creators) ---------- */

/* ------------------------------------------------------------------ */
/* The masterstroke: "No agency. No commission. No middlemen."          */
/* ------------------------------------------------------------------ */

const STATEMENT_LINES = ["No agency.", "No commission.", "No middlemen."];
const STATEMENT_CLOSER = "Keep 100% of the deal.";
// Scroll the statement plays over, in viewport heights.
const STATEMENT_SCROLL_VH = 300;
// The story, in order, over the pinned scroll (0..1):
//   1. the three lines come in one after another, each leaving before the next arrives
//   2. the closing line lands and stays, with a pause so it can be read
//   3. the words lift to make room, the two hands travel in and clasp
//   4. the shake plays out, then the final frame holds before the page moves on
// One beat per line: [in start, in end, out start, out end].
const LINE_BEATS: [number, number, number, number][] = [
  [0.021, 0.077, 0.119, 0.175],
  [0.161, 0.217, 0.259, 0.315],
  [0.301, 0.357, 0.399, 0.455],
];
const CLOSER_IN: [number, number] = [0.448, 0.56];
// Motion blur (px) a line carries at the start of its move; it sharpens as it settles.
const LINE_BLUR_PX = 5;
const CLOSER_BLUR_PX = 3;
// The words rise to the top to clear space for the hands.
const LIFT: [number, number] = [0.6, 0.68];
// The handshake is a short frame sequence (public/images/handshake): "d" for desktop, "m" for
// phones (smaller, so low-end phones are not asked to hold large pictures in memory).
const HS_FRAMES = 48;
// Frame where the two hands are fully clasped; the frames after it are the shake.
const HS_CONTACT = 27;
// The hands travel in from the edges and clasp, then shake.
const HS_MEET: [number, number] = [0.64, 0.8];
const HS_SHAKE: [number, number] = [0.8, 0.92];
const hsSrc = (set: "d" | "m", i: number) =>
  `/images/handshake/${set}/hs-${String(i).padStart(3, "0")}.webp`;
// As big as "No commission." (the longest line) can be while still fitting inside the page
// container on every screen, from small phones to wide desktops.
const STATEMENT_TEXT = "text-[clamp(2.25rem,12vw,11.75rem)] leading-[0.95] tracking-[-0.02em]";
const CLOSER_TEXT = "text-[clamp(2rem,5.6vw,5rem)] leading-[1.05] tracking-[-0.02em]";

function StatementLine({ text }: { text: string }) {
  return (
    <>
      {text.slice(0, -1)}
      <span className="text-primary">.</span>
    </>
  );
}

/** "Keep 100% of the deal." with the 100% picked out. The words are exactly the same. */
function Closer() {
  const [head, tail] = STATEMENT_CLOSER.split("100%");
  return (
    <>
      {head}
      <span className="text-primary">100%</span>
      {tail}
    </>
  );
}

/**
 * Pinned, full-screen statement. The three lines come in one after another as you scroll and
 * each one leaves before the next arrives; when the last has gone, "Keep 100% of the deal."
 * lands and stays. Reading it, you keep scrolling: the words lift, the two
 * hands come in from the edges, clasp and shake, and the page carries on. Reduced-motion users get
 * the same words and the finished handshake, standing still.
 */
function Masterstroke() {
  const outer = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const lineEls = useRef<(HTMLSpanElement | null)[]>([]);
  const closerEl = useRef<HTMLDivElement>(null);
  const canvasEl = useRef<HTMLCanvasElement>(null);
  const frames = useRef<(HTMLImageElement | null)[]>([]);
  const want = useRef(0); // the frame the scroll is asking for
  const shown = useRef(-1); // the frame on the canvas now
  const loading = useRef(false);
  const pRef = useRef(0);
  // The stage is a full screen tall. The empty space above the words is pulled back with a
  // negative margin so the gap to the hero matches every other section. The space below belongs
  // to the handshake, so nothing is pulled up there and the hands never reach the next section.
  const [blank, setBlank] = useState(0);

  const measure = () => {
    const st = stage.current;
    const c = content.current;
    if (!st || !c) return;
    setBlank(Math.max(0, Math.round((st.offsetHeight - c.offsetHeight) / 2)));
  };

  // Paints the wanted frame, or the closest one that has already arrived while the rest load.
  const drawFrame = () => {
    const cv = canvasEl.current;
    if (!cv) return;
    const ready = (f: HTMLImageElement | null | undefined) => (f && f.complete && f.naturalWidth ? f : null);
    let i = want.current;
    let img = ready(frames.current[i]);
    for (let k = i - 1; !img && k >= 0; k--) {
      img = ready(frames.current[k]);
      if (img) i = k;
    }
    for (let k = want.current + 1; !img && k < HS_FRAMES; k++) {
      img = ready(frames.current[k]);
      if (img) i = k;
    }
    if (!img || shown.current === i) return;
    if (cv.width !== img.naturalWidth || cv.height !== img.naturalHeight) {
      cv.width = img.naturalWidth;
      cv.height = img.naturalHeight;
    }
    const ctx = cv.getContext("2d");
    ctx?.clearRect(0, 0, cv.width, cv.height);
    ctx?.drawImage(img, 0, 0);
    shown.current = i;
  };

  // Starts fetching the frames shortly before the section comes into view.
  const loadFrames = () => {
    if (loading.current || typeof window === "undefined") return;
    loading.current = true;
    const set = window.matchMedia("(max-width: 767px)").matches ? "m" : "d";
    for (let i = 0; i < HS_FRAMES; i++) {
      const img = new Image();
      img.decoding = "async";
      img.onload = drawFrame;
      img.src = hsSrc(set, i);
      frames.current[i] = img;
    }
  };

  const render = () => {
    const p = pRef.current;
    LINE_BEATS.forEach(([inA, inB, outA, outB], i) => {
      const el = lineEls.current[i];
      if (!el) return;
      const r = ease(phase(p, inA, inB));
      const x = ease(phase(p, outA, outB));
      const y = (1 - r) * 110 - x * 110;
      const rot = (1 - r) * 5 - x * 4;
      el.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0) rotate(${rot.toFixed(2)}deg)`;
      el.style.opacity = (r * (1 - x)).toFixed(3);
      // Blur follows how far the line still has to travel: soft while it moves, sharp at rest.
      // No filter at all once it is still, so a resting line costs nothing.
      const blur = ((1 - r) + x) * LINE_BLUR_PX;
      el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "none";
    });
    const closer = closerEl.current;
    if (closer) {
      const f = ease(phase(p, CLOSER_IN[0], CLOSER_IN[1]));
      // Same move as the three lines: rises from below with a slight tilt while it fades in.
      closer.style.opacity = f.toFixed(3);
      closer.style.transform = `translate3d(0, ${((1 - f) * 110).toFixed(2)}%, 0) rotate(${((1 - f) * 5).toFixed(2)}deg)`;
      const cb = (1 - f) * CLOSER_BLUR_PX;
      closer.style.filter = cb > 0.15 ? `blur(${cb.toFixed(2)}px)` : "none";
    }
    const k =
      p <= HS_MEET[1]
        ? phase(p, HS_MEET[0], HS_MEET[1]) * HS_CONTACT
        : HS_CONTACT + phase(p, HS_SHAKE[0], HS_SHAKE[1]) * (HS_FRAMES - 1 - HS_CONTACT);
    stage.current?.style.setProperty("--hs", (k / (HS_FRAMES - 1)).toFixed(3));
    stage.current?.style.setProperty("--lift", ease(phase(p, LIFT[0], LIFT[1])).toFixed(3));
    want.current = Math.round(k);
    drawFrame();
  };

  useScrollFrame(() => {
    const el = outer.current;
    const st = stage.current;
    if (!el || !st || prefersReducedMotion()) return;
    const total = Math.max(1, el.offsetHeight - st.offsetHeight);
    pRef.current = clamp01(-el.getBoundingClientRect().top / total);
    render();
  });

  useEffect(() => {
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    if (stage.current) ro.observe(stage.current);
    if (content.current) ro.observe(content.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = outer.current;
    if (!el || prefersReducedMotion()) return;
    if (typeof IntersectionObserver === "undefined") {
      loadFrames();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadFrames();
          io.disconnect();
        }
      },
      { rootMargin: "1600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div
        ref={outer}
        // Pulled up over the bottom of the hero, so it must never catch clicks: nothing in this
        // section is clickable, and the hero's search bar sits underneath it.
        className="pointer-events-none relative motion-reduce:hidden"
        style={{ marginTop: -blank }}
      >
        <div ref={stage} className="pointer-events-none sticky top-0 flex h-svh items-center overflow-x-clip">
          {/* The handshake: played by scroll, below the words. Wide screens: the picture is exactly
              as wide as the screen so the arms start at its edges, and the hands sit just above the
              bottom of the stage. Tall screens: wider than the screen so the arms still run off
              both sides. The frames are transparent cut-outs, so there is no box around the hands. */}
          <canvas
            ref={canvasEl}
            width={1280}
            height={527}
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 h-auto w-[200%] max-w-none -translate-x-1/2 md:w-[130%] md:landscape:top-auto md:landscape:bottom-[calc(3svh-3.3vw)] md:landscape:w-full"
            style={{ aspectRatio: "1280 / 527" }}
          />
          <div ref={content} className="page-container relative z-10 grid text-center [transform:translateY(calc(var(--lift,0)_*_-10svh))] md:landscape:[transform:translateY(calc(var(--lift,0)_*_-22svh))]">
            {/* The lines and the closing line share one spot: each takes it in turn */}
            <h2 className={cn("col-start-1 row-start-1 grid items-center font-display font-semibold", STATEMENT_TEXT)}>
              {STATEMENT_LINES.map((line, i) => (
                <span key={line} className="col-start-1 row-start-1 block py-[0.08em]">
                  <span
                    ref={(el) => {
                      lineEls.current[i] = el;
                    }}
                    className="block origin-bottom-left will-change-transform"
                    style={{ opacity: 0, transform: "translate3d(0, 110%, 0)" }}
                  >
                    <StatementLine text={line} />
                  </span>
                </span>
              ))}
            </h2>
            {/* Full-width holder, like the lines above, so it rises and tilts the same way */}
            <div
              ref={closerEl}
              className="col-start-1 row-start-1 origin-bottom-left self-center will-change-transform"
              style={{ opacity: 0, transform: "translate3d(0, 110%, 0)" }}
            >
              <p
                className={cn(
                  "mx-auto max-w-[19ch] font-display font-semibold text-balance md:max-w-[26ch]",
                  CLOSER_TEXT,
                )}
              >
                <Closer />
              </p>
            </div>
          </div>
        </div>
        <div aria-hidden="true" style={{ height: `${STATEMENT_SCROLL_VH}vh` }} />
      </div>

      <div className="page-container hidden overflow-x-clip py-24 text-center motion-reduce:block md:py-40">
        <h2 className={cn("font-display font-semibold", STATEMENT_TEXT)}>
          {STATEMENT_LINES.map((line) => (
            <span key={line} className="block py-[0.04em]">
              <StatementLine text={line} />
            </span>
          ))}
        </h2>
        <p className="mx-auto mt-8 max-w-[34ch] text-lg text-muted-foreground md:mt-10 md:text-2xl">
          {STATEMENT_CLOSER}
        </p>
        <div className="relative left-1/2 mt-10 w-screen -translate-x-1/2">
          <img
            src={hsSrc("d", HS_FRAMES - 1)}
            alt=""
            aria-hidden="true"
            width={1280}
            height={527}
            loading="lazy"
            className="w-full"
          />
        </div>
      </div>
    </>
  );
}

/**
 * Every section title on the home page goes through this: same size, same alignment,
 * same gap to the content below. Space between sections is set once, on the page.
 */
function SectionHeader({ title, className }: { title: string; className?: string }) {
  return (
    <h2
      className={cn(
        "mx-auto mb-12 max-w-[20ch] text-center font-display text-4xl leading-[1.05] font-semibold text-balance md:mb-16 md:text-6xl",
        className,
      )}
    >
      <SplitWords text={title} trigger="view" />
    </h2>
  );
}

/* ------------------------------------------------------------------ */
/* How it works: one big dark stage, played by scroll                  */
/* ------------------------------------------------------------------ */

type Css = React.CSSProperties;

// Every card gets a progress value --t (0..1) from the scroll. Pieces inside the card read it in
// plain CSS, so each one appears at its own moment. Without JS (or with reduced motion) --t is 1
// and the card simply shows its finished state.
const ramp = (a: number, b: number) => `clamp(0, calc((var(--t, 1) - ${a}) / ${b - a}), 1)`;
const soft = (a: number, b: number) => {
  const r = ramp(a, b);
  return `calc(1 - (1 - ${r}) * (1 - ${r}))`;
};
const rise = (a: number, b: number, px = 20): Css => ({
  opacity: soft(a, b),
  transform: `translate3d(0, calc((1 - ${soft(a, b)}) * ${px}px), 0)`,
});
const popIn = (a: number, b: number): Css => ({
  opacity: soft(a, Math.min(b, a + 0.06)),
  transform: `scale(calc(0.3 + 0.7 * ${soft(a, b)}))`,
});

function Floaty({
  icon: Icon,
  className,
  at,
  delay = 0,
}: {
  icon: LucideIcon;
  className: string;
  at: number;
  delay?: number;
}) {
  return (
    <span className={cn("absolute z-10", className)} style={popIn(at, at + 0.14)} aria-hidden="true">
      <span
        className="float-y flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-pop sm:size-14"
        style={{ "--float-delay": `${delay}s`, "--float-dur": "5s" } as Css}
      >
        <Icon className="size-5 sm:size-6" />
      </span>
    </span>
  );
}

function MockCard({
  left,
  right,
  floaters,
  children,
}: {
  left: string;
  right: string;
  floaters?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Tilt max={9}>
      <div
        className="relative rounded-[1.75rem] bg-card p-6 text-card-foreground shadow-[0_28px_70px_-30px_oklch(0.45_0.09_52/0.4)] ring-1 ring-border sm:p-9"
        aria-hidden="true"
      >
        {floaters}
        <div className="flex items-center justify-between text-sm text-muted-foreground sm:text-base">
          <span>{left}</span>
          <span>{right}</span>
        </div>
        <div className="mt-6 sm:mt-8">{children}</div>
      </div>
    </Tilt>
  );
}

function FindMock() {
  const rows = [
    { icon: MapPin, label: "City", text: "Surat" },
    { icon: Tag, label: "Category", text: "Food" },
    { icon: Users, label: "Followers", text: "5K to 50K" },
  ];
  const press = `calc(${ramp(0.84, 0.89)} - ${ramp(0.89, 0.95)})`;
  return (
    <MockCard
      left="New search"
      right="Example"
      floaters={
        <>
          <Floaty icon={MapPin} className="-top-6 -right-3 sm:-right-7" at={0.1} />
          <Floaty icon={Users} className="-bottom-6 -left-3 sm:-left-7" at={0.5} delay={1.2} />
        </>
      }
    >
      <div className="space-y-3.5">
        {rows.map(({ icon: Icon, label, text }, k) => {
          const a = 0.04 + k * 0.17;
          return (
            <div
              key={label}
              className="flex items-center gap-3 rounded-full bg-background px-5 py-4 ring-1 ring-border sm:px-6 sm:py-[1.15rem]"
              style={rise(a, a + 0.12, 26)}
            >
              <Icon className="size-5 text-muted-foreground" />
              <span className="text-base text-muted-foreground">{label}</span>
              <span
                className="ml-auto inline-block font-display text-xl font-semibold sm:text-2xl"
                style={{ clipPath: `inset(0 calc((1 - ${ramp(a + 0.09, a + 0.22)}) * 100%) 0 0)` }}
              >
                {text}
              </span>
            </div>
          );
        })}
      </div>
      <div
        className="relative mt-6 flex items-center justify-center gap-2 overflow-hidden rounded-full bg-primary py-4 text-lg font-semibold text-primary-foreground sm:mt-7 sm:py-[1.15rem]"
        style={{
          opacity: soft(0.6, 0.72),
          transform: `translate3d(0, calc((1 - ${soft(0.6, 0.72)}) * 24px), 0) scale(calc(1 - 0.05 * ${press}))`,
        }}
      >
        <Search className="size-5" />
        Search creators
        <span
          className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-[20deg] bg-gradient-to-r from-transparent via-white/55 to-transparent"
          style={{ left: `calc(-35% + ${ramp(0.86, 1)} * 175%)` }}
        />
      </div>
    </MockCard>
  );
}

function CheckMock() {
  const thumbs = ["bg-saffrontint", "bg-secondary", "bg-foreground/[0.06]"];
  return (
    <MockCard
      left="Creator profile"
      right="Example"
      floaters={
        <>
          <Floaty icon={Camera} className="-top-6 -left-3 sm:-left-7" at={0.08} delay={0.4} />
          <Floaty icon={BadgeCheck} className="-right-3 -bottom-6 sm:-right-7" at={0.55} delay={1.6} />
        </>
      }
    >
      <div className="flex items-center gap-4 sm:gap-5">
        <span className="relative shrink-0" style={popIn(0, 0.14)}>
          <span className="flex size-[4.5rem] items-center justify-center rounded-full bg-secondary text-muted-foreground sm:size-20">
            <User className="size-8" />
          </span>
          <span
            className="absolute -right-1 -bottom-1 flex rounded-full bg-card"
            style={popIn(0.16, 0.28)}
          >
            <BadgeCheck className="size-7 text-primary" />
          </span>
        </span>
        <div className="flex-1 space-y-3">
          <div
            className="h-4 w-40 origin-left rounded bg-secondary"
            style={{ transform: `scaleX(${soft(0.1, 0.24)})` }}
          />
          <div
            className="h-3 w-28 origin-left rounded bg-secondary"
            style={{ transform: `scaleX(${soft(0.16, 0.3)})` }}
          />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {["Surat", "Food", "8.2K followers"].map((t, k) => (
          <span
            key={t}
            className="rounded-md bg-secondary px-3 py-1.5 text-sm font-semibold text-foreground/80"
            style={popIn(0.28 + k * 0.07, 0.4 + k * 0.07)}
          >
            {t}
          </span>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {thumbs.map((tone, i) => {
          const a = 0.4 + i * 0.09;
          return (
            <div
              key={i}
              className={cn("flex aspect-[3/4] items-center justify-center rounded-2xl", tone)}
              style={{
                opacity: soft(a, a + 0.16),
                transform: `translate3d(0, calc((1 - ${soft(a, a + 0.16)}) * 40px), 0) rotate(calc((1 - ${soft(a, a + 0.16)}) * ${i % 2 ? 7 : -7}deg))`,
              }}
            >
              <Clapperboard className="size-7 text-foreground/25" />
            </div>
          );
        })}
      </div>
      <div className="mt-6 flex items-baseline justify-between border-t border-border pt-5">
        <span className="text-base text-muted-foreground">Reels from</span>
        <span
          className="origin-right font-display text-3xl font-semibold"
          style={{
            opacity: soft(0.74, 0.88),
            transform: `scale(calc(1.35 - 0.35 * ${soft(0.74, 0.88)}))`,
          }}
        >
          ₹1,500
        </span>
      </div>
    </MockCard>
  );
}

function Typing({ from, to }: { from: number; to: number }) {
  return (
    <div
      className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-secondary px-5 py-4"
      style={{ opacity: `calc(${ramp(from, from + 0.04)} - ${ramp(to - 0.04, to)})` }}
    >
      {[0, 1, 2].map((d) => (
        <span
          key={d}
          className="size-2 animate-bounce rounded-full bg-foreground/40"
          style={{ animationDelay: `${d * 0.14}s` }}
        />
      ))}
    </div>
  );
}

function ConnectMock() {
  const bubble = (a: number, b: number, side: "l" | "r"): Css => ({
    opacity: soft(a, b),
    transformOrigin: side === "r" ? "100% 100%" : "0% 100%",
    transform: `translate3d(0, calc((1 - ${soft(a, b)}) * 22px), 0) scale(calc(0.7 + 0.3 * ${soft(a, b)}))`,
  });
  return (
    <MockCard
      left="Chat"
      right="Example"
      floaters={
        <>
          <Floaty icon={MessageCircle} className="-top-6 -right-3 sm:-right-7" at={0.06} delay={0.8} />
          <Floaty icon={Smartphone} className="-bottom-6 -left-3 sm:-left-7" at={0.7} delay={0.2} />
        </>
      }
    >
      <div className="space-y-3.5">
        <div
          className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-foreground px-5 py-3.5 text-base font-medium text-background sm:text-lg"
          style={bubble(0.04, 0.18, "r")}
        >
          Hi! Loved your Reels. Free this week?
        </div>
        <div className="grid">
          <div className="col-start-1 row-start-1">
            <Typing from={0.2} to={0.4} />
          </div>
          <div
            className="col-start-1 row-start-1 w-fit max-w-[88%] rounded-2xl rounded-bl-md bg-secondary px-5 py-3.5 text-base font-medium sm:text-lg"
            style={bubble(0.4, 0.54, "l")}
          >
            Yes! Sharing my rates now.
          </div>
        </div>
        <div
          className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-foreground px-5 py-3.5 text-base font-medium text-background sm:text-lg"
          style={bubble(0.6, 0.74, "r")}
        >
          Perfect, let's do it.
        </div>
      </div>
      <div className="mt-7 flex items-center gap-3">
        <div className="flex-1 rounded-full bg-background px-5 py-3.5 text-base text-muted-foreground ring-1 ring-border">
          Message
        </div>
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
          style={popIn(0.8, 0.92)}
        >
          <ArrowRight className="size-5" />
        </span>
      </div>
    </MockCard>
  );
}

const STORY_STEPS: {
  n: string;
  title: string;
  line: string;
  icon: LucideIcon;
  mock: React.ReactNode;
}[] = [
  {
    n: "01",
    title: "Find",
    line: "By city, pincode, niche, budget, etc.",
    icon: Search,
    mock: <FindMock />,
  },
  {
    n: "02",
    title: "Check",
    line: "See their work and prices.",
    icon: BadgeCheck,
    mock: <CheckMock />,
  },
  {
    n: "03",
    title: "Connect",
    line: "Talk directly. Agree your own terms.",
    icon: MessageCircle,
    mock: <ConnectMock />,
  },
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const phase = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
// Gentle in and out (sine): no hard push at the start, no hard stop at the end.
const easeSoft = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

// Where the stage pins: just under the site header (px).
const STICKY_TOP = 96;
// Scroll length per step, in viewport heights.
const STEP_SCROLL_VH = 100;
// How quickly the story catches up with the scroll, in ms. Bigger is floatier.
const STORY_FOLLOW_MS = 170;
// Text pieces land one after the other: icon, step pill, title, line.
const TEXT_DELAYS = [0, 0.1, 0.2, 0.34];

/** The section title in a small pill, styled like the site's header bar but smaller. */
function StoryTitle() {
  return (
    <h2 className="inline-flex items-center rounded-full bg-card px-6 py-2.5 font-display text-2xl leading-none font-semibold shadow-card ring-1 ring-border md:px-8 md:py-3.5 md:text-4xl">
      How it works<span className="text-primary">.</span>
    </h2>
  );
}

/**
 * One tall stage, pinned while you scroll. Each step flicks its card up and away as the next one
 * rises in behind it; the card's own contents play out as you go (typing, popping, chatting).
 * Move the mouse to light up the dots and tilt the card; click or tap a card to jump to the next.
 * Reduced-motion users get a plain static list instead (see StepsStatic).
 */
function StorySteps() {
  const N = STORY_STEPS.length;
  const outer = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const visualCol = useRef<HTMLDivElement>(null);
  const mockEls = useRef<(HTMLDivElement | null)[]>([]);
  const mockInner = useRef<(HTMLDivElement | null)[]>([]);
  const iconEls = useRef<(HTMLSpanElement | null)[]>([]);
  const stepEls = useRef<(HTMLSpanElement | null)[]>([]);
  const titleEls = useRef<(HTMLSpanElement | null)[]>([]);
  const lineEls = useRef<(HTMLDivElement | null)[]>([]);
  const fit = useRef(1);
  const uRef = useRef(-1);

  // Cards are drawn at natural size and scaled down on short screens so they never get clipped.
  const measure = () => {
    const col = visualCol.current;
    if (!col) return;
    const tallest = Math.max(...mockInner.current.map((el) => el?.offsetHeight ?? 0));
    if (!tallest) return;
    fit.current = Math.min(1, (col.clientHeight - 24) / tallest);
    render();
  };

  const render = () => {
    const u = uRef.current; // -1 .. N, continuous. Step i plays between u = i and u = i + 1
    STORY_STEPS.forEach((_, i) => {
      const l = u - i;
      const first = i === 0;
      const last = i === N - 1;
      const en = phase(l, first ? -0.7 : -0.4, first ? 0 : 0.2);
      const ex = last ? 0 : phase(l, 0.62, 1.05);
      const enE = easeSoft(en);
      const exE = easeSoft(ex);

      const mock = mockEls.current[i];
      if (mock) {
        const y = (1 - enE) * 90 - exE * 100;
        const rot = (1 - enE) * 4 - exE * 5;
        const sc = fit.current * (0.92 + 0.08 * enE - 0.06 * exE);
        // A plain cross-fade: the old card melts away while the next one rises in.
        mock.style.opacity = (enE * (1 - exE)).toFixed(3);
        mock.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        mock.style.pointerEvents = enE > 0.7 && exE < 0.3 ? "auto" : "none";
        mock.style.setProperty("--t", phase(l, first ? -0.4 : -0.1, 0.7).toFixed(3));
      }

      const enter = (d: number) => easeSoft(phase(en, d, d + 0.7));
      const leave = (d: number) => easeSoft(phase(ex, d * 0.5, 0.7 + d * 0.5));

      const icon = iconEls.current[i];
      if (icon) {
        const a = enter(TEXT_DELAYS[0]);
        const b = leave(TEXT_DELAYS[0]);
        icon.style.opacity = (a * (1 - b)).toFixed(3);
        icon.style.transform = `translate3d(0, ${((1 - a) * 40 - b * 40).toFixed(1)}px, 0) rotate(${((1 - a) * -28 + b * 28).toFixed(1)}deg) scale(${(0.5 + 0.5 * a - 0.25 * b).toFixed(3)})`;
      }
      const pill = stepEls.current[i];
      if (pill) {
        const a = enter(TEXT_DELAYS[1]);
        const b = leave(TEXT_DELAYS[1]);
        pill.style.opacity = (a * (1 - b)).toFixed(3);
        pill.style.transform = `translate3d(${((1 - a) * 24 - b * 24).toFixed(1)}px, 0, 0)`;
      }
      const title = titleEls.current[i];
      if (title) {
        const a = enter(TEXT_DELAYS[2]);
        const b = leave(TEXT_DELAYS[2]);
        title.style.opacity = (a * (1 - b)).toFixed(3);
        title.style.transform = `translate3d(0, ${((1 - a) * 110 - b * 110).toFixed(1)}%, 0) rotate(${((1 - a) * 5).toFixed(2)}deg)`;
      }
      const line = lineEls.current[i];
      if (line) {
        const a = enter(TEXT_DELAYS[3]);
        const b = leave(TEXT_DELAYS[3]);
        line.style.opacity = (a * (1 - b)).toFixed(3);
        line.style.transform = `translate3d(0, ${((1 - a) * 36 - b * 36).toFixed(1)}px, 0)`;
      }
    });
  };

  // The scroll sets a target; the picture glides toward it a little behind, so a flick of the wheel
  // never snaps the cards. It stops by itself once it has caught up.
  const targetU = useRef(-1);
  const frame = useRef(0);
  const lastT = useRef(0);
  const tick = (now: number) => {
    const dt = Math.min(64, now - (lastT.current || now));
    lastT.current = now;
    const gap = targetU.current - uRef.current;
    if (Math.abs(gap) < 0.0006) {
      uRef.current = targetU.current;
      render();
      frame.current = 0;
      lastT.current = 0;
      return;
    }
    uRef.current += gap * (1 - Math.exp(-dt / STORY_FOLLOW_MS));
    render();
    frame.current = requestAnimationFrame(tick);
  };

  useScrollFrame(() => {
    const el = outer.current;
    const st = stage.current;
    if (!el || !st || prefersReducedMotion() || !el.offsetHeight) return;
    const total = Math.max(1, el.offsetHeight - st.offsetHeight);
    const p = (STICKY_TOP - el.getBoundingClientRect().top) / total;
    targetU.current = Math.min(N, Math.max(-1, p * N));
    // Landing far from where it was (page loaded halfway down, or a jump link): go straight
    // there instead of gliding across the whole story.
    if (Math.abs(targetU.current - uRef.current) > 1.5) uRef.current = targetU.current;
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  });

  // On unmount (and on React's dev-mode remount) stop the loop AND forget its id, otherwise the
  // stale id makes the next mount believe a loop is already running and nothing ever draws.
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      lastT.current = 0;
    },
    [],
  );

  useEffect(() => {
    measure();
    const col = visualCol.current;
    if (!col || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(col);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Click or tap a card: scroll to the next step's moment in the story.
  const goTo = (i: number) => {
    const el = outer.current;
    const st = stage.current;
    if (!el || !st || i >= N) return;
    const total = Math.max(1, el.offsetHeight - st.offsetHeight);
    const top = window.scrollY + el.getBoundingClientRect().top - STICKY_TOP + ((i + 0.6) / N) * total;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <>
      {/* Phones get their own layout (StepsMobile): the pinned story needs room to breathe. */}
      <StepsMobile />

      <div className="hidden md:block">
      <div ref={outer} className="relative motion-reduce:hidden">
        <div ref={stage} className="sticky" style={{ top: STICKY_TOP }}>
          <div
            className="relative w-full text-foreground"
            style={{ height: "clamp(30rem, calc(100svh - 7rem), 52rem)" }}
          >
            {/* The title sits in a small pill, like a mini version of the site's header bar */}
            <div className="absolute inset-x-0 top-0 z-20 flex justify-start">
              <StoryTitle />
            </div>

            <div className="absolute inset-x-0 top-20 bottom-0 grid grid-rows-[minmax(0,1fr)_auto] gap-2 md:top-24 md:grid-cols-[0.9fr_1.1fr] md:grid-rows-1 md:gap-10">
              {/* Cards */}
              <div ref={visualCol} className="relative order-1 md:order-2">
                {STORY_STEPS.map((step, i) => (
                  <div
                    key={step.n}
                    ref={(el) => {
                      mockEls.current[i] = el;
                    }}
                    onClick={() => goTo(i + 1)}
                    className={cn(
                      "absolute inset-0 flex items-center justify-center will-change-transform",
                      i < N - 1 && "cursor-pointer",
                    )}
                    style={{ opacity: 0, pointerEvents: "none" }}
                  >
                    <div
                      ref={(el) => {
                        mockInner.current[i] = el;
                      }}
                      className="w-full max-w-xl shrink-0 px-2 sm:px-5"
                    >
                      {step.mock}
                    </div>
                  </div>
                ))}
              </div>

              {/* Icon + words */}
              <div className="pointer-events-none relative order-2 h-[11.5rem] sm:h-52 md:order-1 md:h-auto">
                {STORY_STEPS.map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.n} className="absolute inset-0 flex flex-col justify-center">
                      <div className="flex items-center gap-4">
                        <span
                          ref={(el) => {
                            iconEls.current[i] = el;
                          }}
                          className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground will-change-transform sm:size-16 md:size-20"
                          style={{ opacity: 0 }}
                        >
                          <Icon className="size-6 sm:size-8 md:size-9" />
                        </span>
                        <span
                          ref={(el) => {
                            stepEls.current[i] = el;
                          }}
                          className="rounded-full bg-secondary px-3.5 py-1.5 text-sm font-semibold tabular-nums text-foreground will-change-transform"
                          style={{ opacity: 0 }}
                        >
                          Step {step.n}
                        </span>
                      </div>
                      <div className="mt-3 overflow-hidden py-[0.06em] md:mt-6">
                        <span
                          ref={(el) => {
                            titleEls.current[i] = el;
                          }}
                          className="block origin-bottom-left font-display text-5xl font-semibold will-change-transform sm:text-6xl md:text-7xl xl:text-8xl"
                          style={{ opacity: 0 }}
                        >
                          {step.title}
                          <span className="text-primary">.</span>
                        </span>
                      </div>
                      <div
                        ref={(el) => {
                          lineEls.current[i] = el;
                        }}
                        className="mt-2 max-w-[28ch] text-lg text-muted-foreground will-change-transform sm:text-xl md:mt-4 md:text-2xl"
                        style={{ opacity: 0 }}
                      >
                        {step.line}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        {/* The scroll distance the story plays over */}
        <div aria-hidden="true" style={{ height: `${N * STEP_SCROLL_VH}vh` }} />
      </div>
      </div>

      <StepsStatic />
    </>
  );
}

/**
 * Phone layout (below md). The pinned, side-by-side story does not fit a narrow screen: the card
 * would have to shrink to a thumbnail. Here each step is its own short chapter instead: icon and
 * big title first, then the card at full size, which plays its animation as it scrolls into view.
 * A dashed connector with an arrow leads the eye down to the next step.
 */
function MobileStep({ step, last }: { step: (typeof STORY_STEPS)[number]; last: boolean }) {
  const Icon = step.icon;
  const card = useScrollVars<HTMLDivElement>(0.88, 0.5);
  return (
    <li>
      <Reveal>
        <div className="flex items-center gap-3">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-pop">
            <Icon className="size-7" />
          </span>
          <span className="rounded-full bg-secondary px-3.5 py-1.5 text-sm font-semibold tabular-nums text-foreground">
            Step {step.n} of {String(STORY_STEPS.length).padStart(2, "0")}
          </span>
        </div>
        <h3 className="mt-5 font-display text-6xl leading-none font-semibold">
          {step.title}
          <span className="text-primary">.</span>
        </h3>
        <p className="mt-3 max-w-[26ch] text-lg text-muted-foreground">{step.line}</p>
      </Reveal>

      {/* Side padding leaves room for the floating icons that overhang the card's corners */}
      <div ref={card} className="mt-12 px-2">
        {step.mock}
      </div>

      {!last && (
        <div className="mt-10 flex flex-col items-center" aria-hidden="true">
          <span className="h-10 border-l-2 border-dashed border-primary/60" />
          <span className="flex size-9 items-center justify-center rounded-full bg-card text-foreground shadow-card ring-1 ring-border">
            <ArrowDown className="size-4" />
          </span>
        </div>
      )}
    </li>
  );
}

function StepsMobile() {
  return (
    <div className="md:hidden">
      <div className="text-foreground motion-reduce:hidden">
        <StoryTitle />
        <ol className="mt-10 space-y-8">
          {STORY_STEPS.map((step, i) => (
            <MobileStep key={step.n} step={step} last={i === STORY_STEPS.length - 1} />
          ))}
        </ol>
      </div>
    </div>
  );
}

// Reduced motion: the same three steps, each with its finished card, nothing moving.
function StepsStatic() {
  return (
    <div className="hidden text-foreground motion-reduce:block">
      <div className="mb-10 md:mb-14">
        <StoryTitle />
      </div>
      <ol className="grid gap-14 md:grid-cols-3 md:gap-8">
        {STORY_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <li key={step.n}>
              <div className="flex items-center gap-3">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <Icon className="size-6" />
                </span>
                <span className="rounded-full bg-secondary px-3.5 py-1.5 text-sm font-semibold tabular-nums text-foreground">
                  Step {step.n}
                </span>
              </div>
              <h3 className="mt-5 font-display text-4xl font-semibold">
                {step.title}
                <span className="text-primary">.</span>
              </h3>
              <p className="mt-3 max-w-[28ch] text-lg text-muted-foreground">{step.line}</p>
              <div className="mt-8">{step.mock}</div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Everything after "How it works" speaks the same language:           */
/* pill titles, scroll-linked entrances (--t), cursor-lit dots, black  */
/* and sand surfaces, saffron only on the call to action and the dot.  */
/* ------------------------------------------------------------------ */

/** Same pill as "How it works", for the other section titles. */
function PillTitle({ children, as: Tag = "h2" }: { children: string; as?: "h2" | "h3" }) {
  return (
    <Tag className="inline-flex max-w-full items-center rounded-full bg-card px-6 py-2.5 font-display text-2xl leading-none font-semibold shadow-card ring-1 ring-border md:px-8 md:py-3.5 md:text-4xl">
      {children}
      <span className="text-primary">.</span>
    </Tag>
  );
}

/** Big headline: words rise one by one when it scrolls into view; the closing dot is saffron. */
function RiseTitle({ text, delay = 0, step = 60 }: { text: string; delay?: number; step?: number }) {
  const [ref, state] = useInView<HTMLSpanElement>(0.5);
  const words = text.split(" ");
  return (
    <span ref={ref} data-motion={state}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          {i > 0 ? " " : null}
          <span className="inline-block -mt-[0.12em] -mb-[0.2em] overflow-hidden pt-[0.12em] pb-[0.2em] align-bottom">
            <span className="word-rise-view inline-block" style={{ animationDelay: `${delay + i * step}ms` }}>
              {word}
              {i === words.length - 1 ? <span className="text-primary">.</span> : null}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}

/* ---------- 6. Browse ---------- */

/** Category chip: exactly the size of a city chip, with the category's icon. */
function CategoryChip({ category, onPick }: { category: string; onPick: () => void }) {
  const Icon = CATEGORY_ICONS[category] ?? Sparkles;
  return (
    <Link
      to="/discover"
      hash="results"
      onClick={onPick}
      className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-secondary px-6 font-display text-lg font-semibold text-foreground transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] hover:-translate-y-1 hover:bg-foreground hover:text-background active:scale-95"
    >
      <Icon className="size-4 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-background/70" />
      {category}
    </Link>
  );
}

function CityChip({ city, onPick }: { city: string; onPick: () => void }) {
  return (
    <Link
      to="/discover"
      hash="results"
      onClick={onPick}
      className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-secondary px-6 font-display text-lg font-semibold text-foreground transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] hover:-translate-y-1 hover:bg-foreground hover:text-background active:scale-95"
    >
      <MapPin className="size-4 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-background/70" />
      {city}
    </Link>
  );
}

/**
 * Phones and tablets: every chip stays in a plain wrapped list (all of them reachable), but they
 * fly in from alternating sides as the list scrolls into view and keep drifting a little in
 * opposite directions while you scroll past, like the two rows on wide screens.
 */
function chipMotion(i: number, n: number, flip: 1 | -1): Css {
  const a = (i / n) * 0.5;
  const r = soft(a, a + 0.35);
  const dir = (i % 2 ? 1 : -1) * flip;
  return {
    opacity: r,
    transform: `translate3d(calc((1 - ${r}) * ${dir * 36}px + (0.5 - var(--s, 0.5)) * ${dir * -26}px), calc((1 - ${r}) * 22px), 0) scale(calc(0.8 + 0.2 * ${r}))`,
  };
}

function BrowseSection({
  openDiscover,
}: {
  openDiscover: (next: { city?: string; category?: string; pincode?: string }) => void;
}) {
  const cats = useScrollVars<HTMLDivElement>();
  const cities = useScrollVars<HTMLDivElement>();
  const catsSmall = useScrollVars<HTMLDivElement>(0.95, 0.6);
  const citiesSmall = useScrollVars<HTMLDivElement>(0.95, 0.6);
  const half = Math.ceil(POPULAR_CITIES.length / 2);
  const rows = [POPULAR_CITIES.slice(0, half), POPULAR_CITIES.slice(half)];
  const catHalf = Math.ceil(POPULAR_CATEGORIES.length / 2);
  const catRows = [POPULAR_CATEGORIES.slice(0, catHalf), POPULAR_CATEGORIES.slice(catHalf)];
  return (
    <section className="overflow-x-clip">
      <div className="page-container pb-24 md:pb-40">
        <Reveal y={16} className="flex justify-end">
          <PillTitle>Browse by category</PillTitle>
        </Reveal>

        {/* Phones and tablets: a wrapped list, right-aligned like the title, with scroll-linked motion */}
        <div ref={catsSmall} className="mt-10 flex flex-wrap justify-end gap-3 md:mt-14 lg:hidden">
          {POPULAR_CATEGORIES.map((c, i) => (
            <div key={c} className="will-change-transform" style={chipMotion(i, POPULAR_CATEGORIES.length, 1)}>
              <CategoryChip category={c} onPick={() => openDiscover({ category: c })} />
            </div>
          ))}
        </div>

        {/* Wide screens: two right-aligned rows drifting in opposite directions as the page scrolls past */}
        <div ref={cats} className="mt-14 hidden space-y-3 lg:block">
          {catRows.map((row, ri) => (
            <div
              key={ri}
              className="flex justify-end gap-3 will-change-transform"
              style={{
                transform: `translate3d(calc((0.5 - var(--s, 0.5)) * ${ri ? 1 : -1} * 120px), 0, 0)`,
              }}
            >
              {row.map((c) => (
                <CategoryChip key={c} category={c} onPick={() => openDiscover({ category: c })} />
              ))}
            </div>
          ))}
        </div>

        <Reveal y={16} className="mt-20 flex justify-start md:mt-28">
          <PillTitle as="h3">Or by city</PillTitle>
        </Reveal>

        {/* Phones and tablets: a plain wrapped list, every city within reach */}
        <div ref={citiesSmall} className="mt-10 flex flex-wrap gap-3 md:mt-14 lg:hidden">
          {POPULAR_CITIES.map((c, i) => (
            <div key={c} className="will-change-transform" style={chipMotion(i, POPULAR_CITIES.length, -1)}>
              <CityChip city={c} onPick={() => openDiscover({ city: c })} />
            </div>
          ))}
        </div>

        {/* Wide screens: two rows that drift in opposite directions as the page scrolls past */}
        <div ref={cities} className="mt-14 hidden space-y-3 lg:block">
          {rows.map((row, ri) => (
            <div
              key={ri}
              className="flex justify-start gap-3 will-change-transform"
              style={{
                transform: `translate3d(calc((0.5 - var(--s, 0.5)) * ${ri ? -1 : 1} * 120px), 0, 0)`,
              }}
            >
              {row.map((c) => (
                <CityChip key={c} city={c} onPick={() => openDiscover({ city: c })} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 7. FAQ ---------- */

function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? FAQ_ITEMS : FAQ_ITEMS.slice(0, 4);
  const list = useScrollVars<HTMLDivElement>();

  return (
    <section>
      <div className="page-container py-24 md:py-40">
        <Reveal y={16}>
          <PillTitle>Frequently asked questions</PillTitle>
        </Reveal>

        {/* Questions on the left, the help block on the right (it stays in view while you read) */}
        <div className="mt-10 grid gap-12 md:mt-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <div ref={list} className="space-y-3">
              {visible.map((item, index) => {
                const isOpen = openIndex === index;
                const a = index * 0.09;
                return (
                  <div key={item.q} style={rise(a, a + 0.3, 36)}>
                    <div
                      className={cn(
                        "rounded-3xl bg-card ring-1 transition-[box-shadow,--tw-ring-color] duration-300",
                        isOpen ? "shadow-card ring-foreground/25" : "ring-border hover:ring-foreground/20",
                      )}
                    >
                      <h3>
                        <button
                          type="button"
                          onClick={() => setOpenIndex(isOpen ? null : index)}
                          className="group flex min-h-16 w-full cursor-pointer items-center justify-between gap-5 px-6 py-5 text-left font-display text-lg font-semibold text-foreground md:px-8 md:text-xl"
                          aria-expanded={isOpen}
                          aria-controls={`faq-panel-${index}`}
                          id={`faq-button-${index}`}
                        >
                          <span>{item.q}</span>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)]",
                              isOpen
                                ? "rotate-45 bg-foreground text-background"
                                : "bg-secondary text-foreground group-hover:bg-foreground group-hover:text-background",
                            )}
                          >
                            <Plus className="size-5" />
                          </span>
                        </button>
                      </h3>
                      <div
                        id={`faq-panel-${index}`}
                        role="region"
                        aria-labelledby={`faq-button-${index}`}
                        className={cn(
                          "grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)]",
                          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                        )}
                      >
                        <div className="overflow-hidden">
                          <p className="max-w-[62ch] px-6 pb-6 text-base leading-relaxed text-muted-foreground md:px-8 md:pb-8 md:text-lg">
                            {item.a}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {FAQ_ITEMS.length > 4 ? (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="press mt-6 inline-flex min-h-12 cursor-pointer items-center rounded-full bg-card px-7 text-base font-semibold text-foreground ring-1 ring-input hover:bg-secondary"
              >
                {showAll ? "Show fewer questions" : `Show all ${FAQ_ITEMS.length} questions`}
              </button>
            ) : null}
          </div>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h3 className="max-w-[16ch] font-display text-4xl leading-[1.05] font-semibold md:text-5xl">
              <RiseTitle text="Still have questions or need help onboarding?" step={45} />
            </h3>
            <p className="mt-5 max-w-[34ch] text-lg text-muted-foreground md:text-xl">
              Reach out to our team directly or explore our directory and guides.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <Link
                  to="/discover"
                  className="press inline-flex min-h-12 items-center rounded-full bg-foreground px-7 text-base font-semibold text-background hover:bg-foreground/85"
                >
                  Explore directory
                </Link>
              </Magnetic>
              <Magnetic>
                <Link
                  to="/about"
                  className="press inline-flex min-h-12 items-center rounded-full bg-card px-7 text-base font-semibold text-foreground ring-1 ring-input hover:bg-secondary"
                >
                  About our mission
                </Link>
              </Magnetic>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

/* ---------- 8. Final call to action: the hero's twin ---------- */

function FinalCta({ creatorTarget, hasProfile }: { creatorTarget: string; hasProfile: boolean }) {
  const section = useRef<HTMLElement>(null);
  const vars = useScrollVars<HTMLDivElement>();
  // The headline tracks its own position, so it animates when it is actually on screen.
  const title = useScrollVars<HTMLHeadingElement>(0.78, 0.45);

  const calm = () => {
    const el = section.current;
    if (!el) return;
    el.style.setProperty("--spot", "0");
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  };
  // A still mouse over a scrolling page is not a pointer position any more: let go of it.
  useEffect(() => {
    window.addEventListener("scroll", calm, { passive: true });
    return () => window.removeEventListener("scroll", calm);
  }, []);

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = section.current;
    if (!el) return;
    if ((e.target as Element).closest("a")) {
      calm();
      return;
    }
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--px", ((x / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--py", ((y / r.height) * 2 - 1).toFixed(3));
    el.style.setProperty("--spot", "1");
  };

  return (
    <section
      ref={section}
      onPointerMove={onMove}
      onPointerLeave={calm}
      className="relative isolate overflow-hidden bg-gradient-to-b from-background via-secondary to-background"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-dots cta-dots absolute inset-0" />
        <div className="hero-dots-spot absolute inset-0" />
        {HERO_FLOATERS.map(({ icon: Icon, className: pos, depth, delay }, i) => (
          <div
            key={i}
            className={cn("absolute hidden xl:block", pos)}
            style={{
              transform: `translate3d(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${depth}px), 0)`,
              transition: "transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1)",
            }}
          >
            <div style={popIn(0.2 + i * 0.05, 0.42 + i * 0.05)}>
              <div
                className="float-y flex size-14 items-center justify-center rounded-2xl bg-card text-foreground shadow-card ring-1 ring-border"
                style={{ "--float-delay": `${delay}s`, "--float-dur": `${5 + (i % 3)}s` } as Css}
              >
                <Icon className="size-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div ref={vars} className="page-container py-28 text-center md:py-44">
        <h2 ref={title} className="mx-auto max-w-[12ch] font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold tracking-[-0.02em] text-balance">
          <ScrubRise text="Big things start local" dot />
        </h2>
        <div className="mt-10 flex flex-wrap justify-center gap-3 md:mt-14" style={rise(0.45, 0.8, 28)}>
          <Magnetic>
            <Link
              to="/discover"
              className="press inline-flex min-h-14 items-center rounded-full bg-primary px-9 text-lg font-semibold text-primary-foreground hover:bg-saffronhover"
            >
              Find a creator
            </Link>
          </Magnetic>
          <Magnetic>
            <Link
              to={creatorTarget}
              className="press inline-flex min-h-14 items-center rounded-full px-9 text-lg font-semibold text-foreground ring-2 ring-foreground hover:bg-foreground hover:text-background"
            >
              {hasProfile ? "Go to dashboard" : "I'm a creator"}
            </Link>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

function Landing() {
  const navigate = useNavigate();
  const { myCreatorId, creators, setDiscoverFilters, setDiscoverHasSearched } = useAppState();
  const myCreator = creators.find((c) => c.id === myCreatorId);
  const creatorTarget = myCreator ? "/creator/dashboard" : "/creator/register";

  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [pincode, setPincode] = useState("");

  const activeCreators = useMemo(() => filterCreators(creators, EMPTY_FILTERS), [creators]);
  const cityCount = useMemo(
    () => new Set(activeCreators.map((c) => c.city).filter(Boolean)).size,
    [activeCreators],
  );

  // Runs the same search the Discover page runs, then opens its results.
  const openDiscover = (next: { city?: string; category?: string; pincode?: string }) => {
    setDiscoverFilters({
      ...EMPTY_FILTERS,
      city: next.city ?? "",
      category: next.category ?? "",
      pincode: next.pincode ?? "",
    });
    setDiscoverHasSearched(true);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const hasInput = Boolean(city || category || pincode.trim());
    if (!hasInput) {
      // Nothing typed or picked: open Discover in its empty, not-yet-searched state (top of the page)
      setDiscoverFilters({ ...EMPTY_FILTERS });
      setDiscoverHasSearched(false);
      navigate({ to: "/discover" });
      return;
    }
    openDiscover({ city, category, pincode: pincode.trim() });
    // #results: Discover scrolls straight to the matching creators instead of opening at the top
    navigate({ to: "/discover", hash: "results" });
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      "name": item.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.a,
      },
    })),
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* 1. HERO: one headline, one search */}
      <HeroStage
        floaters={HERO_FLOATERS}
        drifters={HERO_USE_IMAGES ? HERO_DRIFTERS : undefined}
        className="-mt-[4.75rem] flex min-h-svh flex-col justify-center bg-gradient-to-b from-secondary to-background pt-[4.75rem] pb-16"
      >
        <div className="page-container py-10 text-center md:py-14">
          <h1 className="mx-auto max-w-[20ch] font-display text-5xl leading-[1.02] font-semibold md:text-7xl xl:text-[6.5rem]">
            <SplitWords text="Where businesses find relevant influencers." delay={120} step={70} />
          </h1>
          <p
            className="animate-fade-up mx-auto mt-6 max-w-[40ch] text-lg text-muted-foreground md:mt-8 md:text-2xl"
            style={{ animationDelay: "650ms" }}
          >
            Connect directly. Start collaborating.
          </p>
          <form
            onSubmit={handleSearch}
            className="animate-fade-up relative z-30 mx-auto mt-10 flex max-w-5xl flex-col gap-1 md:mt-12 rounded-[2rem] bg-card p-2 text-left shadow-card ring-1 ring-border transition-shadow duration-300 focus-within:shadow-pop sm:flex-row sm:items-center sm:rounded-full"
            style={{ animationDelay: "800ms" }}
            aria-label="Search creators"
          >
            <div className="min-w-0 flex-1">
              <DropdownSelect
                variant="pill"
                label="City"
                value={city}
                onChange={setCity}
                placeholder="Any city"
                options={[{ label: "Any city", value: "" }, ...CITIES.map((c) => ({ label: c, value: c }))]}
                searchable
                searchPlaceholder="Search city"
              />
            </div>
            <span aria-hidden="true" className="mx-5 h-px bg-border sm:mx-0 sm:h-8 sm:w-px" />
            <label className="group flex min-h-14 min-w-0 flex-1 cursor-text flex-col justify-center rounded-full px-6 py-2.5">
              <span className="text-xs font-semibold text-foreground transition-colors group-focus-within:text-saffrondeep">Pincode</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Any pincode"
                aria-label="Pincode"
                className="w-full min-w-0 bg-transparent text-base font-medium text-foreground tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground"
              />
            </label>
            <span aria-hidden="true" className="mx-5 h-px bg-border sm:mx-0 sm:h-8 sm:w-px" />
            <div className="min-w-0 flex-1">
              <DropdownSelect
                variant="pill"
                label="Category"
                value={category}
                onChange={setCategory}
                placeholder="Any category"
                options={[
                  { label: "Any category", value: "" },
                  ...CATEGORIES.map((c) => ({ label: c, value: c })),
                ]}
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground sm:w-auto sm:shrink-0"
            >
              <Search className="size-4" />
              Search creators
            </button>
          </form>

          <div
            className="animate-fade-up mt-8 flex flex-wrap items-center justify-center gap-3 text-sm"
            style={{ animationDelay: "950ms" }}
          >
            {/* Creator call to action: label + dark button inside one pill */}
            <Link
              to={creatorTarget}
              className={cn(
                "group inline-flex items-center gap-3 rounded-full bg-card py-1.5 pr-1.5 font-medium text-foreground shadow-card ring-1 ring-border transition-shadow duration-300 hover:shadow-pop hover:ring-foreground/25",
                myCreator ? "pl-1.5" : "pl-5",
              )}
            >
              {myCreator ? null : <span className="text-muted-foreground">Are you a creator?</span>}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 font-semibold text-background transition-colors group-hover:bg-foreground/85">
                {myCreator ? "Go to your dashboard" : "Get listed"}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </Link>

            {/* Live count */}
            {activeCreators.length >= 10 && cityCount >= 2 ? (
              <span className="inline-flex items-center gap-2.5 rounded-full bg-card px-5 py-3 text-muted-foreground shadow-card ring-1 ring-border">
                <span className="relative flex size-2.5" aria-hidden="true">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal/50" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-teal" />
                </span>
                <span>
                  <span className="font-semibold text-foreground">
                    <CountUp value={activeCreators.length} />
                  </span>{" "}
                  creators across{" "}
                  <span className="font-semibold text-foreground">
                    <CountUp value={cityCount} />
                  </span>{" "}
                  cities
                </span>
              </span>
            ) : null}
          </div>
        </div>
      </HeroStage>

      {/* 2. THE MASTERSTROKE: pinned, scroll-driven statement */}
      <Masterstroke />

      {/* 3. PHILOSOPHY: the dark moment, after the handshake. The top margin is a touch bigger
          than the gap between the other sections (7rem / 11rem vs 6rem / 10rem): the black block
          is heavy and the handshake is the big moment, so the hands get extra room. */}
      <section className="mt-28 bg-foreground text-background md:mt-44">
        <div className="page-container py-24 text-center md:py-40">
          <blockquote className="mx-auto max-w-[20ch] font-display text-4xl leading-[1.08] font-semibold text-balance md:text-6xl xl:text-7xl">
            <ScrubWords words={QUOTE_WORDS} />
          </blockquote>
        </div>
      </section>

      {/* 4-6. One rhythm: same gap between sections, same title treatment inside each */}
      <div className="space-y-24 pt-24 pb-24 md:space-y-40 md:pt-40 md:pb-40">
        {/* 4. HOW IT WORKS */}
        <section className="page-container">
          <StorySteps />
        </section>

      </div>

      {/* 5. BROWSE: every tile and chip runs a real search */}
      <BrowseSection openDiscover={openDiscover} />

      {/* 6. BIG THINGS START LOCAL: the hero's twin */}
      <FinalCta creatorTarget={creatorTarget} hasProfile={!!myCreator} />

      {/* 7. FAQ */}
      <FaqSection />

    </div>
  );
}

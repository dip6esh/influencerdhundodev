import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Magnetic,
  Reveal,
  ScrubRise,
  Tilt,
  prefersReducedMotion,
  useInView,
  useScrollVars,
} from "@/components/motion";
import { MobileAbout } from "@/components/mobile-about";
import { PuzzleBackdrop, PuzzleBoard, usePuzzlePhase } from "@/components/puzzle-hero";
import { CTA, PILLARS, PILLARS_TITLE, SERVE, STORY } from "@/lib/about-content";
import { useAppState } from "@/lib/app-state";
import { CATEGORIES } from "@/lib/directory-data";
import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  HeartHandshake,
  IndianRupee,
  Mail,
  MapPin,
  MessageCircle,
  Percent,
  ShieldCheck,
  Target,
  User,
  type LucideIcon,
} from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — Influencer Dhundo | India's Direct Creator Discovery Platform" },
      {
        name: "description",
        content:
          "Learn about Influencer Dhundo - India's direct discovery platform connecting local businesses with regional creators with 0% commission.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "About Us — Influencer Dhundo" },
      {
        property: "og:description",
        content:
          "Empowering local businesses and creators with seamless discovery and 100% direct collaborations with 0% commission.",
      },
      { property: "og:image", content: "https://www.influencerdhundo.com/logo.png" },
      { property: "og:url", content: "https://www.influencerdhundo.com/about" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "About Us — Influencer Dhundo" },
      {
        name: "twitter:description",
        content:
          "Empowering local businesses and creators with seamless discovery and 100% direct collaborations with 0% commission.",
      },
      { name: "twitter:image", content: "https://www.influencerdhundo.com/logo.png" },
    ],
    links: [{ rel: "canonical", href: "https://www.influencerdhundo.com/about" }],
  }),
  component: AboutPage,
});

/* ------------------------------------------------------------------ */
/* Building blocks: the same language as the home page                  */
/* ------------------------------------------------------------------ */

type Css = CSSProperties;

/** Same pill as the home page's section titles. */
function PillTitle({ children, as: Tag = "h2" }: { children: string; as?: "h2" | "h3" }) {
  return (
    <Tag className="inline-flex max-w-full items-center rounded-full bg-card px-5 py-2.5 font-display text-xl leading-none font-semibold shadow-card ring-1 ring-border sm:px-6 sm:text-2xl md:px-8 md:py-3.5 md:text-4xl">
      {children}
      <span className="text-primary">.</span>
    </Tag>
  );
}

/** Big headline whose words rise one by one (on load, or when scrolled into view). The closing dot is saffron. */
function RiseTitle({
  text,
  dot = true,
  trigger = "view",
  delay = 0,
  step = 60,
  breaks,
}: {
  text: string;
  dot?: boolean;
  trigger?: "load" | "view";
  delay?: number;
  step?: number;
  /** Line breaks after the word at each index; the value says when the break applies (e.g. "sm:hidden"). */
  breaks?: Record<number, string>;
}) {
  const [ref, state] = useInView<HTMLSpanElement>(0.5);
  const words = text.split(" ");
  const view = trigger === "view";
  return (
    <span ref={view ? ref : undefined} data-motion={view ? state : undefined}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          {i > 0 ? " " : null}
          <span className="inline-block -mt-[0.12em] -mb-[0.2em] overflow-hidden pt-[0.12em] pb-[0.2em] align-bottom">
            <span
              className={cn("inline-block", view ? "word-rise-view" : "word-rise")}
              style={{ animationDelay: `${delay + i * step}ms` }}
            >
              {word.replace(/\.$/, "")}
              {word.endsWith(".") || (dot && i === words.length - 1) ? (
                <span className="text-primary">.</span>
              ) : null}
            </span>
          </span>
          {breaks?.[i] ? <br className={breaks[i]} /> : null}
        </span>
      ))}
    </span>
  );
}

/** The cursor-lit dot field: the pointer lights the dots near it and nudges the floating tiles. */
function useCursorLit() {
  const ref = useRef<HTMLElement>(null);
  const calm = () => {
    const el = ref.current;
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
    const el = ref.current;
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
  return { ref, onMove, calm };
}

type Tile = { icon: LucideIcon; className: string; depth: number; delay: number };

/** Icon tiles that float and drift against the cursor. Wide screens only. */
function FloatingTiles({ tiles }: { tiles: Tile[] }) {
  return (
    <>
      {tiles.map(({ icon: Icon, className, depth, delay }, i) => (
        <div
          key={i}
          className={cn("absolute hidden xl:block", className)}
          style={{
            transform: `translate3d(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${depth}px), 0)`,
            transition: "transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1)",
          }}
        >
          <div
            className="float-y flex size-16 items-center justify-center rounded-[1.4rem] bg-card text-foreground shadow-card ring-1 ring-border"
            style={{ "--float-delay": `${delay}s`, "--float-dur": `${5 + (i % 3)}s` } as Css}
          >
            <Icon className="size-7" />
          </div>
        </div>
      ))}
    </>
  );
}

/** A tag around the hero puzzle: it enters like the rest, drifts against the cursor and floats on wide screens. */
function FloatCard({
  className,
  depth,
  delay,
  float,
  children,
}: {
  className: string;
  depth: number;
  delay: number;
  float: number;
  children: React.ReactNode;
}) {
  return (
    <Reveal delay={delay} y={32} className={className}>
      <div
        style={{
          transform: `translate3d(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${depth}px), 0)`,
          transition: "transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1)",
        }}
      >
        <div
          className="lg:float-y"
          style={{ "--float-delay": `${float}s`, "--float-dur": "6s" } as Css}
        >
          {children}
        </div>
      </div>
    </Reveal>
  );
}

/** Only categories the directory really has. */
const HERO_CATEGORIES = ["Fashion", "Food", "Travel", "Technology"].filter((c) =>
  (CATEGORIES as readonly string[]).includes(c),
);

const CTA_TILES: Tile[] = [
  { icon: Mail, className: "top-[20%] left-[9%]", depth: -24, delay: 0.4 },
  { icon: Compass, className: "top-[24%] right-[9%]", depth: 28, delay: 1.2 },
  { icon: Percent, className: "bottom-[22%] left-[13%]", depth: 20, delay: 2 },
  { icon: ShieldCheck, className: "bottom-[26%] right-[12%]", depth: -22, delay: 2.6 },
];

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

/** Says plainly who we are, for search engines and AI answers. Nothing here is shown on the page. */
const ABOUT_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: "About Us — Influencer Dhundo",
  url: "https://www.influencerdhundo.com/about",
  description:
    "Learn about Influencer Dhundo - India's direct discovery platform connecting local businesses with regional creators with 0% commission.",
  mainEntity: {
    "@type": "Organization",
    name: "Influencer Dhundo",
    url: "https://www.influencerdhundo.com/",
    logo: "https://www.influencerdhundo.com/logo.png",
    slogan: "No agency. No commission. No middlemen.",
    description:
      "India's hyperlocal creator discovery platform. Businesses find and contact local creators directly, with 0% commission.",
    areaServed: { "@type": "Country", name: "India" },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: "influencerdhundo@gmail.com",
    },
  },
};

function AboutPage() {
  const { myCreatorId, creators } = useAppState();
  const myCreator = creators.find((c) => c.id === myCreatorId);
  const creatorTarget = myCreator ? "/creator/dashboard" : "/creator/register";

  // Phones get their own app-style About (MobileAbout); sm and up keep the page below.
  // Both are in the server HTML (CSS picks one); once mounted, only the one in use stays rendered.
  const [view, setView] = useState<"both" | "phone" | "wide">("both");
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const apply = () => setView(mq.matches ? "wide" : "phone");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const puzzlePhase = usePuzzlePhase();
  const hero = useCursorLit();
  const cta = useCursorLit();
  const ctaVars = useScrollVars<HTMLDivElement>();
  const ctaTitle = useScrollVars<HTMLHeadingElement>(0.78, 0.45);

  return (
    <div className="bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT_SCHEMA) }}
      />

      {view !== "wide" ? (
        <div className="sm:hidden">
          <MobileAbout creatorTarget={creatorTarget} hasProfile={Boolean(myCreator)} />
        </div>
      ) : null}

      {view !== "phone" ? (
        <div className="hidden sm:block">
          {/* ── 1. HERO: one big statement, a jigsaw that assembles around the business owner, two doors ── */}
          <section
            ref={hero.ref}
            data-collage={puzzlePhase}
            onPointerMove={hero.onMove}
            onPointerLeave={hero.calm}
            style={{ "--collage-u": "calc(100vw / 1790)" } as Css}
            className="relative isolate -mt-[5.25rem] flex min-h-svh flex-col justify-center overflow-hidden bg-[#121212] pt-[5.25rem] pb-16 text-white"
          >
            <PuzzleBackdrop />

            <div className="page-container py-10 text-center md:py-14">
              <h1 className="mx-auto font-display text-[clamp(1.75rem,8vw,2.25rem)] leading-[1.04] font-semibold sm:text-4xl md:text-[clamp(3rem,7.2vw,3.75rem)] xl:text-7xl">
                <RiseTitle
                  text="Connecting businesses with relevant influencers. Directly"
                  trigger="load"
                  delay={120}
                  step={55}
                  // Two lines of almost the same length ("Connecting businesses with" / "relevant influencers.
                  // Directly.") from tablet up; on phones three lines that each fit the screen.
                  breaks={{ 1: "sm:hidden", 2: "hidden sm:block", 4: "sm:hidden" }}
                />
              </h1>

              <p className="mx-auto mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 font-display text-2xl leading-tight font-semibold md:mt-6 md:gap-x-8 md:text-3xl">
                {["No agency", "No commission", "No middlemen"].map((line, i) => (
                  <Reveal
                    as="span"
                    key={line}
                    delay={450 + i * 140}
                    y={18}
                    className="inline-block"
                  >
                    {line}
                    <span className="text-primary">.</span>
                  </Reveal>
                ))}
              </p>

              <Reveal delay={650} y={20}>
                <div className="mt-8 flex flex-wrap justify-center gap-3 md:mt-10">
                  <Magnetic>
                    <Link
                      to="/discover"
                      className="press inline-flex min-h-14 items-center gap-2.5 rounded-full bg-primary px-9 text-lg font-semibold text-primary-foreground hover:bg-saffronhover"
                    >
                      <Compass className="size-5" />
                      Explore Creators
                    </Link>
                  </Magnetic>
                  <Magnetic>
                    <Link
                      to={creatorTarget}
                      className="press inline-flex min-h-14 items-center gap-2.5 rounded-full px-9 text-lg font-semibold text-white ring-2 ring-white hover:bg-white hover:text-black"
                    >
                      <User className="size-5" />
                      {myCreator ? "Go to Dashboard" : "Join as a Creator"}
                    </Link>
                  </Magnetic>
                </div>
              </Reveal>

              {/* The jigsaw, with tags around it that say what we actually promise.
                  From lg up the tags are sized in container units (cqw), so they keep their proportions to the
                  puzzle at every screen size instead of covering it on smaller screens. */}
              <div className="relative mx-auto mt-4 w-full max-w-[min(86vw,44rem)] text-left [container-type:inline-size] lg:-mt-6 lg:w-[min(58vw,60rem,max(38rem,calc((100svh_-_23.5rem)*1.55)))] lg:max-w-none">
                <Tilt max={2}>
                  <PuzzleBoard />
                </Tilt>

                {/* Stacked under the puzzle on smaller screens; floating around it from lg up */}
                <div className="mt-2 grid gap-3 sm:grid-cols-3 lg:contents">
                  <FloatCard
                    depth={-20}
                    delay={2300}
                    float={0}
                    className="lg:absolute lg:top-[41%] lg:-left-[11%] lg:w-[23cqw]"
                  >
                    <div className="relative rounded-[1.75rem] bg-[#1c1c1c] px-6 py-5 text-white shadow-pop ring-1 ring-white/20 lg:rounded-[2cqw] lg:px-[2.3cqw] lg:py-[1.8cqw]">
                      <p className="font-display text-5xl leading-none font-semibold lg:text-[4.6cqw]">
                        0%
                      </p>
                      <p className="mt-3 max-w-[11ch] text-lg leading-tight font-medium lg:mt-[1.1cqw] lg:text-[length:max(11.5px,1.75cqw)]">
                        Commission on every deal
                      </p>
                      <span className="absolute right-5 bottom-5 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground lg:right-[1.8cqw] lg:bottom-[1.8cqw] lg:size-[4.1cqw]">
                        <Check
                          className="size-6 lg:size-[2.2cqw]"
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </FloatCard>

                  <FloatCard
                    depth={26}
                    delay={2450}
                    float={1.4}
                    className="lg:absolute lg:top-[20.5%] lg:left-[81.5%] lg:w-[23cqw]"
                  >
                    <div className="rounded-[1.75rem] bg-card px-6 py-5 text-foreground shadow-card ring-1 ring-border lg:rounded-[2cqw] lg:px-[2.3cqw] lg:py-[1.8cqw]">
                      <p className="flex items-center gap-2.5 font-display text-4xl leading-none font-semibold lg:gap-[0.9cqw] lg:text-[3.45cqw]">
                        Direct
                        <MessageCircle
                          className="size-7 fill-primary text-primary lg:size-[2.6cqw]"
                          aria-hidden="true"
                        />
                      </p>
                      <p className="mt-3 max-w-[14ch] text-lg leading-tight font-medium lg:mt-[1.1cqw] lg:text-[length:max(11.5px,1.75cqw)]">
                        Call, WhatsApp or email
                      </p>
                    </div>
                  </FloatCard>

                  <FloatCard
                    depth={18}
                    delay={2600}
                    float={2.6}
                    className="lg:absolute lg:top-[63%] lg:-left-[10.5%] lg:w-[24cqw]"
                  >
                    <div className="relative rounded-[1.75rem] bg-card px-6 py-5 text-foreground shadow-card ring-1 ring-border lg:rounded-[2cqw] lg:px-[2.3cqw] lg:py-[1.8cqw]">
                      <p className="font-display text-4xl leading-none font-semibold lg:text-[3.45cqw]">
                        Upfront
                      </p>
                      <p className="mt-3 max-w-[13ch] text-lg leading-tight font-medium lg:mt-[1.1cqw] lg:text-[length:max(11.5px,1.75cqw)]">
                        Starting rates on every profile
                      </p>
                      <span className="absolute top-5 right-5 flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary lg:top-[1.8cqw] lg:right-[1.8cqw] lg:size-[3.6cqw]">
                        <IndianRupee
                          className="size-5 lg:size-[1.9cqw]"
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </FloatCard>

                  <FloatCard
                    depth={-14}
                    delay={2750}
                    float={3.4}
                    className="sm:col-span-3 sm:justify-self-center lg:absolute lg:-right-[5%] lg:bottom-[9.5%]"
                  >
                    <div className="inline-flex items-center gap-4 rounded-full bg-card px-7 py-3.5 text-lg font-semibold text-foreground shadow-card ring-1 ring-border lg:gap-[1.5cqw] lg:px-[2.6cqw] lg:py-[1.3cqw] lg:text-[length:max(12px,1.65cqw)]">
                      {HERO_CATEGORIES.map((category, i) => (
                        <span
                          key={category}
                          className="inline-flex items-center gap-4 lg:gap-[1.5cqw]"
                        >
                          {i > 0 ? (
                            <span
                              aria-hidden="true"
                              className="size-1.5 rounded-full bg-primary lg:size-[0.6cqw]"
                            />
                          ) : null}
                          {category}
                        </span>
                      ))}
                    </div>
                  </FloatCard>
                </div>
              </div>
            </div>
          </section>

          {/* ── 2. OUR STORY: a sticky title beside the story, set large ─────────────── */}
          <section className="page-container py-20 md:py-40">
            <Reveal y={16}>
              <PillTitle>Our Story</PillTitle>
            </Reveal>

            <div className="mt-10 grid gap-12 md:mt-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-24">
              <h2 className="max-w-[14ch] font-display text-4xl leading-[1.05] font-semibold md:text-5xl lg:sticky lg:top-28 lg:self-start">
                <RiseTitle text={STORY.title} />
              </h2>

              <div className="space-y-6 md:space-y-8">
                <Reveal>
                  <p className="text-lg font-semibold text-saffrondeep md:text-xl">{STORY.lead}</p>
                </Reveal>
                <Reveal>
                  <p className="text-xl leading-relaxed text-foreground md:text-2xl">
                    {STORY.intro}
                  </p>
                </Reveal>
                <Reveal>
                  <p className="text-lg leading-relaxed text-muted-foreground md:text-xl">
                    {STORY.problem}
                  </p>
                </Reveal>
                <Reveal>
                  <p className="text-lg leading-relaxed text-muted-foreground md:text-xl">
                    <strong className="font-semibold text-foreground">{STORY.strong}</strong>{" "}
                    {STORY.rest}
                  </p>
                </Reveal>
              </div>
            </div>
          </section>

          {/* ── 3. THE CORE PILLARS: the dark moment ─────────────────────────────────── */}
          <section className="bg-foreground text-background">
            <div className="page-container py-20 md:py-40">
              <div className="mx-auto max-w-5xl text-center">
                <Reveal y={16}>
                  <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-background/10 text-primary">
                    <Target className="size-6" />
                  </span>
                </Reveal>
                <h2 className="mx-auto mt-8 max-w-[20ch] font-display text-4xl leading-[1.08] font-semibold text-balance md:mt-10 md:text-6xl xl:text-7xl">
                  <RiseTitle text={PILLARS_TITLE} />
                </h2>
              </div>

              <div className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-6">
                {PILLARS.map(({ icon: Icon, title, text }, i) => (
                  <Reveal key={title} delay={(i % 2) * 120} className="h-full">
                    <Tilt max={3} className="h-full">
                      <article className="group flex h-full min-h-[17rem] flex-col justify-between rounded-[2rem] bg-background/[0.05] p-7 ring-1 ring-background/15 transition-colors duration-500 hover:bg-background hover:text-foreground hover:ring-background md:min-h-[21rem] md:p-10">
                        <div className="flex items-start justify-between">
                          <span className="flex size-12 items-center justify-center rounded-full bg-background/10 text-primary transition-colors duration-500 group-hover:bg-foreground/10">
                            <Icon className="size-5" />
                          </span>
                          <span
                            aria-hidden="true"
                            className="font-display text-3xl leading-none font-semibold text-background/20 transition-colors duration-500 group-hover:text-foreground/20 md:text-4xl"
                          >
                            {String(i + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <div className="mt-12">
                          <h3 className="max-w-[20ch] font-display text-2xl leading-[1.1] font-semibold md:text-3xl">
                            {title}
                          </h3>
                          <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-background/70 transition-colors duration-500 group-hover:text-foreground/70 md:text-lg">
                            {text}
                          </p>
                        </div>
                      </article>
                    </Tilt>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ── 4. WHO WE SERVE: two big doors, one sand, one black ──────────────────── */}
          <section className="page-container py-20 md:py-40">
            <Reveal y={16} className="flex justify-end">
              <PillTitle>Who We Serve</PillTitle>
            </Reveal>

            <div className="mt-10 grid items-end gap-6 md:mt-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
              <h2 className="font-display text-4xl leading-[1.05] font-semibold md:text-5xl">
                <RiseTitle text={SERVE.title} />
              </h2>
              <Reveal>
                <p className="max-w-[40ch] text-lg text-muted-foreground md:text-xl">
                  {SERVE.text}
                </p>
              </Reveal>
            </div>

            <div className="mt-12 grid gap-4 md:mt-16 md:gap-6 lg:grid-cols-2">
              {/* For Businesses */}
              <Reveal className="h-full">
                <Tilt max={2.5} className="h-full">
                  <article className="flex h-full flex-col justify-between rounded-[2rem] bg-secondary p-7 md:min-h-[32rem] md:p-10">
                    <div>
                      <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-foreground shadow-card ring-1 ring-border">
                        <Building2 className="size-6" />
                      </span>
                      <h3 className="mt-8 max-w-[18ch] font-display text-3xl leading-[1.08] font-semibold md:text-4xl">
                        {SERVE.business.title}
                      </h3>
                      <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-muted-foreground md:text-lg">
                        {SERVE.business.text}
                      </p>
                      <ul className="mt-7 space-y-3.5 text-base font-medium text-foreground md:text-lg">
                        {SERVE.business.points.map((point) => (
                          <li key={point} className="flex items-start gap-3.5">
                            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-saffrondeep" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-10">
                      <Magnetic>
                        <Link
                          to="/discover"
                          className="press inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-7 text-base font-semibold text-background hover:bg-foreground/85"
                        >
                          Start browsing creators <ArrowUpRight className="size-4" />
                        </Link>
                      </Magnetic>
                    </div>
                  </article>
                </Tilt>
              </Reveal>

              {/* For Creators */}
              <Reveal delay={120} className="h-full">
                <Tilt max={2.5} className="h-full">
                  <article className="flex h-full flex-col justify-between rounded-[2rem] bg-foreground p-7 text-background md:min-h-[32rem] md:p-10">
                    <div>
                      <span className="flex size-14 items-center justify-center rounded-2xl bg-background/10 text-primary">
                        <User className="size-6" />
                      </span>
                      <h3 className="mt-8 max-w-[18ch] font-display text-3xl leading-[1.08] font-semibold md:text-4xl">
                        {SERVE.creator.title}
                      </h3>
                      <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-background/70 md:text-lg">
                        {SERVE.creator.text}
                      </p>
                      <ul className="mt-7 space-y-3.5 text-base font-medium md:text-lg">
                        {SERVE.creator.points.map((point) => (
                          <li key={point} className="flex items-start gap-3.5">
                            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-10">
                      <Magnetic>
                        <Link
                          to={creatorTarget}
                          className="press inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground hover:bg-saffronhover"
                        >
                          {myCreator ? "Go to Dashboard" : "Create your creator profile"}{" "}
                          <ArrowUpRight className="size-4" />
                        </Link>
                      </Magnetic>
                    </div>
                  </article>
                </Tilt>
              </Reveal>
            </div>
          </section>

          {/* ── 5. GET IN TOUCH: the home page's closing statement, for support ────────── */}
          <section
            ref={cta.ref}
            onPointerMove={cta.onMove}
            onPointerLeave={cta.calm}
            className="relative isolate overflow-hidden bg-gradient-to-b from-background via-secondary to-background"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
              <div className="hero-dots cta-dots absolute inset-0" />
              <div className="hero-dots-spot absolute inset-0" />
              <FloatingTiles tiles={CTA_TILES} />
            </div>

            <div ref={ctaVars} className="page-container py-28 text-center md:py-44">
              <Reveal y={16}>
                <span className="inline-flex items-center gap-2.5 rounded-full bg-card px-5 py-2.5 text-sm font-semibold text-foreground shadow-card ring-1 ring-border md:px-6 md:py-3 md:text-base">
                  <HeartHandshake className="size-5" /> {CTA.badge}
                </span>
              </Reveal>

              <h2
                ref={ctaTitle}
                className="mx-auto mt-10 max-w-[12ch] font-display text-[clamp(3rem,10vw,9rem)] leading-[0.95] font-semibold tracking-[-0.02em] text-balance md:mt-14"
              >
                <ScrubRise text={CTA.title} dot />
              </h2>

              <Reveal delay={150} y={20}>
                <p className="mx-auto mt-8 max-w-[44ch] text-lg text-pretty text-muted-foreground md:mt-10 md:text-xl">
                  {CTA.text}
                </p>
              </Reveal>

              <Reveal delay={250} y={20}>
                <div className="mt-10 flex flex-wrap justify-center gap-3 md:mt-14">
                  <Magnetic>
                    <a
                      href={CTA.email}
                      className="press inline-flex min-h-14 items-center rounded-full bg-primary px-9 text-lg font-semibold text-primary-foreground hover:bg-saffronhover"
                    >
                      Email Support Team
                    </a>
                  </Magnetic>
                  <Magnetic>
                    <Link
                      to="/discover"
                      className="press inline-flex min-h-14 items-center rounded-full px-9 text-lg font-semibold text-foreground ring-2 ring-foreground hover:bg-foreground hover:text-background"
                    >
                      Browse Directory
                    </Link>
                  </Magnetic>
                </div>
              </Reveal>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Baby,
  Building2,
  CalendarDays,
  Camera,
  Car,
  Clapperboard,
  Dumbbell,
  Ellipsis,
  Gamepad2,
  Gem,
  GraduationCap,
  Hash,
  Headset,
  Heart,
  Laugh,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Music,
  Plane,
  Plus,
  Search,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Tag,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { DropdownSelect } from "@/components/ui-kit";
import { CATEGORIES, CITIES } from "@/lib/directory-data";
import { cn } from "@/lib/utils";

/*
 * Phone home screen (below the sm breakpoint). Laid out like an app: a compact top bar, one
 * search card, a swipeable row of category pills, small stacked cards, and a tab bar
 * at the bottom (the bar itself lives in site-chrome). The desktop home page is untouched.
 * Motion is deliberately left out for now; the sections are plain and static.
 */

type Props = {
  city: string;
  setCity: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  pincode: string;
  setPincode: (v: string) => void;
  onSearch: (e: React.FormEvent) => void;
  openDiscover: (next: { city?: string; category?: string; pincode?: string }) => void;
  creatorTarget: string;
  hasProfile: boolean;
  categories: string[];
  categoryIcons: Record<string, LucideIcon>;
  faq: { q: string; a: string }[];
};

/*
 * Type scale (phones). Every text on this screen is one of these, nothing in between:
 *   display  ~41px   the two big statements (hero, core message)
 *   title    32px    section titles and the dark statement
 *   heading  24px    step titles, card headings
 *   body     16px    descriptions, questions, fields, buttons
 *   small    14px    pills and small labels
 *   caption  12px    tab bar and fine print (outside this file)
 * Spacing follows the desktop page: big type, wide gaps between sections, roomy cards.
 */
const DISPLAY = "font-display text-[clamp(2.1rem,10.4vw,2.6rem)] leading-[1.02] tracking-[-0.02em] font-semibold";
const TITLE = "font-display text-[2rem] leading-[1.1] tracking-[-0.015em] font-semibold";
const HEADING = "font-display text-2xl leading-snug font-semibold";

/** One icon for every category in CATEGORIES, so the phone home can list them all. */
const ALL_CATEGORY_ICONS: Record<string, LucideIcon> = {
  Food: UtensilsCrossed,
  Fashion: Shirt,
  Beauty: Sparkles,
  Fitness: Dumbbell,
  Lifestyle: Tag,
  Travel: Plane,
  Technology: Smartphone,
  Finance: Wallet,
  Education: GraduationCap,
  Parenting: Baby,
  Couple: Heart,
  Gaming: Gamepad2,
  Automobile: Car,
  Wedding: Gem,
  Photography: Camera,
  "Real Estate": Building2,
  "Home & Interior": Sofa,
  Entertainment: Clapperboard,
  Comedy: Laugh,
  Music: Music,
  Events: CalendarDays,
  Other: Ellipsis,
};

const PEACH = "bg-[color-mix(in_oklab,var(--saffron)_13%,var(--background))]";

const STEPS: { title: string; line: string; icon: LucideIcon }[] = [
  { title: "Find", line: "By city, pincode, niche, budget, etc.", icon: Search },
  { title: "Check", line: "See their work and prices.", icon: BadgeCheck },
  { title: "Connect", line: "Talk directly. Agree your own terms.", icon: MessageCircle },
];

function Dot() {
  return <span className="text-primary">.</span>;
}

function SectionHead({ title, href, hash }: { title: string; href?: "/discover"; hash?: string }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-3">
      <h2 className={TITLE}>
        {title}
        <Dot />
      </h2>
      {href ? (
        <Link
          to={href}
          {...(hash ? { hash } : {})}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-saffrondeep"
        >
          View all <ArrowRight className="size-3.5" />
        </Link>
      ) : null}
    </div>
  );
}

/** A search-card row: a leading icon, then the field. */
function Row({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="relative flex items-center gap-3 px-2">
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function Rail({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-5 -mb-2 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

export function MobileHome({
  city,
  setCity,
  category,
  setCategory,
  pincode,
  setPincode,
  onSearch,
  openDiscover,
  creatorTarget,
  hasProfile,
  faq,
}: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [showAll, setShowAll] = useState(false);
  const visibleFaq = showAll ? faq : faq.slice(0, 4);

  return (
    <div className="pb-16 text-foreground">
      {/* ── Hero + search ─────────────────────────────────────────── */}
      <section className="px-4 pt-1">
        {/* The brand box: headline and search live together inside it. No overflow clipping on
            the box itself, so the dropdown menus can open past its edge. */}
        <div className="relative rounded-[2.25rem] bg-gradient-to-br from-saffron via-saffronhover to-[color-mix(in_oklab,var(--saffron)_62%,black)] px-4 pt-10 pb-4 shadow-pop">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.25rem]">
            <div className="absolute -top-24 -left-20 size-64 rounded-full bg-white/20 blur-3xl" />
            <div className="absolute -right-24 bottom-10 size-64 rounded-full bg-black/15 blur-3xl" />
          </div>

          <div className="relative px-2">
            <h1 className={cn(DISPLAY, "text-white")}>
              <span className="block">Where</span>
              <span className="block">businesses</span>
              <span className="block">find relevant</span>
              <span className="block">influencers.</span>
            </h1>
            <p className="mt-5 text-base leading-snug font-medium text-white/90">
              Connect directly. Start collaborating.
            </p>
          </div>

          <form
            onSubmit={onSearch}
            aria-label="Search creators"
            className="relative z-20 mt-8 rounded-3xl bg-card p-3.5 shadow-card"
          >
            <div className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1 text-sm font-semibold">
              <span className="rounded-full bg-primary py-3 text-center text-primary-foreground shadow-card">
                Find Creators
              </span>
              <Link
                to={creatorTarget}
                className="rounded-full py-3 text-center text-foreground/80 transition-colors active:bg-card"
              >
                {hasProfile ? "My dashboard" : "I'm a Creator"}
              </Link>
            </div>

            <div className="mt-2 divide-y divide-border">
              <Row icon={MapPin}>
                <DropdownSelect
                  variant="pill"
                  value={city}
                  onChange={setCity}
                  placeholder="City"
                  clearLabel="Any city"
                  className="min-h-[3.75rem] rounded-none px-0"
                  rootClassName="static"
                  menuClassName="min-w-0"
                  options={[{ label: "Any city", value: "" }, ...CITIES.map((c) => ({ label: c, value: c }))]}
                  searchable
                  searchPlaceholder="Search city"
                />
              </Row>
              <Row icon={LayoutGrid}>
                <DropdownSelect
                  variant="pill"
                  value={category}
                  onChange={setCategory}
                  placeholder="Category"
                  clearLabel="Any category"
                  className="min-h-[3.75rem] rounded-none px-0"
                  rootClassName="static"
                  menuClassName="min-w-0"
                  options={[
                    { label: "Any category", value: "" },
                    ...CATEGORIES.map((c) => ({ label: c, value: c })),
                  ]}
                />
              </Row>
              <Row icon={Hash}>
                <label className="flex min-h-[3.75rem] cursor-text items-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Pincode"
                    aria-label="Pincode"
                    className="w-full min-w-0 bg-transparent text-base font-medium tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground"
                  />
                </label>
              </Row>
            </div>

            <button
              type="submit"
              className="mt-3 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
            >
              <Search className="size-5" />
              Search creators
            </button>
          </form>
        </div>
      </section>

      <div className="space-y-24 px-5 pt-24">
        {/* ── Category pills ──────────────────────────────────────── */}
        <section>
          <p className="mb-6 text-center text-sm font-medium text-muted-foreground">
            Or explore by category
          </p>
          <Rail>
            {CATEGORIES.map((c) => {
              const Icon = ALL_CATEGORY_ICONS[c] ?? Sparkles;
              return (
                <Link
                  key={c}
                  to="/discover"
                  hash="results"
                  onClick={() => openDiscover({ category: c })}
                  className="inline-flex h-11 shrink-0 snap-start items-center gap-2 rounded-full bg-card px-5 text-sm font-semibold shadow-card ring-1 ring-border transition-colors active:bg-primary active:text-primary-foreground"
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {c}
                </Link>
              );
            })}
          </Rail>
        </section>

        {/* ── The core message ────────────────────────────────────── */}
        <section className="text-center">
          <h2 className={DISPLAY}>
            <span className="block">
              No agency<Dot />
            </span>
            <span className="block">
              No commission<Dot />
            </span>
            <span className="block">
              No middlemen<Dot />
            </span>
          </h2>
          <p className="mt-5 text-base text-muted-foreground">Keep 100% of the deal.</p>
          <img
            src="/images/handshake/m/hs-027.webp"
            alt="Two people shaking hands"
            width={720}
            height={296}
            loading="lazy"
            className="mt-8 -mb-2 -mx-5 h-auto w-[calc(100%+2.5rem)] max-w-none"
          />
        </section>

        {/* ── The promise ─────────────────────────────────────────── */}
        <section className="-mx-5 bg-foreground px-7 py-16 text-center text-background">
          <p className={cn(TITLE, "mx-auto max-w-[20ch] text-balance")}>
            We don't decide who should work together. You do.
          </p>
        </section>

        {/* ── How it works ────────────────────────────────────────── */}
        <section>
          <SectionHead title="How it works" />
          <ol>
            {STEPS.map(({ title, line, icon: Icon }, i) => (
              <li key={title} className={cn("relative flex items-start gap-4", i < STEPS.length - 1 && "pb-10")}>
                {i < STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-[3.5rem] bottom-1 left-[1.4rem] border-l-2 border-dotted border-primary/50"
                  />
                ) : null}
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-card">
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className={HEADING}>
                    {i + 1}. {title}
                    <Dot />
                  </h3>
                  <p className="mt-1 text-sm leading-snug text-muted-foreground">{line}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Big things start local: the desktop band, scaled for phones ── */}
        <section className="relative isolate -mx-5 -mt-6 mb-[4.5rem] overflow-hidden bg-gradient-to-b from-background via-secondary to-background">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="hero-dots cta-dots absolute inset-0" />
          </div>
          <div className="px-5 py-14 text-center">
            <h2 className="mx-auto max-w-[9ch] font-display text-[clamp(2.75rem,14vw,3.5rem)] leading-[0.98] font-semibold tracking-[-0.02em] text-balance">
              Big things start local<Dot />
            </h2>
            <div className="mt-10 flex flex-col items-center gap-3">
              <Link
                to="/discover"
                className="inline-flex min-h-14 w-full max-w-xs items-center justify-center rounded-full bg-primary px-9 text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
              >
                Find a creator
              </Link>
              <Link
                to={creatorTarget}
                className="inline-flex min-h-14 w-full max-w-xs items-center justify-center rounded-full px-9 text-base font-semibold text-foreground ring-2 ring-foreground transition-transform active:scale-[0.97]"
              >
                {hasProfile ? "Go to dashboard" : "I'm a creator"}
              </Link>
            </div>
          </div>
        </section>

        {/* ── FAQ ─────────────────────────────────────────────────── */}
        <section>
          <SectionHead title="Frequently asked questions" />
          <div className="divide-y divide-border rounded-[2rem] bg-card px-5 shadow-card ring-1 ring-border">
            {visibleFaq.map((item, index) => {
              const open = openIndex === index;
              return (
                <div key={item.q}>
                  <h3>
                    <button
                      type="button"
                      onClick={() => setOpenIndex(open ? null : index)}
                      aria-expanded={open}
                      aria-controls={`m-faq-${index}`}
                      className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 py-5 text-left text-base leading-snug font-semibold"
                    >
                      <span>{item.q}</span>
                      <Plus
                        className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-300", open && "rotate-45 text-foreground")}
                      />
                    </button>
                  </h3>
                  <div
                    id={`m-faq-${index}`}
                    role="region"
                    className={cn(
                      "grid transition-[grid-template-rows] duration-300 ease-out",
                      open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-6 text-base leading-relaxed text-muted-foreground">{item.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {faq.length > 4 ? (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-5 inline-flex min-h-12 cursor-pointer items-center rounded-full bg-card px-6 text-sm font-semibold ring-1 ring-input transition-transform active:scale-95"
            >
              {showAll ? "Show fewer" : `Show all ${faq.length} questions`}
            </button>
          ) : null}
        </section>

        {/* ── Help ────────────────────────────────────────────────── */}
        <section className={cn("rounded-[2rem] px-7 py-10", PEACH)}>
          <Headset className="size-11 text-saffrondeep" strokeWidth={1.5} aria-hidden="true" />
          <h2 className={cn(HEADING, "mt-6")}>Still have questions or need help onboarding?</h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Reach out to our team directly or explore our directory and guides.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <Link
              to="/discover"
              className="flex min-h-14 items-center justify-center rounded-full bg-foreground text-base font-semibold text-background transition-transform active:scale-[0.97]"
            >
              Explore directory
            </Link>
            <Link
              to="/about"
              className="flex min-h-14 items-center justify-center rounded-full bg-card text-base font-semibold text-foreground ring-1 ring-input transition-transform active:scale-[0.97]"
            >
              About our mission
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

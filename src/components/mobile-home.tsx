import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Handshake,
  Headset,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { DropdownSelect } from "@/components/ui-kit";
import { initialsOf, toneOf } from "@/components/creator-card";
import {
  CATEGORIES,
  CITIES,
  formatFollowers,
  formatPrice,
  getCreatorProfileSlug,
  type Creator,
} from "@/lib/directory-data";
import { cn } from "@/lib/utils";

/*
 * Phone home screen (below the sm breakpoint). Laid out like an app: a compact top bar, one
 * search card, horizontal rails for categories and creators, small stacked cards, and a tab bar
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
  creators: Creator[];
  categories: string[];
  categoryIcons: Record<string, LucideIcon>;
  faq: { q: string; a: string }[];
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
    <div className="mb-3.5 flex items-baseline justify-between gap-3">
      <h2 className="font-display text-[1.35rem] leading-tight font-semibold">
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
    <div className="flex items-center gap-3 px-2">
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function Rail({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

function CreatorTile({ creator }: { creator: Creator }) {
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(creator.photo) && !failed;
  const barter = creator.collabType === "Barter";
  const topCat = creator.categories[0];
  return (
    <Link
      to="/creators/$creatorId"
      params={{ creatorId: getCreatorProfileSlug(creator) }}
      className="flex w-[17.25rem] shrink-0 snap-start items-center gap-3.5 rounded-3xl bg-card p-4 shadow-card ring-1 ring-border transition-transform active:scale-[0.98]"
    >
      <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-secondary ring-1 ring-border">
        {showPhoto ? (
          <img
            src={creator.photo}
            alt=""
            loading="lazy"
            width={112}
            height={112}
            onError={() => setFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          <span
            className={`flex size-full items-center justify-center font-display text-lg font-semibold text-background/90 ${toneOf(creator.name)}`}
            aria-hidden="true"
          >
            {initialsOf(creator.name)}
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-base leading-tight font-semibold">
          {creator.name}
        </span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">
          {[topCat, creator.city].filter(Boolean).join(" · ")}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {formatFollowers(creator.followers)} followers
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block font-display text-lg leading-tight font-semibold">
          {barter ? "Barter" : formatPrice(creator.startingPrice)}
        </span>
        <span className="block text-[10px] text-muted-foreground">
          {barter ? "collaboration" : "starting at"}
        </span>
      </span>
    </Link>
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
  creators,
  categories,
  categoryIcons,
  faq,
}: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [showAll, setShowAll] = useState(false);
  const visibleFaq = showAll ? faq : faq.slice(0, 4);

  const featured = useMemo(
    () =>
      [...creators]
        .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
        .slice(0, 6),
    [creators],
  );

  return (
    <div className="pb-10 text-foreground">
      {/* ── Hero + search ─────────────────────────────────────────── */}
      <section className="px-4 pt-1">
        {/* The brand box: headline and search live together inside it. No overflow clipping on
            the box itself, so the dropdown menus can open past its edge. */}
        <div className="relative rounded-[2rem] bg-gradient-to-br from-saffron via-saffronhover to-[color-mix(in_oklab,var(--saffron)_62%,black)] px-4 pt-7 pb-4 shadow-pop">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
            <div className="absolute -top-24 -left-20 size-64 rounded-full bg-white/20 blur-3xl" />
            <div className="absolute -right-24 bottom-10 size-64 rounded-full bg-black/15 blur-3xl" />
          </div>

          <div className="relative px-1">
            <h1 className="font-display text-[clamp(1.7rem,8.4vw,2.2rem)] leading-[1.05] font-semibold text-white">
              <span className="block">Where businesses</span>
              <span className="block">find relevant</span>
              <span className="block">influencers.</span>
            </h1>
            <p className="mt-3 text-sm leading-snug font-medium text-white/90">
              Connect directly. Start collaborating.
            </p>
          </div>

        <form
          onSubmit={onSearch}
          aria-label="Search creators"
          className="relative z-20 mt-5 rounded-3xl bg-card p-3 shadow-card"
        >
          <div className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1 text-sm font-semibold">
            <span className="rounded-full bg-primary py-2.5 text-center text-primary-foreground shadow-card">
              Find Creators
            </span>
            <Link
              to={creatorTarget}
              className="rounded-full py-2.5 text-center text-foreground/80 transition-colors active:bg-card"
            >
              {hasProfile ? "My dashboard" : "I'm a Creator"}
            </Link>
          </div>

          <div className="mt-1.5 divide-y divide-border">
            <Row icon={MapPin}>
              <DropdownSelect
                variant="pill"
                label="Location"
                value={city}
                onChange={setCity}
                placeholder="Any city"
                className="min-h-[3.5rem] rounded-none px-0"
                options={[{ label: "Any city", value: "" }, ...CITIES.map((c) => ({ label: c, value: c }))]}
                searchable
                searchPlaceholder="Search city"
              />
            </Row>
            <Row icon={LayoutGrid}>
              <DropdownSelect
                variant="pill"
                label="Category"
                value={category}
                onChange={setCategory}
                placeholder="Any category"
                className="min-h-[3.5rem] rounded-none px-0"
                options={[
                  { label: "Any category", value: "" },
                  ...CATEGORIES.map((c) => ({ label: c, value: c })),
                ]}
              />
            </Row>
            <Row icon={MapPin}>
              <label className="flex min-h-[3.5rem] cursor-text flex-col justify-center">
                <span className="text-xs font-semibold text-foreground">Pincode</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Any pincode"
                  aria-label="Pincode"
                  className="w-full min-w-0 bg-transparent text-base font-medium tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground"
                />
              </label>
            </Row>
          </div>

          <button
            type="submit"
            className="mt-3 flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
          >
            <Search className="size-4.5" />
            Search creators
          </button>
        </form>
        </div>
      </section>

      <div className="space-y-9 px-5 pt-2">
        {/* ── Categories rail ─────────────────────────────────────── */}
        <section>
          <SectionHead title="Explore categories" href="/discover" />
          <Rail>
            {categories.map((c) => {
              const Icon = categoryIcons[c] ?? Sparkles;
              return (
                <Link
                  key={c}
                  to="/discover"
                  hash="results"
                  onClick={() => openDiscover({ category: c })}
                  className="flex w-[5.25rem] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl bg-card px-2 py-3.5 text-xs font-semibold shadow-card ring-1 ring-border transition-transform active:scale-95"
                >
                  <span className={cn("flex size-11 items-center justify-center rounded-full text-saffrondeep", PEACH)}>
                    <Icon className="size-5" />
                  </span>
                  {c}
                </Link>
              );
            })}
          </Rail>
        </section>

        {/* ── The promise ─────────────────────────────────────────── */}
        <section className="flex items-center gap-4 rounded-3xl bg-foreground p-5 text-background">
          <Users className="size-11 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
          <p className="font-display text-xl leading-snug font-semibold">
            We don't decide who should work together. You do.
          </p>
        </section>

        {/* ── How it works ────────────────────────────────────────── */}
        <section>
          <SectionHead title="How it works" />
          <ol className="grid grid-cols-3 gap-2.5">
            {STEPS.map(({ title, line, icon: Icon }, i) => (
              <li
                key={title}
                className="flex flex-col items-center rounded-2xl bg-card px-2.5 py-4 text-center shadow-card ring-1 ring-border"
              >
                <span className={cn("flex size-12 items-center justify-center rounded-full text-saffrondeep", PEACH)}>
                  <Icon className="size-5" />
                </span>
                <span className="mt-1.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase tabular-nums">
                  Step {i + 1}
                </span>
                <span className="font-display text-base leading-tight font-semibold">
                  {title}
                  <Dot />
                </span>
                <span className="mt-1 text-[11px] leading-snug text-muted-foreground">{line}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Featured creators (real listings, only when there are some) ── */}
        {featured.length ? (
          <section>
            <SectionHead title="Featured creators" href="/discover" />
            <Rail>
              {featured.map((c) => (
                <CreatorTile key={c.id} creator={c} />
              ))}
            </Rail>
          </section>
        ) : null}

        {/* ── No agency ───────────────────────────────────────────── */}
        <section className={cn("flex items-center gap-4 rounded-3xl p-5", PEACH)}>
          <Handshake className="size-11 shrink-0 text-saffrondeep" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className="font-display text-lg leading-snug font-semibold">
              No agency. No commission. No middlemen.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">Keep 100% of the deal.</p>
          </div>
        </section>

        {/* ── Message directly (illustration) ─────────────────────── */}
        <section>
          <SectionHead title="Send a message directly" />
          <div className="rounded-3xl bg-card p-4 shadow-card ring-1 ring-border" aria-hidden="true">
            <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>Chat</span>
              <span>Example</span>
            </div>
            <div className="space-y-2.5 text-sm font-medium">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">
                Hi! Loved your Reels. Free this week?
              </p>
              <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-secondary px-4 py-2.5">
                Yes! Sharing my rates now.
              </p>
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">
                Perfect, let's do it.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-2.5">
              <div className="flex-1 rounded-full bg-background px-4 py-2.5 text-sm text-muted-foreground ring-1 ring-border">
                Message
              </div>
              <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <ArrowRight className="size-4.5" />
              </span>
            </div>
          </div>
        </section>

        {/* ── Big things start local ──────────────────────────────── */}
        <section className={cn("rounded-3xl p-5", PEACH)}>
          <div className="flex items-center gap-3">
            <MapPin className="size-9 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-display text-2xl leading-tight font-semibold">
              Big things start local<Dot />
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              to="/discover"
              className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
            >
              Find a creator <ArrowRight className="size-4" />
            </Link>
            <Link
              to={creatorTarget}
              className="flex h-12 items-center justify-center rounded-full bg-card text-sm font-semibold text-foreground ring-2 ring-foreground transition-transform active:scale-[0.97]"
            >
              {hasProfile ? "Go to dashboard" : "I'm a creator"}
            </Link>
          </div>
        </section>

        {/* ── FAQ ─────────────────────────────────────────────────── */}
        <section>
          <SectionHead title="Frequently asked questions" />
          <div className="divide-y divide-border rounded-3xl bg-card px-4 shadow-card ring-1 ring-border">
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
                      className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left text-[0.95rem] leading-snug font-semibold"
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
                      <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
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
              className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-card px-5 text-sm font-semibold ring-1 ring-input transition-transform active:scale-95"
            >
              {showAll ? "Show fewer" : `Show all ${faq.length} questions`}
            </button>
          ) : null}
        </section>

        {/* ── Help ────────────────────────────────────────────────── */}
        <section className={cn("rounded-3xl p-5", PEACH)}>
          <div className="flex items-start gap-3.5">
            <Headset className="mt-0.5 size-9 shrink-0 text-saffrondeep" strokeWidth={1.5} aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl leading-snug font-semibold">
                Still have questions or need help onboarding?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Reach out to our team directly or explore our directory and guides.
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              to="/discover"
              className="flex h-12 items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background transition-transform active:scale-[0.97]"
            >
              Explore directory
            </Link>
            <Link
              to="/about"
              className="flex h-12 items-center justify-center rounded-full bg-card text-sm font-semibold text-foreground ring-1 ring-input transition-transform active:scale-[0.97]"
            >
              About our mission
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
